import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Actor } from '@/core/actor';
import {
  getEmailSetup,
  loadMail,
  moveEmailPassword,
  removeEmailSettings,
  setEmailSettings,
  type ConnectMail,
  type ServerEmail,
} from '@/core/email-settings';
import { listTemplates, setTemplate, writeEmail } from '@/core/email-templates';
import { FieldCipher } from '@/core/secrets';
import type { Database } from '@/db/client';
import { auditLog, authUser, emailOutbox, notification, serverSetting } from '@/db/schema';
import type { Email, SmtpServer } from '@/email';
import { queueEmail } from '@/outbox';
import { APP_URL, createAdmin, createDatabase, createMember } from './helpers';
import { startServer, type Server } from './server';

const cipher = new FieldCipher('a-secret-that-is-only-for-these-tests');
const PASSWORD = 'made-up-password';
const input = {
  isOn: true,
  host: 'smtp.example.com',
  port: 587,
  security: 'starttls',
  ignoreCertificate: false,
  user: 'me@example.com',
  from: 'RicheButler <money@example.com>',
  address: 'https://money.example.com/some/page',
} as const;
const OLD: ServerEmail = {
  SMTP_URL: 'smtps://old%40example.com:p%40ss@mail.example.com',
  SMTP_FROM: 'old@example.com',
  APP_URL,
};

let ways: { server: SmtpServer | string; from: string }[] = [];
let sent: Email[] = [];
let problem: string | null = null;
const connect: ConnectMail = (server, from) => {
  ways.push({ server, from });
  return async email => {
    if (problem) throw Object.assign(new Error('secret words of the server'), { code: problem });
    sent.push(email);
  };
};
beforeEach(() => {
  ways = [];
  sent = [];
  problem = null;
});

