import { beforeAll, expect, it } from 'vitest';
import type { Actor } from '@/core/actor';
import { setFeature } from '@/core/features';
import type { Database } from '@/db/client';
import { checkForUpdates, compareVersions, updateInfo } from '@/updates';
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
