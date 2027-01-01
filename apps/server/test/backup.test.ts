import { randomBytes, randomUUID } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sql } from 'drizzle-orm';
import { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';
import { ALL_TABLES, BACKED_UP, fileNameFor, NOT_BACKED_UP, timeOf } from '@/backup/format';
import { readBackup, restoreInto } from '@/backup/read';
import { outdated } from '@/backup/retention';
import { BackupService } from '@/backup/service';
import { RemoteStorage } from '@/backup/storage';
import { readConfig } from '@/config';
import type { Actor } from '@/core/actor';
import { closeAsset, createAsset, reopenAsset } from '@/core/assets';
import { addAttachment } from '@/core/attachments';
import { importCas } from '@/core/cas-import';
import { addEntry, createAccount, listAccounts, setDeleted } from '@/core/ledger';
import { countUnread, listNotifications } from '@/core/notifications';
import { FieldCipher } from '@/core/secrets';
import { listVault, revealVaultItem } from '@/core/vault';
import { connect, runMigrations, type Database } from '@/db/client';
import { auditLog, authSession } from '@/db/schema';
import type { Email } from '@/email';
import { createAdmin, createDatabase, createMember, openAccount, privateSpace, mailBy, noMail } from './helpers';

let folder: string;
let url: string;
let db: Database;
let admin: Actor;
let clock = new Date('2026-12-25T02:30:00Z');
const later = (hours: number) => (clock = new Date(clock.getTime() + hours * 3_600_000));

const configFor = (extra: Record<string, string> = {}) =>
  readConfig({
    DATABASE_URL: url,
    APP_SECRET: 'x'.repeat(32),
    APP_URL: 'http://localhost:3000',
    BACKUP_DIR: join(folder, 'backups'),
    ...extra,
  });

beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'financetracker-backup-'));
  ({ url, db } = await createDatabase());
  admin = await createAdmin(db);
  const accountId = await openAccount(db, admin, await privateSpace(db, admin), 'HDFC', 1_00_000_00);
  // Text that would break a careless file format.
  for (const description of [
    'Milk',
    'tab\there',
    'line\nbreak',
    '\\.',
    'पेट्रोल ₹',
    `quote ' " \\N`,
    'COPY "x" FROM stdin;',
  ]) {
    await addEntry(db, admin, {
      type: 'expense',
      accountId,
      category: 'Groceries',
      amount: 101,
      date: '2026-12-20',
      description,
    });
  }
  const gone = await addEntry(db, admin, {
    type: 'expense',
    accountId,
    category: 'Fuel',
    amount: 500,
    date: '2026-12-20',
    description: 'deleted',
  });
  await setDeleted(db, admin, gone, true);
  const kept = await addEntry(db, admin, {
    type: 'expense',
    accountId,
    category: 'Fuel',
    amount: 500,
    date: '2026-12-20',
    description: 'with a photo',
    tags: ['Goa'],
  });
  // Every kind of byte, and as large as a file can be, because it becomes one very long line.
  const photo = Buffer.concat([Buffer.from('ffd8ff', 'hex'), randomBytes(5 * 1024 * 1024 - 3)]);
  await addAttachment(db, admin, kept, { name: 'bill.jpg', data: photo });
  // Its tables point at each other, so the order they are restored in matters.
  const { spaceId } = (await listAccounts(db, admin, 'all'))[0]!;
  const funds = await createAccount(db, admin, {
    spaceId,
    name: 'Funds',
    kind: 'investment',
    holder: null,
    openingBalance: 0,
    date: '2026-04-01',
  });
  const rows = [
    '01-Apr-2026 To 30-Apr-2026',
    'Folio No: 5550001',
    'EX01-Example Fund - ISIN: INF000X01AA1',
    'Opening Unit Balance: 0.000',
    '05-Apr-2026 Purchase 1,000.00 100.000 10.0000 100.000',
    'Closing Unit Balance: 100.000 NAV on 30-Apr-2026: INR 11.0000',
  ];
  await importCas(db, admin, 'test-secret', { accountId: funds, rows, indexes: [0] });
  const deposit = await createAsset(db, admin, {
    target: { spaceId, name: 'Deposit', holder: null },
    kind: 'fd',
    maturesOn: '2027-04-01',
    maturityValue: null,
    provider: null,
    rate: null,
    monthly: null,
    date: '2026-04-01',
    value: 500_00,
    invested: null,
  });
  const payout = { toAccountId: accountId, amount: 1 };
  await closeAsset(db, admin, deposit.accountId, { date: '2026-05-01', payout });
  // The one paisa goes back out, so the balance below stays easy to check.
  await reopenAsset(db, admin, deposit.accountId);
  await closeAsset(db, admin, deposit.accountId, { date: '2026-05-01', payout: null });
  await db
    .insert(authSession)
    .values({ id: 's1', userId: admin.userId, token: 'live-session', expiresAt: new Date('2030-01-01') });
});
afterAll(() => rm(folder, { recursive: true, force: true }));