describe('setting up email in the app', () => {
  let db: Database;
  let admin: Actor;
  const save = (changes: object = {}, server: ServerEmail = {}, who = admin) =>
    setEmailSettings(db, cipher, connect, server, who, { ...input, password: PASSWORD, ...changes });
  const load = (server: ServerEmail = {}) => loadMail(db, cipher, connect, server);

  beforeAll(async () => {
    ({ db } = await createDatabase());
    admin = await createAdmin(db);
  });
  beforeEach(async () => {
    await db.delete(serverSetting);
    await db.delete(emailOutbox);
  });

  it('is only for admins in the app', async () => {
    const member = await createMember(db, admin, 'member');
    await expect(save({}, {}, member)).rejects.toThrow('Only server admins');
    await expect(save({}, {}, { ...admin, via: 'ai' })).rejects.toThrow('assistant');
    await expect(getEmailSetup(db, member, {})).rejects.toThrow('Only server admins');
    await expect(removeEmailSettings(db, {}, member)).rejects.toThrow('Only server admins');
    await expect(listTemplates(db, member)).rejects.toThrow('Only server admins');
    await expect(setTemplate(db, member, 'reset', null)).rejects.toThrow('Only server admins');
    expect(ways).toEqual([]);
  });

  it('tries it with an email to the admin, then keeps the password encrypted and to itself', async () => {
    await save();
    expect(sent).toHaveLength(1);
    expect(sent[0]!.to).toHaveLength(1);
    expect(await getEmailSetup(db, admin, {})).toEqual({
      source: 'app',
      settings: { ...input, address: 'https://money.example.com', hasPassword: true },
      fixedAddress: null,
    });
    const rows = [await db.select().from(serverSetting), await db.select().from(auditLog)];
    expect(JSON.stringify(rows)).not.toContain(PASSWORD);

    const mail = await load();
    expect(mail!.appUrl).toBe('https://money.example.com');
    expect(ways.at(-1)).toMatchObject({ server: { host: input.host, password: PASSWORD }, from: input.from });
  });

  it('saves nothing when the test fails, and says why without the words of the mail server', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const cases = { EAUTH: 'user name or password', ETIMEDOUT: 'does not answer', ESOCKET: 'secure', EODD: 'settings' };
    for (const [code, words] of Object.entries(cases)) {
      problem = code;
      await expect(save()).rejects.toThrow(words);
    }
    expect(JSON.stringify(log.mock.calls)).not.toContain('secret words');
    log.mockRestore();
    expect((await getEmailSetup(db, admin, {})).source).toBeNull();
  });

  it('keeps the password only for the same server, login and protection', async () => {
    await save();
    const again = (changes: object) => save({ password: undefined, ...changes });
    await again({ from: 'other@example.com' });
    expect(ways.at(-1)!.server).toMatchObject({ password: PASSWORD });
    for (const other of [{ host: 'smtp.example.org' }, { port: 2525 }, { user: 'you' }, { security: 'tls' }]) {
      await expect(again(other)).rejects.toThrow('Enter the password');
    }
  });

  it('refuses what would send links that open a login unprotected, or reaches where it should not', async () => {
    await expect(save({ security: 'none' })).rejects.toThrow('has to be encrypted');
    await expect(save({ ignoreCertificate: true })).rejects.toThrow('has to be valid');
    await expect(save({ host: '169.254.169.254' })).rejects.toThrow('cannot be used');
    await expect(save({ host: 'smtp://smtp.example.com' })).rejects.toThrow('only the name');
    await expect(save({ from: 'money' })).rejects.toThrow('Enter the sender');
    await expect(save({ from: 'a@example.com, b@example.com' })).rejects.toThrow('Enter the sender');
    await expect(save({ address: 'money.example.com' })).rejects.toThrow('whole address');
    expect(ways).toEqual([]);
    await save({ host: '192.168.1.20', security: 'none', ignoreCertificate: true, user: '', password: undefined });
    expect(ways[0]!.server).toMatchObject({ password: null });
  });

  it('can be turned off while the mail server is down, and forgets what waited', async () => {
    await save();
    await queueEmail(db, { to: 'a@example.test', subject: 'Rent is due', text: 'Tomorrow' });
    problem = 'ETIMEDOUT';
    await save({ isOn: false, password: undefined });
    expect(await load()).toBeNull();
    expect(await db.select().from(emailOutbox)).toEqual([]);
    problem = null;
    await save({ password: undefined });
    expect(await load()).not.toBeNull();
  });

  it('uses SMTP_URL until something is saved here, and again after that is removed', async () => {
    expect(await getEmailSetup(db, admin, OLD)).toMatchObject({
      source: 'server',
      settings: { host: 'mail.example.com', port: 465, security: 'tls', user: 'old@example.com', hasPassword: false },
      fixedAddress: APP_URL,
    });
    expect((await load(OLD))!.appUrl).toBe(APP_URL);
    expect(ways.at(-1)).toEqual({ server: OLD.SMTP_URL, from: OLD.SMTP_FROM });

    await save({}, OLD);
    // APP_URL is the only address that works, so links cannot lead elsewhere.
    expect((await load(OLD))!.appUrl).toBe(APP_URL);
    expect(ways.at(-1)!.server).toMatchObject({ host: input.host });
    await removeEmailSettings(db, OLD, admin);
    // Without the password, which only the server knows.
    await save({ isOn: false, password: undefined }, OLD);
    expect(await load(OLD)).toBeNull();
    await removeEmailSettings(db, OLD, admin);
    await load(OLD);
    expect(ways.at(-1)!.server).toBe(OLD.SMTP_URL);
  });

  it('tells the other admins', async () => {
    const other = await createMember(db, admin, 'other');
    await db.update(authUser).set({ role: 'admin' }).where(eq(authUser.id, other.userId));
    await db.delete(notification);
    await save();
    const told = await db.select().from(notification);
    expect(told.map(item => [item.userId, item.category])).toEqual([[other.userId, 'security']]);
  });

  it('moves the password to a new APP_SECRET, and turns email off when it is lost', async () => {
    await save();
    const next = new FieldCipher('another-secret-that-is-only-for-tests');
    await db.transaction(tx => moveEmailPassword(tx, cipher, next));
    await loadMail(db, next, connect, {});
    expect(ways.at(-1)!.server).toMatchObject({ password: PASSWORD });
    await db.transaction(tx => moveEmailPassword(tx, null, cipher));
    expect((await getEmailSetup(db, admin, {})).settings).toMatchObject({
      isOn: false,
      host: input.host,
      hasPassword: false,
    });
  });
});

