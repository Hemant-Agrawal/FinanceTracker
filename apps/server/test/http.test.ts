import type { AddressInfo } from 'node:net';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createOTP } from '@better-auth/utils/otp';
import { createApp } from '@/app';
import { BackupService } from '@/backup/service';
import { readConfig } from '@/config';
import { listNotifications } from '@/core/notifications';
import { resetPassword, createResetLink, turnOffTwoFactor } from '@/core/access';
import { authPasskey, authRateLimit, authTwoFactor, pushDevice } from '@/db/schema';
import type { Database } from '@/db/client';
import type { Email } from '@/email';
import { createJobs } from '@/jobs';
import { createDatabase, newUser, tokenOf, mailBy, noMail } from './helpers';
import { version } from '../package.json';

const ORIGIN = 'http://localhost:3000';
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
  const backups = new BackupService(config, db, noMail);
  app = await createApp({
    config,
    db,
    backups,
    jobs: createJobs(db, {
      checkBackups: () => backups.tick(),
      loadMail: mailBy(sendEmail),
      sendPush: async () => 'sent',
      appUrl: ORIGIN,
      readGmail: async () => {},
    }),
    loadMail: mailBy(sendEmail),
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
  const isJson = response.headers.get('content-type')?.includes('json');
  return { status: response.status, body: text && isJson ? JSON.parse(text) : null, headers: response.headers };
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
    expect((await call('/api/status')).body).toEqual({ needsSetup: true, emailReady: true });
    // Another website cannot use the browser of someone who just installed it.
    const elsewhere = await call('/api/setup', { body: admin, origin: 'https://evil.test' });
    expect(elsewhere.status).toBe(403);
    expect((await call('/api/setup', { body: admin })).status).toBe(204);
    expect((await call('/api/setup', { body: newUser('late') })).status).toBe(409);

    const result = await login(admin);
    expect(result.status).toBe(200);
    expect(result.headers.getSetCookie()[0]).toMatch(/HttpOnly/i);
    expect(result.headers.getSetCookie()[0]).toMatch(/SameSite=Lax/i);
    cookie = result.cookie;
    const me = await call('/api/me', { cookie });
    expect(me.body).toMatchObject({ email: admin.email, role: 'admin', spaces: [{ kind: 'private', role: 'owner' }] });
    expect(me.body.version).toBe(version);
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
      '/api/notifications/push',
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

  it('lets someone with a password from an admin do nothing but choose their own', async () => {
    const person = { name: 'Papa', email: 'papa@example.test' };
    const made = await call('/api/admin/people', { cookie, body: person });
    expect(made.status).toBe(201);
    const first = await login({ ...person, password: made.body.password });
    expect((await call('/api/me', { cookie: first.cookie })).body.mustChangePassword).toBe(true);
    for (const path of [
      '/api/accounts',
      '/api/vault',
      '/api/handover',
      '/api/loans?today=2026-12-26',
      '/api/checks?today=2026-12-26',
      '/api/today?today=2026-12-26',
      '/api/contacts',
    ]) {
      expect((await call(path, { cookie: first.cookie })).status).toBe(403);
    }
    const password = 'my very own words';
    expect((await call('/api/me/password', { cookie: first.cookie, body: { password: 'short' } })).status).toBe(400);
    expect((await call('/api/me/password', { cookie: first.cookie, body: { password } })).status).toBe(204);
    // The old password and every device that used it are out.
    expect((await call('/api/me', { cookie: first.cookie })).status).toBe(401);
    expect((await login({ ...person, password: made.body.password })).status).toBe(401);
    const own = await login({ ...person, password });
    expect((await call('/api/accounts', { cookie: own.cookie })).status).toBe(200);
    // Nobody else can make logins, and a CVV is dropped even when it is sent.
    expect((await call('/api/admin/people', { cookie: own.cookie, body: newUser('x') })).status).toBe(403);
    const fields = { number: '4111 1111 1111 1111', cvv: '123', pin: '4321' };
    const card = { kind: 'card', label: 'Card', accountId: null, cardType: 'debit', fields };
    const saved = await call('/api/vault', { cookie: own.cookie, body: card });
    const shown = await call(`/api/vault/${saved.body.id}/reveal`, { cookie: own.cookie, method: 'POST' });
    expect(shown.body).toEqual({ number: '4111111111111111' });
    expect(shown.headers.get('cache-control')).toBe('no-store');
  });

  describe('with two-factor codes', () => {
    const person = newUser('careful');
    const cookieOf = (answer: { headers: Headers }) =>
      answer.headers
        .getSetCookie()
        .map(item => item.split(';')[0])
        .join('; ');
    const free = () => database.delete(authRateLimit);
    let secret: string;
    let backupCodes: string[];
    const code = () => createOTP(secret).totp();
    const send = async (cookies: string, kind: 'totp' | 'backup-code', value: string, trustDevice = false) => {
      await free();
      return call(`/api/auth/two-factor/verify-${kind}`, { cookie: cookies, body: { code: value, trustDevice } });
    };

    it('needs the password and a right code before they are on', async () => {
      const invite = await call('/api/invites', { cookie, body: {} });
      await call('/api/join', { body: { token: tokenOf(invite.body.url), ...person } });
      const session = await login(person);
      const enable = (password: string) =>
        call('/api/auth/two-factor/enable', { cookie: session.cookie, body: { password } });
      expect((await enable('not the password')).status).toBe(400);
      const setup = await enable(person.password);
      expect(setup.status).toBe(200);
      backupCodes = setup.body.backupCodes;
      const key = new URL(setup.body.totpURI).searchParams.get('secret')!;
      const { base32 } = await import('@better-auth/utils/base32');
      secret = new TextDecoder().decode(base32.decode(key));
      // Not yet: someone who gives up half way must still get in.
      expect((await login(person)).body.twoFactorRedirect).toBeUndefined();

      expect((await send(session.cookie, 'totp', '000000')).status).toBe(401);
      const confirmed = await send(session.cookie, 'totp', await code());
      expect(confirmed.status).toBe(200);
      const me = await call('/api/me', { cookie: cookieOf(confirmed) });
      expect(me.body.twoFactor).toBe(true);
      const { rows } = await listNotifications(
        database,
        { userId: me.body.id, via: 'app' },
        { unreadOnly: true, page: 1, pageSize: 5 }
      );
      expect(rows.map(row => row.title)).toEqual(['Two-factor codes are on']);
      // Neither the key nor the backup codes can be read from the database.
      const [stored] = await database.select().from(authTwoFactor);
      expect(JSON.stringify(stored)).not.toContain(secret);
      expect(JSON.stringify(stored)).not.toContain(backupCodes[0]);
    });

    it('opens nothing with the password alone', async () => {
      const half = await login(person);
      expect(half.body).toMatchObject({ twoFactorRedirect: true });
      expect((await call('/api/me', { cookie: half.cookie })).status).toBe(401);
      expect((await call('/api/accounts', { cookie: half.cookie })).status).toBe(401);
      expect((await send(half.cookie, 'totp', '123456')).status).toBe(401);
      const full = await send(half.cookie, 'totp', await code());
      expect((await call('/api/accounts', { cookie: cookieOf(full) })).status).toBe(200);
      for (const path of ['get-totp-uri', 'send-otp', 'verify-otp']) {
        const answer = await call(`/api/auth/two-factor/${path}`, { cookie: cookieOf(full), body: {} });
        expect(answer.status, path).toBe(404);
      }
    });

    it('takes a backup code once, and tells the person', async () => {
      const first = await login(person);
      expect((await send(first.cookie, 'backup-code', backupCodes[0]!)).status).toBe(200);
      const second = await login(person);
      expect((await send(second.cookie, 'backup-code', backupCodes[0]!)).status).toBe(401);
    });

    it('stops guessing, also from many addresses and fresh logins', async () => {
      for (let attempt = 0; attempt < 10; attempt++) {
        await free();
        const half = await login(person);
        await send(half.cookie, 'totp', '000000');
      }
      await free();
      const half = await login(person);
      const answer = await send(half.cookie, 'totp', await code());
      expect(answer.status).toBeGreaterThanOrEqual(400);
      expect(answer.body.message).toMatch(/locked/i);
      await database.update(authTwoFactor).set({ lockedUntil: null, failedVerificationCount: 0 });
    });

    it('skips the code on a trusted device, until the password is reset', async () => {
      await free();
      const half = await login(person);
      let trusted = cookieOf(await send(half.cookie, 'totp', await code(), true));
      const again = async () => {
        await free();
        const { email, password } = person;
        const answer = await call('/api/auth/sign-in/email', { cookie: trusted, body: { email, password } });
        // Each use hands out a new proof, so a stolen one is worth little.
        trusted = cookieOf(answer);
        return answer.body.twoFactorRedirect;
      };
      expect(await again()).toBeUndefined();
      const link = await createResetLink(database, 'cli', ORIGIN, person.email);
      await resetPassword(database, tokenOf(link.url), 'a brand new password', async password => {
        const { hashPassword } = await import('better-auth/crypto');
        return hashPassword(password);
      });
      person.password = 'a brand new password';
      expect(await again()).toBe(true);
    });

    it('can be turned off on the server for someone who lost everything', async () => {
      await turnOffTwoFactor(database, person.email.toUpperCase());
      await free();
      const session = await login(person);
      expect((await call('/api/me', { cookie: session.cookie })).body.twoFactor).toBe(false);
      await expect(turnOffTwoFactor(database, person.email)).rejects.toThrow('no two-factor');
    });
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
      jobs: [
        { name: 'reminders' },
        { name: 'handover' },
        { name: 'email' },
        { name: 'push' },
        { name: 'gmail' },
        { name: 'backups' },
        { name: 'rates' },
        { name: 'prices' },
        { name: 'updates' },
        { name: 'cleanup' },
      ],
    });
    expect(info.body.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect((await call('/api/admin/test-email', { cookie, method: 'POST' })).status).toBe(204);
    expect(sent).toMatchObject([{ to: [admin.email.toLowerCase()] }]);
    expect((await call('/api/admin/features/nope', { cookie, method: 'PUT', body: { enabled: true } })).status).toBe(
      400
    );
  });

  it('adds and removes passkeys only with the password', async () => {
    const own = await login(admin);
    const post = (path: string, body: unknown, cookies = own.cookie) =>
      call(`/api/auth/passkey/${path}`, { cookie: cookies, body });
    expect((await call('/api/auth/passkey/generate-register-options')).status).toBe(401);
    expect((await post('check-password', { password: admin.password }, '')).status).toBe(401);
    expect((await post('check-password', { password: 'not the password' })).status).toBe(400);
    expect((await post('check-password', { password: admin.password })).status).toBe(200);
    const options = await call('/api/auth/passkey/generate-register-options', { cookie: own.cookie });
    expect(options.body).toMatchObject({
      rp: { id: 'localhost' },
      authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
    });
    const refused = await post('verify-registration', { response: {}, name: 'x' });
    expect(refused.body.message).toBe('That password is not right.');

    const me = await call('/api/me', { cookie: own.cookie });
    const row = { userId: me.body.id, publicKey: 'x', counter: 0, deviceType: 'singleDevice', backedUp: false };
    await database.insert(authPasskey).values({ ...row, id: 'key-1', credentialID: 'credential-1', name: 'Mac' });
    expect((await call('/api/auth/passkey/list-user-passkeys', { cookie: own.cookie })).body).toHaveLength(1);
    expect((await post('update-passkey', { id: 'key-1', name: 'y' })).status).toBe(404);
    await database.delete(authRateLimit);
    expect((await post('delete-passkey', { id: 'key-1' })).status).toBe(400);
    expect(await database.$count(authPasskey)).toBe(1);
    expect((await post('delete-passkey', { id: 'key-1', password: admin.password })).status).toBe(200);
    expect(await database.$count(authPasskey)).toBe(0);
    // Taken away by a password reset, which comes further down.
    await database.insert(authPasskey).values({ ...row, id: 'key-2', credentialID: 'credential-2', name: 'Phone' });
  });

  it('sends notifications to a device until the person logs out on it', async () => {
    const own = await login(admin);
    const path = '/api/notifications/push';
    expect((await call(path, { cookie: own.cookie })).body.publicKey).toMatch(/^[\w-]{87}$/);
    const device = { endpoint: 'https://web.push.apple.com/abc', p256dh: 'p'.repeat(87), auth: 'a'.repeat(22) };
    const put = (body: unknown) => call(path, { cookie: own.cookie, method: 'PUT', body });
    expect((await put({ ...device, endpoint: 'https://localhost/x' })).status).toBe(400);
    expect((await put({ ...device, auth: 'short' })).status).toBe(400);
    expect((await put(device)).status).toBe(204);
    expect((await put(device)).status).toBe(204);
    expect(await database.$count(pushDevice)).toBe(1);
    // Another login of the same person has nothing to do with this device.
    expect((await call(path, { cookie, method: 'DELETE' })).status).toBe(204);
    expect(await database.$count(pushDevice)).toBe(1);
    await call('/api/auth/sign-out', { cookie: own.cookie, body: {} });
    expect(await database.$count(pushDevice)).toBe(0);
  });

  it('takes bank messages with a key that opens nothing else', async () => {
    const path = '/bank-messages';
    const { token } = (await call('/api/message-keys', { cookie, body: { name: 'My phone' } })).body;
    const headers = { authorization: `Bearer ${token}` };
    const text = 'Rs.45.00 debited from A/c XX1234 on 26-12-26 to VPA chai@okaxis (UPI Ref No 1)';
    // Phones are no browser, so there is no origin.
    expect((await call(path, { origin: null, headers, body: { text } })).body).toEqual({ status: 'waiting' });
    const plain = { ...headers, 'content-type': 'text/plain' };
    const again = await fetch(base + path, { method: 'POST', headers: plain, body: text });
    expect(await again.json()).toEqual({ status: 'known' });
    expect((await call(path, { origin: null, headers, body: {} })).status).toBe(400);
    expect((await call(path, { origin: null, headers })).status).toBe(405);
    // Being logged in is not enough here, and the key is not enough anywhere else.
    expect((await call(path, { cookie, body: { text } })).status).toBe(401);
    expect((await call('/api/me', { origin: null, headers })).status).toBe(401);
    expect((await call('/mcp', { origin: null, headers, body: {} })).status).toBe(401);
  });

  it('logs the person out everywhere after a password reset', async () => {
    const link = await call('/api/reset-links', { cookie, body: { email: admin.email } });
    const password = 'a completely new password';
    expect((await call('/api/reset', { body: { token: tokenOf(link.body.url), password } })).status).toBe(204);
    expect((await call('/api/me', { cookie })).status).toBe(401);
    expect(await database.$count(authPasskey)).toBe(0);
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
