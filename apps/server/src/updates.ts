import type { Day, Release, UpdateInfo } from '@richebutler/contract';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import type { Actor } from '@/core/actor';
import { requireAdmin } from '@/core/admin';
import { readFeatures } from '@/core/features';
import type { Database, Queryable } from '@/db/client';
import { serverSetting } from '@/db/schema';
import { version } from '../package.json';

const SOURCE = 'https://api.github.com/repos/Hemant-Agrawal/RicheButler/releases?per_page=30';
const SAVED = 'releases';
/** A little under a day, so the check does not move later every day. */
const WAIT_MS = 20 * 60 * 60_000;
const MOST_NOTES = 20_000;

export type LoadReleases = () => Promise<unknown>;

export const loadFromGitHub: LoadReleases = async () => {
  const response = await fetch(SOURCE, {
    // GitHub wants a name. It gets that of the app, and nothing about this server.
    headers: { accept: 'application/vnd.github+json', 'user-agent': 'RicheButler' },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`GitHub answered with status ${response.status}`);
  return response.json();
};

const answer = z.array(
  z.object({
    tag_name: z.string(),
    published_at: z.string().nullable(),
    body: z.string().nullish(),
    draft: z.boolean().default(false),
    prerelease: z.boolean().default(false),
  })
);
const saved = z.array(z.object({ version: z.string(), date: z.string(), notes: z.string() }));

const numbersOf = (text: string) => /^v?(\d+)\.(\d+)\.(\d+)$/.exec(text)?.slice(1).map(Number);

/** Above zero when the first one is newer. */
export function compareVersions(a: string, b: string): number {
  const [left, right] = [numbersOf(a) ?? [0], numbersOf(b) ?? [0]];
  const at = left.findIndex((value, index) => value !== right[index]);
  return at === -1 ? 0 : left[at]! - (right[at] ?? 0);
}

/** Asks at most once a day, and never while the feature is off. */
export async function checkForUpdates(
  db: Database,
  load: LoadReleases = loadFromGitHub,
  now = new Date()
): Promise<void> {
  if (!(await readFeatures(db)).update_check) return;
  const [last] = await db.select().from(serverSetting).where(eq(serverSetting.key, SAVED));
  if (last && now.getTime() - last.updatedAt.getTime() < WAIT_MS) return;
  const value: Release[] = answer
    .parse(await load())
    .filter(item => !item.draft && !item.prerelease && item.published_at && numbersOf(item.tag_name))
    .map(item => ({
      version: item.tag_name.replace(/^v/, ''),
      date: item.published_at!.slice(0, 10) as Day,
      notes: (item.body ?? '').slice(0, MOST_NOTES),
    }));
  await db
    .insert(serverSetting)
    .values({ key: SAVED, value, updatedAt: now })
    .onConflictDoUpdate({ target: serverSetting.key, set: { value, updatedAt: now } });
}

/** Only for admins, because nobody else can update the server. */
export async function updateInfo(db: Queryable, actor: Actor, current = version): Promise<UpdateInfo> {
  await requireAdmin(db, actor);
  const isOn = (await readFeatures(db)).update_check;
  const [found] = isOn ? await db.select().from(serverSetting).where(eq(serverSetting.key, SAVED)) : [];
  const releases = saved.safeParse(found?.value).data ?? [];
  return {
    current,
    newer: releases
      .filter(item => compareVersions(item.version, current) > 0)
      .sort((a, b) => compareVersions(b.version, a.version)),
  };
}