/** Every row of every backed up table, to compare one database with another. */
async function contentsOf(databaseUrl: string) {
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  const all: Record<string, string[]> = {};
  for (const table of BACKED_UP) {
    const { rows } = await client.query<{ row: string }>(`SELECT t::text AS row FROM ${table} t ORDER BY 1`);
    all[table] = rows.map(item => item.row);
  }
  await client.end();
  return all;
}

async function emptyDatabase(): Promise<string> {
  const name = `restore_${randomUUID().replaceAll('-', '')}`;
  const client = new Client({ connectionString: `${inject('postgresUrl')}/postgres` });
  await client.connect();
  await client.query(`CREATE DATABASE ${name}`);
  await client.end();
  return `${inject('postgresUrl')}/${name}`;
}

async function restoreTo(databaseUrl: string, path: string, key: string, waitSeconds?: number) {
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    return await restoreInto(client, path, key, waitSeconds);
  } finally {
    await client.end();
  }
}

async function makeBackup() {
  const service = new BackupService(configFor(), db, noMail, () => clock);
  const { key, recipient } = await service.createKey(admin);
  await service.enable(admin, recipient);
  await service.runNow(admin);
  const status = await service.status(admin);
  expect(status.runs[0]).toMatchObject({ succeeded: true, problem: null });
  return { service, key, path: join(folder, 'backups', fileNameFor(clock)) };
}

