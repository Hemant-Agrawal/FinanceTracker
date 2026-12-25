import type { AddressInfo } from 'node:net';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '@/app';
import { BackupService } from '@/backup/service';
import { readConfig } from '@/config';
import { SetupCode } from '@/core/access';
import { authRateLimit } from '@/db/schema';
import type { Database } from '@/db/client';
import type { Email } from '@/email';
import { createJobs } from '@/jobs';
import { createDatabase, newUser, tokenOf } from './helpers';

const ORIGIN = 'http://localhost:3000';
const code = new SetupCode();
const admin = newUser('admin');
let app: NestExpressApplication;
let base: string;
let database: Database;
const sent: Email[] = [];
const sendEmail = async (email: Email) => void sent.push(email);

beforeAll(async () => {
  const { url, db } = await createDatabase();
  const config = readConfig({ DATABASE_URL: url, APP_SECRET: 'x'.repeat(32), APP_URL: ORIGIN });
  database = db;
  const backups = new BackupService(config, db, null);
  app = await createApp({
    config,
    db,
    setupCode: code,
    backups,
    jobs: createJobs(db, { checkBackups: () => backups.tick(), sendEmail, appUrl: ORIGIN }),
    sendEmail,
  });
  await app.listen(0, '127.0.0.1');
  base = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;
});
// Tests share one address, so tries from one would count against the next.
beforeEach(async () => void (await database.delete(authRateLimit)));
afterAll(() => app.close());

interface Options {
  method?: string;
  body?: unknown;
  cookie?: string;
  origin?: string | null;
  headers?: Record<string, string>;
}

