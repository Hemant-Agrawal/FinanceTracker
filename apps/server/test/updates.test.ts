import { beforeAll, expect, it } from 'vitest';
import type { Actor } from '@/core/actor';
import { setFeature } from '@/core/features';
import { listNotifications, setMuted } from '@/core/notifications';
import type { Database } from '@/db/client';
import { checkForUpdates, checkNow, compareVersions, updateInfo } from '@/updates';
import { createAdmin, createDatabase, createMember } from './helpers';

let db: Database;
let admin: Actor;
beforeAll(async () => {
  ({ db } = await createDatabase());
  admin = await createAdmin(db);
});

const release = (tag: string, more = {}) => ({
  tag_name: tag,
  published_at: '2026-12-30T12:48:06Z',
  body: `Notes of ${tag}`,
  draft: false,
  prerelease: false,
  ...more,
});
const later = (hours: number) => new Date(Date.now() + hours * 3_600_000);

it('compares versions as numbers', () => {
  expect(compareVersions('0.10.0', '0.9.9')).toBeGreaterThan(0);
  expect(compareVersions('v1.0.0', '1.0.0')).toBe(0);
  expect(compareVersions('0.3.5', '0.4.0')).toBeLessThan(0);
});

it('tells admins what is newer than the version that runs', async () => {
  await checkForUpdates(db, () =>
    Promise.resolve([
      release('v0.4.0'),
      release('v0.10.0'),
      release('v0.3.5'),
      release('v0.5.0', { draft: true }),
      release('v0.6.0', { prerelease: true }),
      release('nightly'),
      // The Android app has its own versions.
      release('android-v0.11.0'),
      release('android-latest'),
    ])
  );
  const { current, newer } = await updateInfo(db, admin, '0.3.5');
  expect(current).toBe('0.3.5');
  expect(newer).toEqual([
    { version: '0.10.0', date: '2026-12-30', notes: 'Notes of v0.10.0' },
    { version: '0.4.0', date: '2026-12-30', notes: 'Notes of v0.4.0' },
  ]);
  expect((await updateInfo(db, admin, '0.10.0')).newer).toEqual([]);
  await expect(updateInfo(db, await createMember(db, admin, 'member'), '0.3.5')).rejects.toMatchObject({
    kind: 'forbidden',
  });
});

it('asks once a day, and never while it is off', async () => {
  const refuse = () => Promise.reject(new Error('must not load'));
  await checkForUpdates(db, refuse, later(5));
  await expect(checkForUpdates(db, refuse, later(25))).rejects.toThrow('must not load');
  await setFeature(db, admin, 'update_check', false);
  await checkForUpdates(db, refuse, later(25));
  expect((await updateInfo(db, admin, '0.3.5')).newer).toEqual([]);
  await setFeature(db, admin, 'update_check', true);
  // What cannot be read changes nothing.
  await expect(checkForUpdates(db, () => Promise.resolve({ message: 'rate limit' }), later(25))).rejects.toThrow();
  expect((await updateInfo(db, admin, '0.3.5')).newer).toHaveLength(2);
});

it('tells admins once per version, and stops after the update', async () => {
  const { db: own } = await createDatabase();
  const boss = await createAdmin(own);
  const member = await createMember(own, boss, 'member');
  const ask = (tags: string[], hours: number, current = '0.3.5') =>
    checkForUpdates(own, () => Promise.resolve(tags.map(tag => release(tag))), later(hours), current);
  const about = async (who: Actor) =>
    (await listNotifications(own, who, { unreadOnly: false, page: 1, pageSize: 50 })).rows
      .filter(item => item.category === 'updates')
      .map(item => [item.title, item.read]);

  await ask(['v0.3.5'], 0);
  expect(await about(boss)).toEqual([]);
  await ask(['v0.3.6', 'v0.3.7', 'v0.3.5'], 25);
  await ask(['v0.3.6', 'v0.3.7', 'v0.3.5'], 50);
  expect(await about(boss)).toEqual([['RicheButler 0.3.7 is out', false]]);
  expect(await about(member)).toEqual([]);
  // Right after the update, without asking GitHub again.
  await ask([], 51, '0.3.7');
  expect(await about(boss)).toEqual([['RicheButler 0.3.7 is out', true]]);
  await setMuted(own, boss, ['updates']);
  await ask(['v0.3.8'], 80, '0.3.7');
  expect(await about(boss)).toHaveLength(1);
});

it('asks at once for an admin, but not again within a minute', async () => {
  const { db: own } = await createDatabase();
  const boss = await createAdmin(own);
  let asked = 0;
  const load = () => {
    asked++;
    return Promise.resolve([release('v99.0.0')]);
  };
  await expect(checkNow(own, boss, () => Promise.reject(new Error('secret detail')))).rejects.toThrow(
    'GitHub could not be reached. Try again later.'
  );
  const found = await checkNow(own, boss, load);
  expect(found).toMatchObject({ newer: [{ version: '99.0.0' }], checkedAt: expect.any(String) });
  await checkNow(own, boss, load);
  expect(asked).toBe(1);
  await expect(checkNow(own, await createMember(own, boss, 'member'), load)).rejects.toMatchObject({
    kind: 'forbidden',
  });
  await setFeature(own, boss, 'update_check', false);
  await expect(checkNow(own, boss, load)).rejects.toThrow(/Features/);
  expect(asked).toBe(1);
});
