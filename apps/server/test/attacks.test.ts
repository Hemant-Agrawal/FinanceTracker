import { connect, type AddressInfo } from 'node:net';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '@/app';
import { BackupService } from '@/backup/service';
import { readConfig } from '@/config';
import { MOST_GUESSES } from '@/core/password-guesses';
import type { Database } from '@/db/client';
import { authRateLimit, authSession, authUser, notification } from '@/db/schema';
import { visitorOf } from '@/http/limits';
import { createJobs } from '@/jobs';
import { APP_URL, createDatabase, newUser, noMail } from './helpers';

const PER_MINUTE = 100;
const user = newUser('admin');
let app: NestExpressApplication;
let db: Database;
let port: number;

beforeAll(async () => {
  const created = await createDatabase();
  db = created.db;
  // One proxy in front, so each test can come from an address of its own.
  const config = readConfig({
    DATABASE_URL: created.url,
    APP_SECRET: 'x'.repeat(32),
    APP_URL,
    TRUST_PROXY: '1',
    REQUESTS_PER_MINUTE: String(PER_MINUTE),
  });
  const jobs = createJobs(db, {
    checkBackups: async () => {},
    loadMail: noMail,
    sendPush: async () => 'sent',
    appUrl: APP_URL,
    readGmail: async () => {},
  });
  app = await createApp({ config, db, backups: new BackupService(config, db, noMail), jobs, loadMail: noMail });
  await app.listen(0, '127.0.0.1');
  port = (app.getHttpServer().address() as AddressInfo).port;
  expect((await call('203.0.113.1', '/api/setup', user)).status).toBe(204);
});
beforeEach(async () => void (await db.delete(authRateLimit)));
afterAll(() => app.close());