describe('own words for emails', () => {
  let db: Database;
  let admin: Actor;
  beforeAll(async () => {
    ({ db } = await createDatabase());
    admin = await createAdmin(db);
  });

  it('fills them in once, and goes back to the first ones', async () => {
    const values = { name: '{link}', place: 'RicheButler', link: 'https://x.example/join#abc', days: 7 };
    const first = await writeEmail(db, 'invite', values);
    expect(first.subject).toBe('{link} invited you to RicheButler');
    await setTemplate(db, admin, 'invite', { subject: 'नमस्ते {name}', text: 'यहाँ जुड़ें: {link}' });
    expect(await writeEmail(db, 'invite', { ...values, name: 'Asha\r\nBcc: x' })).toEqual({
      subject: 'नमस्ते Asha Bcc: x',
      text: `यहाँ जुड़ें: ${values.link}`,
    });
    expect((await listTemplates(db, admin)).map(item => [item.key, item.isChanged])).toEqual([
      ['invite', true],
      ['reset', false],
      ['reminder', false],
    ]);
    await setTemplate(db, admin, 'invite', null);
    expect(await writeEmail(db, 'invite', values)).toEqual(first);
  });

  it('has a made-up value for every place, so the preview is complete', async () => {
    for (const { subject, text, samples } of await listTemplates(db, admin)) {
      const used = [...`${subject}\n${text}`.matchAll(/\{(\w+)\}/g)].map(match => match[1]!);
      expect(Object.keys(samples).sort()).toEqual([...new Set(used)].sort());
    }
  });

  it('refuses a text without its link, or with a place that does not exist', async () => {
    const save = (subject: string, text: string) => setTemplate(db, admin, 'reset', { subject, text });
    await expect(save('Password {link}', 'Hello')).rejects.toThrow('needs the place link');
    await expect(save('Password', '{link} {name}')).rejects.toThrow('no place named name');
  });
});

describe('through the app', () => {
  let server: Server;
  beforeAll(async () => void (server = await startServer(null, { connectMail: connect })));
  afterAll(() => server.app.close());

  it('counts at once, without a restart', async () => {
    const isReady = async () => (await server.visitor('GET', '/api/status')).body.emailReady;
    expect(await isReady()).toBe(false);
    const answer = await server.admin.call('PUT', '/api/admin/email', { ...input, password: PASSWORD });
    expect(answer.status).toBe(204);
    expect(await isReady()).toBe(true);
    const words = { subject: 'New password', text: 'Here: {link}' };
    expect((await server.admin.call('PUT', '/api/admin/email/templates/reset', words)).status).toBe(204);
    sent = [];
    expect((await server.visitor('POST', '/api/forgot', { email: server.admin.email })).status).toBe(204);
    await vi.waitFor(() => expect(sent.map(item => item.subject)).toEqual(['New password']));
    expect(sent[0]!.text).toMatch(new RegExp(`^Here: ${APP_URL}/\\S+$`));
    expect((await server.admin.call('GET', '/api/admin/email')).text).not.toContain(PASSWORD);
    expect((await server.admin.call('PUT', '/api/admin/email/templates/other', words)).status).toBe(400);
    expect((await server.admin.call('DELETE', '/api/admin/email')).status).toBe(204);
    const { rows } = (await server.admin.call('GET', '/api/admin/history?pageSize=500')).body;
    const actions = rows.map((row: { action: string }) => row.action);
    expect(actions).toEqual(expect.arrayContaining(['email.change', 'email.template', 'email.remove']));
    expect(await isReady()).toBe(false);
  });
});