describe('backup and restore', () => {
  it('covers every table in the database, or leaves it out by choice', async () => {
    const { rows } = await db.execute<{ name: string }>(
      sql`SELECT tablename AS name FROM pg_tables WHERE schemaname = 'public'`
    );
    expect(rows.map(row => row.name).sort()).toEqual([...ALL_TABLES].sort());
    expect([...BACKED_UP, ...NOT_BACKED_UP].sort()).toEqual([...ALL_TABLES].sort());
  });

  it('brings back every row into an empty database, which then keeps working', async () => {
    const { key, path } = await makeBackup();
    const target = await emptyDatabase();
    const before = await contentsOf(url);
    await restoreTo(target, path, key);
    await runMigrations(target);

    const after = await contentsOf(target);
    // The restore adds one line about itself to the audit log.
    expect(after.audit_log!.filter(row => !row.includes('server.restore'))).toEqual(before.audit_log);
    expect({ ...after, audit_log: [] }).toEqual({ ...before, audit_log: [] });

    const restored = connect(target);
    const accounts = await listAccounts(restored.db, admin, 'all');
    const account = accounts.find(item => item.name === 'HDFC');
    expect(accounts.find(item => item.name === 'Funds')!.balance).toBe(1_100_00);
    expect(account!.balance).toBe(1_00_000_00 - 7 * 101 - 500);
    const entry = {
      type: 'expense' as const,
      accountId: account!.id,
      category: 'Fuel',
      amount: 1,
      date: '2026-12-26',
      description: 'new',
    };
    await addEntry(restored.db, admin, entry);
    expect(await restored.db.select().from(authSession)).toHaveLength(0);
    // The guards came back too.
    await expect(restored.db.delete(auditLog)).rejects.toThrow();
    await expect(restored.db.execute(sql`UPDATE posting SET amount = 1 WHERE position = 0`)).rejects.toThrow();
    await restored.pool.end();
  });

  it('restores a backup made by an older version, then updates it', async () => {
    // Made-up data, saved before the admin and notification tables existed. This key opens nothing else.
    const key = 'AGE-SECRET-KEY-1Q8NEMQ33DLJUGAD7SKADX2Z5UFKG62Y2SZ3C4GNS2TJZHD9ZYDMQFZUE45';
    const target = await emptyDatabase();
    await restoreTo(target, fileURLToPath(new URL('./fixtures/backup-3-migrations.sql.gz.age', import.meta.url)), key);
    await runMigrations(target);
    const restored = connect(target);
    const user = await restored.db.query.authUser.findFirst();
    const actor: Actor = { userId: user!.id, via: 'app' };
    expect((await listAccounts(restored.db, actor, 'all'))[0]).toMatchObject({
      name: 'HDFC',
      balance: 5_000_00 - 123_45,
    });
    expect(await countUnread(restored.db, actor)).toBe(0);
    expect(user).toMatchObject({ blockedAt: null, mutedNotifications: [] });
    await restored.pool.end();
  });

  it('opens a backup and a saved card from when the app was called FinanceTracker', async () => {
    // Made-up data. This key opens nothing else.
    const key = 'AGE-SECRET-KEY-1TKQ3L64AF994XK6L4KS0DLAYRD2SRYFJX4V7VMH5LRE3LSZGZ74SN4KQRM';
    const target = await emptyDatabase();
    await restoreTo(target, fileURLToPath(new URL('./fixtures/backup-before-rename.sql.gz.age', import.meta.url)), key);
    await runMigrations(target);
    const restored = connect(target);
    const user = await restored.db.query.authUser.findFirst();
    const actor: Actor = { userId: user!.id, via: 'app' };
    const cipher = new FieldCipher('made-up-secret-from-before-the-rename');
    const [card] = await listVault(restored.db, cipher, actor);
    expect(card).toMatchObject({ label: 'Old card', ending: '1111', problem: null });
    expect((await revealVaultItem(restored.db, cipher, actor, card!.id)).number).toBe('4111111111111111');
    await restored.pool.end();
  });

  it('replaces existing data, and leaves other tables in the database alone', async () => {
    const { key, path } = await makeBackup();
    const other = await createDatabase();
    await createAdmin(other.db);
    await other.db.execute(sql`CREATE TABLE someone_elses (id int)`);
    await other.pool.end();
    await restoreTo(other.url, path, key);
    const after = await contentsOf(other.url);
    expect(after.auth_user).toEqual((await contentsOf(url)).auth_user);
    const client = new Client({ connectionString: other.url });
    await client.connect();
    await expect(client.query('SELECT * FROM someone_elses')).resolves.toBeDefined();
    await client.end();
  });

  it('changes nothing when the key is wrong or the file is damaged', async () => {
    const { service, key, path } = await makeBackup();
    const other = await createDatabase();
    await createAdmin(other.db);
    await other.pool.end();
    const before = await contentsOf(other.url);

    const wrong = (await service.createKey(admin)).key;
    await expect(restoreTo(other.url, path, wrong)).rejects.toThrow('does not open this backup');
    await expect(restoreTo(other.url, path, 'nonsense')).rejects.toThrow('not a backup key');

    const good = await readFile(path);
    const bent = Buffer.from(good);
    bent[bent.length - 40]! ^= 1;
    for (const [name, bytes] of [
      ['cut', good.subarray(0, good.length - 60)],
      ['bent', bent],
    ] as const) {
      const damaged = join(folder, name);
      await writeFile(damaged, bytes);
      await expect(restoreTo(other.url, damaged, key), name).rejects.toThrow('damaged');
    }
    expect(await contentsOf(other.url)).toEqual(before);
  });

  it('gives up with a clear message while the app is still using the database', async () => {
    const { key, path } = await makeBackup();
    const other = await createDatabase();
    const busy = new Client({ connectionString: other.url });
    await busy.connect();
    await busy.query('BEGIN; SELECT * FROM auth_user');
    await expect(restoreTo(other.url, path, key, 1)).rejects.toThrow('Stop the app first');
    await busy.end();
    await other.pool.end();
  });

  it('shows nothing readable in the file, and never stores the key', async () => {
    const { key, path } = await makeBackup();
    const file = await readFile(path);
    expect(file.toString('latin1')).not.toContain('example.test');
    expect(file.subarray(0, 21).toString()).toBe('age-encryption.org/v1');
    const { rows } = await db.execute(sql`SELECT value::text FROM server_setting`);
    expect(JSON.stringify(rows)).not.toContain(key);
    await expect(readBackup(path, key)).resolves.toMatchObject({ footer: { rows: { auth_user: 1 } } });
  });
});