async function call(path: string, { method, body, cookie, origin = ORIGIN, headers }: Options = {}) {
  const response = await fetch(base + path, {
    method: method ?? (body ? 'POST' : 'GET'),
    headers: {
      ...(body !== undefined && { 'content-type': 'application/json' }),
      ...(cookie && { cookie }),
      ...(origin && { origin }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null, headers: response.headers };
}

async function login(user: { email: string; password: string }) {
  const result = await call('/api/auth/sign-in/email', { body: { email: user.email, password: user.password } });
  return {
    ...result,
    cookie: result.headers
      .getSetCookie()
      .map(item => item.split(';')[0])
      .join('; '),
  };
}

describe('over HTTP', () => {
  let cookie: string;

  it('sets up, logs in and reads back who you are', async () => {
    expect((await call('/api/status')).body).toEqual({ needsSetup: true });
    expect((await call('/api/setup', { body: { code: 'nope', ...admin } })).status).toBe(403);
    expect((await call('/api/setup', { body: { code: code.value, ...admin } })).status).toBe(204);
    expect((await call('/api/setup', { body: { code: code.value, ...newUser('late') } })).status).toBe(409);

    const result = await login(admin);
    expect(result.status).toBe(200);
    expect(result.headers.getSetCookie()[0]).toMatch(/HttpOnly/i);
    expect(result.headers.getSetCookie()[0]).toMatch(/SameSite=Lax/i);
    cookie = result.cookie;
    const me = await call('/api/me', { cookie });
    expect(me.body).toMatchObject({ email: admin.email, role: 'admin', spaces: [{ kind: 'private', role: 'owner' }] });
    expect(JSON.stringify(me.body)).not.toContain('password');
  });

  it('closes every other route to visitors', async () => {
    for (const path of [
      '/api/me',
      '/api/accounts',
      '/api/transactions',
      '/api/today?today=2026-12-25',
      '/api/backups',
      '/api/notifications',
      '/api/admin/people',
      '/api/admin/server',
    ]) {
      expect((await call(path)).status, path).toBe(401);
    }
    expect((await call('/api/invites', { body: {} })).status).toBe(401);
  });

  it('refuses public sign-up and self-promotion', async () => {
    const outsider = newUser('outsider');
    expect((await call('/api/auth/sign-up/email', { body: outsider })).status).toBeGreaterThanOrEqual(400);
    expect((await login(outsider)).status).toBe(401);

    const invite = await call('/api/invites', { cookie, body: {} });
    const member = newUser('member');
    expect((await call('/api/join', { body: { token: tokenOf(invite.body.url), ...member } })).status).toBe(204);
    const session = await login(member);
    await call('/api/auth/update-user', { cookie: session.cookie, body: { role: 'admin' } });
    expect((await call('/api/me', { cookie: session.cookie })).body.role).toBe('member');
    expect((await call('/api/invites', { cookie: session.cookie, body: {} })).status).toBe(403);
    expect((await call('/api/backups', { cookie: session.cookie })).status).toBe(403);
    for (const path of ['people', 'links', 'features', 'server']) {
      expect((await call(`/api/admin/${path}`, { cookie: session.cookie })).status, path).toBe(403);
    }
    expect((await call('/api/admin/test-email', { cookie: session.cookie, method: 'POST' })).status).toBe(403);
    expect((await call('/api/backups/key', { cookie: session.cookie, method: 'POST' })).status).toBe(403);
  });

  it('refuses changes from other sites', async () => {
    const body = { name: 'Family' };
    expect((await call('/api/spaces', { cookie, body, origin: 'https://evil.example' })).status).toBe(403);
    expect((await call('/api/spaces', { cookie, body, origin: null })).status).toBe(403);
    expect((await call('/api/spaces', { cookie, body })).status).toBe(201);
  });

  it('explains bad input without a server error', async () => {
    expect((await call('/api/accounts?space=not-an-id', { cookie })).status).toBe(400);
    expect((await call('/api/transactions/nope', { cookie, method: 'DELETE' })).status).toBe(400);
    const entry = {
      type: 'expense',
      accountId: crypto.randomUUID(),
      amount: 1.5,
      date: '2026-02-30',
      description: 'x',
    };
    expect((await call('/api/transactions', { cookie, body: entry })).status).toBe(400);
  });

  it('blocks a login at once, says so only to someone with the right password, and can undo it', async () => {
    const invite = await call('/api/invites', { cookie, body: {} });
    const person = newUser('blocked');
    await call('/api/join', { body: { token: tokenOf(invite.body.url), ...person } });
    const session = await login(person);
    const { id } = (await call('/api/me', { cookie: session.cookie })).body;
    const block = (blocked: boolean) =>
      call(`/api/admin/people/${id}/blocked`, { cookie, method: 'PUT', body: { blocked } });

    expect((await block(true)).status).toBe(204);
    expect((await call('/api/me', { cookie: session.cookie })).status).toBe(401);
    const refused = await login(person);
    expect(refused).toMatchObject({ status: 403, body: { message: expect.stringContaining('blocked') } });
    expect(refused.cookie).not.toContain('session_token');
    expect((await login({ ...person, password: 'not the password' })).status).toBe(401);
    await block(false);
    expect((await login(person)).status).toBe(200);
  });

  it('tells people when their password changes', async () => {
    const invite = await call('/api/invites', { cookie, body: {} });
    const person = newUser('changer');
    await call('/api/join', { body: { token: tokenOf(invite.body.url), ...person } });
    const session = await login(person);
    const change = (currentPassword: string) =>
      call('/api/auth/change-password', {
        cookie: session.cookie,
        body: { currentPassword, newPassword: 'another long password' },
      });
    expect((await change('wrong password')).status).toBe(400);
    expect((await call('/api/notifications/unread', { cookie: session.cookie })).body.count).toBe(0);
    expect((await change(person.password)).status).toBe(200);
    const list = await call('/api/notifications', { cookie: session.cookie });
    expect(list.body.rows).toMatchObject([{ category: 'security', title: 'Your password was changed', read: false }]);
  });

  it('shows the server page to admins, and sends test email only to the one asking', async () => {
    const info = await call('/api/admin/server', { cookie });
    expect(info.body).toMatchObject({
      emailReady: true,
      jobs: [{ name: 'reminders' }, { name: 'email' }, { name: 'backups' }, { name: 'prices' }, { name: 'cleanup' }],
    });
    expect(info.body.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect((await call('/api/admin/test-email', { cookie, method: 'POST' })).status).toBe(204);
    expect(sent).toMatchObject([{ to: [admin.email.toLowerCase()] }]);
    expect((await call('/api/admin/features/nope', { cookie, method: 'PUT', body: { enabled: true } })).status).toBe(
      400
    );
  });

  it('logs the person out everywhere after a password reset', async () => {
    const link = await call('/api/reset-links', { cookie, body: { email: admin.email } });
    const password = 'a completely new password';
    expect((await call('/api/reset', { body: { token: tokenOf(link.body.url), password } })).status).toBe(204);
    expect((await call('/api/me', { cookie })).status).toBe(401);
  });

  it('slows down password guessing, and a faked address does not help', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 8; i++) {
      const headers = { 'x-forwarded-for': `10.0.0.${i}`, 'x-financetracker-client-ip': `10.0.0.${i}` };
      const body = { email: admin.email, password: 'wrong password' };
      statuses.push((await call('/api/auth/sign-in/email', { body, headers })).status);
    }
    expect(statuses.at(-1)).toBe(429);
  });
});
