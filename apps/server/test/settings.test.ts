import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { FEATURE_KEYS, fixFeatures, listFeatures, readFeatures, requireFeature, setFeature } from '@/core/features';
import { needsSetup } from '@/core/access';
import { createAdminFromSettings } from '@/core/first-admin';
import { readConfig } from '@/config';
import type { Database } from '@/db/client';
import { createAdmin, createDatabase, fakeHash, newUser } from './helpers';

const read = (more: Record<string, string> = {}) =>
  readConfig({
    DATABASE_URL: 'postgres://x',
    APP_SECRET: 'x'.repeat(32),
    APP_URL: 'http://localhost:3000',
    ...more,
  });

describe('the first admin from the settings', () => {
  let db: Database;
  beforeEach(async () => void ({ db } = await createDatabase()));
  const create = (more: Record<string, string>) => createAdminFromSettings(db, read(more), fakeHash);
  const people = () => db.query.authUser.findMany();

  it('is there before anyone can open the server', async () => {
    const { email, password } = newUser('asha');
    expect(
      await create({ ADMIN_NAME: 'Asha', ADMIN_EMAIL: ` ${email.toUpperCase()} `, ADMIN_PASSWORD: password })
    ).toBe(true);
    expect(await people()).toMatchObject([{ name: 'Asha', email, role: 'admin', mustChangePassword: false }]);
    expect(await needsSetup(db)).toBe(false);
  });

  it('is made once, and later settings change nothing, also wrong ones', async () => {
    const { email, password } = newUser('first');
    await create({ ADMIN_EMAIL: email, ADMIN_PASSWORD: password });
    expect((await people())[0]!.name).toBe('Admin');
    expect(await create({ ADMIN_EMAIL: 'other@example.test', ADMIN_PASSWORD: password })).toBe(false);
    // Someone took the password out, as the guide says.
    expect(await create({ ADMIN_EMAIL: email })).toBe(false);
    expect(await create({ ADMIN_EMAIL: 'x', ADMIN_PASSWORD: 'x' })).toBe(false);
    expect(await people()).toHaveLength(1);
  });

  it('stops the start instead of leaving the server open by mistake', async () => {
    const { email, password } = newUser('half');
    await expect(create({ ADMIN_EMAIL: email })).rejects.toThrow('ADMIN_PASSWORD is needed with ADMIN_EMAIL');
    await expect(create({ ADMIN_PASSWORD: password })).rejects.toThrow('ADMIN_EMAIL must be a whole email address');
    await expect(create({ ADMIN_EMAIL: 'asha', ADMIN_PASSWORD: password })).rejects.toThrow('ADMIN_EMAIL must be');
    await expect(create({ ADMIN_EMAIL: email, ADMIN_PASSWORD: 'short' })).rejects.toThrow('at least 10 characters');
    expect(await needsSetup(db)).toBe(true);
    // Left out, as Docker Compose passes it.
    expect(await create({ ADMIN_NAME: '', ADMIN_EMAIL: '', ADMIN_PASSWORD: '' })).toBe(false);
  });
});

describe('features in the settings', () => {
  let db: Database;
  beforeAll(async () => void ({ db } = await createDatabase()));
  afterAll(() => fixFeatures({}));
  const apply = (more: Record<string, string>) => fixFeatures(read(more).features);

  it('win over the switches in the app, and give them back when they are taken out', async () => {
    const admin = await createAdmin(db);
    await setFeature(db, admin, 'goals', true);
    apply({ FEATURE_FUND_PRICES: '1', FEATURE_SPLITTING: '0', FEATURE_GOALS: 'false', FEATURE_BILLS: '' });
    expect(await readFeatures(db)).toMatchObject({ fund_prices: true, splitting: false, goals: false, bills: true });
    await expect(requireFeature(db, 'goals')).rejects.toMatchObject({ kind: 'forbidden' });

    const fixed = (await listFeatures(db, admin)).filter(item => item.isFixed).map(item => item.key);
    expect(fixed.sort()).toEqual(['fund_prices', 'goals', 'splitting']);
    await expect(setFeature(db, admin, 'goals', true)).rejects.toMatchObject({ kind: 'conflict' });
    await setFeature(db, admin, 'bills', false);

    apply({});
    expect(await readFeatures(db)).toMatchObject({ fund_prices: true, splitting: true, goals: true, bills: false });
  });

  it('refuse a name that does not exist, and anything but on and off', () => {
    expect(() => read({ FEATURE_SPLITING: '0' })).toThrow(/FEATURE_SPLITING does not exist.*FEATURE_SPLITTING/);
    expect(() => read({ FEATURE_GOALS: '2' })).toThrow('FEATURE_GOALS must be 1 for on, or 0 for off');
    expect(read().features).toEqual({});
  });

  it('are all explained, and Docker Compose passes on every setting', () => {
    const file = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8');
    const guide = file('guide/src/content/docs/server/settings.md');
    for (const key of FEATURE_KEYS) expect(guide).toContain(`\`FEATURE_${key.toUpperCase()}\``);
    expect(file('docker-compose.yml')).toContain('env_file: .env');
  });

  it('are the same in the install guide as in the files themselves', () => {
    const file = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8');
    const guide = file('guide/src/content/docs/start/install.md');
    for (const name of ['docker-compose.yml', '.env.example']) expect(guide).toContain(`\n${file(name)}\`\`\``);
  });
});

describe('the database', () => {
  const url = (more: Record<string, string>) =>
    readConfig({ APP_SECRET: 'x'.repeat(32), DATABASE_URL: '', ...more }).DATABASE_URL;

  it('is put together from separate settings, with any character in the password', () => {
    expect(url({ DB_PASSWORD: 'postgres' })).toBe('postgres://richebutler:postgres@database:5432/richebutler');
    const own = new URL(
      url({
        DB_HOSTNAME: 'db.home',
        DB_PORT: '5433',
        DB_USERNAME: 'me',
        DB_PASSWORD: 'a@b:/#?%',
        DB_DATABASE_NAME: 'money',
      })
    );
    expect([own.host, own.username, own.pathname]).toEqual(['db.home:5433', 'me', '/money']);
    expect(decodeURIComponent(own.password)).toBe('a@b:/#?%');
  });

  it('can still be one address, as in older installs', () => {
    expect(url({ DATABASE_URL: 'postgres://a:b@c/d', DB_PASSWORD: 'x' })).toBe('postgres://a:b@c/d');
    expect(() => url({})).toThrow('DB_PASSWORD');
  });
});