describe('which backups are kept', () => {
  const daily = (days: number) =>
    Array.from({ length: days }, (_, i) => fileNameFor(new Date(Date.UTC(2026, 11, 25 - i, 2, 30))));

  it('keeps 7 days and 4 weeks', () => {
    const names = daily(60);
    const removed = outdated(names);
    const kept = names.filter(name => !removed.includes(name));
    expect(kept.slice(0, 7)).toEqual(names.slice(0, 7));
    // Friday 25 December back to the 19th, then the Sundays that ended the two weeks before.
    expect(kept.slice(7).map(name => timeOf(name)!.toISOString().slice(0, 10))).toEqual(['2026-12-13', '2026-12-06']);
  });

  it('never removes old backups just because time passed, or files it does not know', () => {
    expect(outdated(daily(3))).toEqual([]);
    expect(outdated(['notes.txt', 'financetracker-2020.zip'])).toEqual([]);
  });

  it('keeps only the newest of several in one day', () => {
    const [early, late] = [2, 9].map(hour => fileNameFor(new Date(Date.UTC(2026, 11, 25, hour))));
    expect(outdated([early!, late!])).toEqual([early]);
  });
});

describe('schedule and alerts', () => {
  it('is for admins only', async () => {
    const member = await createMember(db, admin, 'member');
    const service = new BackupService(configFor(), db, noMail);
    for (const attempt of [
      () => service.status(member),
      () => service.createKey(member),
      () => service.enable(member, 'x'),
      () => service.runNow(member),
    ]) {
      await expect(attempt()).rejects.toMatchObject({ kind: 'forbidden' });
    }
  });

  it('runs daily, retries hourly after a failure, and emails admins once a day until it is solved', async () => {
    const { db: own, url: ownUrl } = await createDatabase();
    const boss = await createAdmin(own);
    const sent: Email[] = [];
    const mail = async (email: Email) => void sent.push(email);
    const make = (dir: string) =>
      new BackupService({ ...configFor(), DATABASE_URL: ownUrl, BACKUP_DIR: dir }, own, mailBy(mail), () => clock);
    const works = make(join(folder, 'daily'));
    const blocker = join(folder, 'a-file');
    await writeFile(blocker, '');
    const broken = make(join(blocker, 'inside'));
    const count = async () => (await works.status(boss)).runs.length;

    await works.tick();
    expect(await count()).toBe(0);
    expect((await works.status(boss)).warning).toMatchObject({ urgent: false });

    await works.enable(boss, (await works.createKey(boss)).recipient);
    await works.tick();
    await works.tick();
    expect(await count()).toBe(1);
    later(23);
    await works.tick();
    expect(await count()).toBe(1);
    expect(sent).toHaveLength(0);

    later(2);
    await broken.tick();
    await broken.tick();
    expect(await count()).toBe(2);
    expect(sent).toHaveLength(1);
    expect(sent[0]!.to).toHaveLength(1);
    expect((await works.status(boss)).warning).toMatchObject({ urgent: true });

    later(1);
    await broken.tick();
    expect(await count()).toBe(3);
    expect(sent).toHaveLength(1);
    later(24);
    await broken.tick();
    expect(sent).toHaveLength(2);
    expect(sent[1]!.text).toContain('more than 2 days');

    // In the app too, once per calendar day.
    const seen = await listNotifications(own, boss, { unreadOnly: true, page: 1, pageSize: 10 });
    expect(seen.rows.map(row => row.title)).toEqual(['Backups need attention', 'Backups need attention']);

    later(1);
    await works.tick();
    expect((await works.status(boss)).warning).toMatchObject({ urgent: false });
    expect(await readdir(join(folder, 'daily'))).toHaveLength(2);
  });

  it('never runs two backups at once', async () => {
    const { service } = await makeBackup();
    later(1);
    const results = await Promise.all([service.run(), service.run(), service.run()]);
    expect(results.filter(Boolean)).toHaveLength(1);
  });
});

