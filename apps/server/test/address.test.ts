import { request as send } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '@/app';
import { BackupService } from '@/backup/service';
import { readConfig } from '@/config';
import { addressOf, fixedAddress } from '@/http/address';
import { createJobs } from '@/jobs';
import { createDatabase, newUser, noMail } from './helpers';

const NEEDED = { DATABASE_URL: 'postgres://x', APP_SECRET: 'x'.repeat(32) };
const HOME = '192.168.1.50:7227';
const user = newUser('admin');
let app: NestExpressApplication;
let port: number;

beforeAll(async () => {
  const { url, db } = await createDatabase();
  const config = readConfig({ ...NEEDED, DATABASE_URL: url });
  const jobs = createJobs(db, {
    checkBackups: async () => {},
    loadMail: noMail,
    sendPush: async () => 'sent',
    appUrl: fixedAddress(config),
    readGmail: async () => {},
  });
  app = await createApp({ config, db, backups: new BackupService(config, db, noMail), jobs, loadMail: noMail });
  await app.listen(0, '127.0.0.1');
  port = (app.getHttpServer().address() as AddressInfo).port;
});
afterAll(() => app.close());

/** Not with fetch, which does not let anyone choose the host. */
function call(path: string, host: string, origin: string | null, body?: object, cookie?: string) {
  return new Promise<{ status: number; body: Record<string, unknown> | null; cookies: string[] }>((resolve, reject) => {
    const method = body ? 'POST' : 'GET';
    const headers = {
      host,
      'content-type': 'application/json',
      ...(origin && { origin }),
      ...(cookie && { cookie }),
    };
    const request = send({ port, host: '127.0.0.1', path, method, headers }, response => {
      let text = '';
      response.on('data', (part: Buffer) => (text += part.toString()));
      response.on('end', () =>
        resolve({
          status: response.statusCode!,
          body: text ? JSON.parse(text) : null,
          cookies: response.headers['set-cookie'] ?? [],
        })
      );
    });
    request.on('error', reject);
    request.end(body && JSON.stringify(body));
  });
}

describe('without APP_URL', () => {
  const login = (host: string, origin: string | null) => call('/api/auth/sign-in/email', host, origin, user);

  it('works at every address that leads to the server, with links that fit', async () => {
    expect((await call('/api/setup', HOME, `http://${HOME}`, user)).status).toBe(204);
    for (const host of [HOME, 'localhost:7227', 'nas.local', '[fd00::5]:7227']) {
      const { status, cookies } = await login(host, `http://${host}`);
      expect([host, status]).toEqual([host, 200]);
      // A browser would not keep a secure cookie over plain http.
      expect(cookies.join()).not.toMatch(/;\s*secure/i);
      const cookie = cookies.map(item => item.split(';')[0]).join('; ');
      const invite = await call('/api/invites', host, `http://${host}`, {}, cookie);
      expect(String(invite.body!.url).startsWith(`http://${host}/join`)).toBe(true);
      expect((await call('/api/auth/sign-out', host, `http://${host}`, {}, cookie)).status).toBe(200);
    }
  });

  it('refuses pages of other sites, also with a login', async () => {
    const { cookies } = await login(HOME, `http://${HOME}`);
    const cookie = cookies.map(item => item.split(';')[0]).join('; ');
    for (const origin of ['http://evil.test', 'http://192.168.1.50', 'http://192.168.1.50:8080', 'null', null]) {
      for (const path of ['/api/invites', '/api/auth/sign-out', '/api/auth/sign-in/email']) {
        expect([origin, path, (await call(path, HOME, origin, {}, cookie)).status]).toEqual([origin, path, 403]);
      }
    }
  });

  it('asks for APP_URL behind a proxy with https, instead of sending cookies that are not secure', async () => {
    const { status, body } = await login('money.example.com', 'https://money.example.com');
    expect(status).toBe(403);
    expect(body!.message).toContain('set APP_URL');
  });
});

describe('the address in the settings', () => {
  it('is the only one that counts when it is set', () => {
    const config = readConfig({ ...NEEDED, APP_URL: 'https://money.example.com' });
    expect(addressOf(config, HOME)).toBe('https://money.example.com');
  });

  it('falls back to this computer for a host that makes no sense', () => {
    const config = readConfig({ ...NEEDED, APP_PORT: '8000' });
    for (const host of [undefined, '', 'a b', ':::']) expect(addressOf(config, host)).toBe('http://localhost:8000');
  });

  it('is needed for email, whose links are opened anywhere', () => {
    const email = { SMTP_URL: 'smtp://mail.example.com:587', SMTP_FROM: 'a@example.com' };
    expect(() => readConfig({ ...NEEDED, ...email })).toThrow('APP_URL is needed with SMTP_URL');
    expect(() => readConfig({ ...NEEDED, ...email, APP_URL: 'http://192.168.1.50:7227' })).not.toThrow();
  });
});
