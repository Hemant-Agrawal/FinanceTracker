import { createHmac } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '@/app';
import { BackupService } from '@/backup/service';
import { readConfig } from '@/config';
import { homeKey, isFromHome } from '@/core/home-network';
import { createJobs } from '@/jobs';
import { createDatabase, newUser, noMail } from './helpers';

// Set up with a domain and https, and asked directly in the home network, as the mobile app does it.
const MAIN = 'https://money.example.com';
type Answer = Record<'id' | 'key' | 'origin' | 'proof', string>;
const NONCE = '0123456789abcdef';
const user = newUser('admin');
let app: NestExpressApplication;
let base: string;
let cookie: string;

const call = (path: string, { body, headers = {} }: { body?: object; headers?: Record<string, string> } = {}) =>
  fetch(base + path, {
    method: body ? 'POST' : 'GET',
    headers: { ...(body && { 'content-type': 'application/json', origin: MAIN }), ...headers },
    body: body && JSON.stringify(body),
  });

beforeAll(async () => {
  const { url, db } = await createDatabase();
  const config = readConfig({ DATABASE_URL: url, APP_SECRET: 'x'.repeat(32), APP_URL: MAIN, TRUST_PROXY: '1' });
  const jobs = createJobs(db, {
    checkBackups: async () => {},
    loadMail: noMail,
    sendPush: async () => 'sent',
    appUrl: MAIN,
    readGmail: async () => {},
  });
  app = await createApp({ config, db, backups: new BackupService(config, db, noMail), jobs, loadMail: noMail });
  await app.listen(0, '127.0.0.1');
  base = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;
  await call('/api/setup', { body: user });
  const login = await call('/api/auth/sign-in/email', { body: user });
  cookie = login.headers
    .getSetCookie()
    .map(item => item.split(';')[0])
    .join('; ');
});
afterAll(() => app.close());

describe('the server in the home network', () => {
  it('proves who it is, to the person whose key it is', async () => {
    const read = async (path: string) => (await call(path, { headers: { cookie } })).json() as Promise<Answer>;
    const { id } = await read('/api/me');
    const { key } = await read('/api/home-key');
    const { origin, proof } = await read(`/api/home-proof?user=${id}&nonce=${NONCE}`);
    expect(origin).toBe(MAIN);
    expect(proof).toBe(createHmac('sha256', key).update(`${NONCE}\n${MAIN}`).digest('base64url'));
    expect(homeKey('x'.repeat(32), 'someone else')).not.toBe(key);
    expect(homeKey('y'.repeat(32), id)).not.toBe(key);
  });

  it('takes changes there with the login of the main address, and only from that origin', async () => {
    expect(cookie).toContain('__Secure-');
    expect((await call('/api/invites', { body: {}, headers: { cookie } })).status).toBe(201);
    expect((await call('/api/invites', { body: {}, headers: { cookie, origin: base } })).status).toBe(403);
  });

  it('proves nothing to someone who asks through a proxy from the internet', async () => {
    const path = `/api/home-proof?user=00000000-0000-4000-8000-000000000000&nonce=${NONCE}`;
    const fromOutside: Record<string, string>[] = [
      { 'x-forwarded-for': '203.0.113.5' },
      // The visitor wrote the first one, and the proxy the second.
      { 'x-forwarded-for': '192.168.1.9, 203.0.113.5' },
      { 'cf-connecting-ip': '203.0.113.5' },
      { 'x-real-ip': '2001:db8::1' },
      { forwarded: 'for=203.0.113.5' },
    ];
    for (const headers of fromOutside) {
      expect((await call(path, { headers })).status, JSON.stringify(headers)).toBe(403);
    }
    expect((await call(path, { headers: { 'x-forwarded-for': '192.168.1.9' } })).status).toBe(200);
    expect((await call('/api/home-proof?user=x&nonce=short')).status).toBe(400);
  });
});

it('knows private addresses', () => {
  for (const address of [
    '127.0.0.1',
    '10.1.2.3',
    '172.31.0.1',
    '::ffff:192.168.1.9',
    '::1',
    'fd00::5',
    'fe80::1%eth0',
  ]) {
    expect(isFromHome([address]), address).toBe(true);
  }
  for (const address of ['', 'unknown', '8.8.8.8', '172.32.0.1', '192.169.0.1', '::ffff:8.8.8.8', '2001:db8::1']) {
    expect(isFromHome(['192.168.1.9', address]), address).toBe(false);
  }
});