const call = (from: string, path: string, body?: unknown, cookie?: string) =>
  fetch(`http://127.0.0.1:${port}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      origin: APP_URL,
      'x-forwarded-for': from,
      'content-type': 'application/json',
      ...(cookie && { cookie }),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
const login = (from: string, password: string, email = user.email) =>
  call(from, '/api/auth/sign-in/email', { email, password });
/** The limits start again with each full minute, which must not happen in the middle of counting. */
async function roomInMinute() {
  const left = 60_000 - (Date.now() % 60_000);
  if (left < 5000) await new Promise(resolve => setTimeout(resolve, left + 50));
}

describe('a flood of requests', () => {
  it('is refused for the one who sends it, and nobody else', async () => {
    await roomInMinute();
    const flood = (count: number) =>
      Promise.all(Array.from({ length: count }, () => call('203.0.113.2', '/api/status').then(({ status }) => status)));
    expect(new Set(await flood(PER_MINUTE))).toEqual(new Set([200]));
    const refused = await call('203.0.113.2', '/api/status');
    expect(refused.status).toBe(429);
    expect(refused.headers.get('retry-after')).toBe('60');
    // Every address of the app counts, also those that take a key.
    expect((await call('203.0.113.2', '/mcp', {})).status).toBe(429);
    expect((await call('203.0.113.3', '/api/status')).status).toBe(200);
  });

  it('counts a whole IPv6 network as one visitor', () => {
    expect(visitorOf('2001:db8:1:2::1')).toBe(visitorOf('2001:0DB8:1:2:ffff:1:2:3'));
    expect(visitorOf('2001:db8:1:3::1')).not.toBe(visitorOf('2001:db8:1:2::1'));
    expect(visitorOf('2001:db8::1')).toBe('2001:db8:0:0');
    expect(visitorOf('::ffff:203.0.113.9')).toBe('203.0.113.9');
    expect(visitorOf('fe80::1%eth0')).toBe('fe80:0:0:0');
    expect(visitorOf('::1')).toBe('0:0:0:0');
    expect(visitorOf(undefined)).toBe('unknown');
  });

  it('allows only a few tries with links', async () => {
    await roomInMinute();
    const statuses: number[] = [];
    for (let i = 0; i < 21; i++) {
      statuses.push((await call('203.0.113.4', '/api/links/check', { token: 'x'.repeat(43) })).status);
    }
    expect(statuses[19]).not.toBe(429);
    expect(statuses[20]).toBe(429);
  });
});

describe('large and slow requests', () => {
  it('takes no large request for logging in either', async () => {
    const large = { email: 'nobody@example.test', password: 'x'.repeat(200_000) };
    expect((await call('203.0.113.6', '/api/auth/sign-in/email', large)).status).toBe(413);
  });

  it('takes large files only from someone who is logged in', async () => {
    const large = { text: 'x'.repeat(1_000_000) };
    const cookie = (await login('203.0.113.5', user.password)).headers.getSetCookie()[0]!.split(';')[0];
    for (const path of [
      '/api/imports/preview',
      '/api/investments/statements',
      '/api/gmail/statements/x',
      '/api/transactions/x/files',
    ]) {
      expect((await call('203.0.113.5', path, large)).status, path).toBe(401);
      expect((await call('203.0.113.5', path, large, cookie)).status, path).not.toBe(401);
    }
    // Anywhere else it is too much for everyone.
    expect((await call('203.0.113.5', '/api/setup', large)).status).toBe(413);
  });

  it('closes a connection that never finishes', async () => {
    const server = app.getHttpServer();
    expect(server.headersTimeout).toBe(15_000);
    expect(server.requestTimeout).toBe(120_000);
    // Broken requests end at once.
    const answer = await new Promise<string>((resolve, reject) => {
      const socket = connect(port, '127.0.0.1', () => socket.write('nonsense\r\n\r\n'));
      let text = '';
      socket.on('data', part => (text += part.toString()));
      socket.on('close', () => resolve(text));
      socket.on('error', reject);
    });
    expect(answer).toContain('400');
  });
});

// Checking a password is slow on purpose.
describe('guessing a password from many addresses', { timeout: 30_000 }, () => {
  const home = '198.51.100.7';
  const guess = async (email: string, count: number, network: number) => {
    const tries = Array.from({ length: count }, (_, i) => login(`10.${network}.${i}.1`, 'wrong password', email));
    expect(new Set((await Promise.all(tries)).map(({ status }) => status))).toEqual(new Set([401]));
  };

  it('stops, tells the person, and does not lock them out at home', async () => {
    expect((await login(home, user.password)).status).toBe(200);
    await guess(user.email, MOST_GUESSES, 1);
    // Even the right one, or an attacker would learn that it was right.
    const refused = await login('10.9.9.9', user.password);
    expect(refused.status).toBe(429);
    expect(await refused.text()).toContain('Too many wrong passwords');
    expect((await login('10.9.9.8', 'wrong password', user.email.toUpperCase())).status).toBe(429);
    const told = await db
      .select()
      .from(notification)
      .where(eq(notification.title, 'Someone is guessing your password'));
    expect(told).toHaveLength(1);
    expect((await login(home, user.password)).status).toBe(200);
    // Getting in starts the count again.
    expect((await login('10.9.9.7', 'wrong password')).status).toBe(401);
  });

  it('says the same about an email without a login', async () => {
    await guess('nobody@example.test', MOST_GUESSES, 2);
    const refused = await login('10.9.9.6', 'wrong password', 'nobody@example.test');
    expect(refused.status).toBe(429);
    expect(await refused.text()).toContain('Too many wrong passwords');
  });

  it('does not count a session that has ended as home', async () => {
    const [found] = await db.select({ id: authUser.id }).from(authUser);
    await db
      .update(authSession)
      .set({ expiresAt: new Date(0) })
      .where(eq(authSession.userId, found!.id));
    // One was counted at the end of the first test.
    await guess(user.email, MOST_GUESSES - 1, 3);
    expect((await login(home, user.password)).status).toBe(429);
  });
});