describe('off-server copy', () => {
  const files = new Map<string, Buffer>();
  let server: Server;
  let refuse = false;
  let storage: Record<string, string>;

  beforeAll(async () => {
    // Stands in for S3: keeps files in memory, and insists on a signed request with a known length.
    server = createServer((request, response) => {
      const chunks: Buffer[] = [];
      request.on('data', chunk => chunks.push(chunk));
      request.on('end', () => {
        const signed = request.headers.authorization?.startsWith('AWS4-HMAC-SHA256 Credential=id/');
        const name = request.url!.split('?')[0]!.replace('/bucket', '').slice(1);
        if (refuse || !signed) return response.writeHead(403).end();
        if (request.method === 'PUT') {
          if (!request.headers['content-length']) return response.writeHead(411).end();
          files.set(name, Buffer.concat(chunks));
        } else if (request.method === 'DELETE') files.delete(name);
        else if (name) return response.end(files.get(name));
        else return response.end([...files.keys()].map(key => `<Contents><Key>${key}</Key></Contents>`).join(''));
        response.end();
      });
    });
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    storage = {
      BACKUP_S3_ENDPOINT: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
      BACKUP_S3_BUCKET: 'bucket',
      BACKUP_S3_KEY_ID: 'id',
      BACKUP_S3_SECRET: 'secret',
    };
  });
  afterAll(() => server.close());

  it('uploads an identical copy that can be downloaded and opened, and tidies up old ones', async () => {
    files.set('financetracker-2020-01-01T000000Z.sql.gz.age', Buffer.from('old'));
    files.set('keep-me.txt', Buffer.from('not ours'));
    for (let i = 0; i < 8; i++) files.set(fileNameFor(new Date(Date.UTC(2026, 9, 1 + i * 7))), Buffer.from('weekly'));
    later(24);
    const config = configFor(storage);
    const service = new BackupService(config, db, noMail, () => clock);
    const { key, recipient } = await service.createKey(admin);
    await service.enable(admin, recipient);
    await service.runNow(admin);
    expect((await service.status(admin)).warning).toBeNull();

    const name = fileNameFor(clock);
    expect(files.get(name)).toEqual(await readFile(join(folder, 'backups', name)));
    expect(files.has('financetracker-2020-01-01T000000Z.sql.gz.age')).toBe(false);
    expect(files.has('keep-me.txt')).toBe(true);
    await RemoteStorage.from(config)!.download(name, join(folder, 'downloaded'));
    await expect(readBackup(join(folder, 'downloaded'), key)).resolves.toBeDefined();
  });

  it('reports a failed upload, but still keeps the local backup', async () => {
    refuse = true;
    later(24);
    const service = new BackupService(configFor(storage), db, noMail, () => clock);
    await service.runNow(admin);
    const { warning, runs } = await service.status(admin);
    expect(runs[0]!.succeeded).toBe(false);
    expect(warning!.message).toContain('status 403');
    expect(await readdir(join(folder, 'backups'))).toContain(fileNameFor(clock));
  });
});

describe('settings', () => {
  it('refuses half a storage or email setup, and treats empty values as not set', () => {
    expect(() => configFor({ BACKUP_S3_BUCKET: 'only-this' })).toThrow(
      'BACKUP_S3_ENDPOINT is needed with BACKUP_S3_BUCKET'
    );
    expect(() => configFor({ SMTP_URL: 'smtp://localhost' })).toThrow('SMTP_FROM');
    expect(configFor({ SMTP_URL: '', TRUST_PROXY: '' })).toMatchObject({ TRUST_PROXY: 0 });
  });
});
