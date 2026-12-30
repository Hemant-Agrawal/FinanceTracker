import type { Day, Release, UpdateInfo } from '@richebutler/contract';
import { and, eq, inArray, isNull } from 'drizzle-orm';
import { z } from 'zod';
import { refuseAi, type Actor } from '@/core/actor';
import { requireAdmin } from '@/core/admin';
import { CoreError } from '@/core/errors';
import { readFeatures } from '@/core/features';
import { notify } from '@/core/notifications';
import type { Database, Queryable } from '@/db/client';
import { authUser, notification, serverSetting } from '@/db/schema';
import { version } from '../package.json';

const SOURCE = 'https://api.github.com/repos/Hemant-Agrawal/RicheButler/releases?per_page=30';
const SAVED = 'releases';
/** A little under a day, so the check does not move later every day. */
const WAIT_MS = 20 * 60 * 60_000;
const MINUTE_MS = 60_000;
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
  now = new Date(),
  current = version,
  wait = WAIT_MS
): Promise<void> {
  await clearOld(db, current);
  if (!(await readFeatures(db)).update_check) return;
  const [last] = await db.select().from(serverSetting).where(eq(serverSetting.key, SAVED));
  if (last && now.getTime() - last.updatedAt.getTime() < wait) return;
  const value: Release[] = answer
    .parse(await load())
    .filter(item => !item.draft && !item.prerelease && item.published_at && numbersOf(item.tag_name))
    .map(item => ({
      version: item.tag_name.replace(/^v/, ''),
      date: item.published_at!.slice(0, 10) as Day,
      notes: (item.body ?? '').slice(0, MOST_NOTES),
    }));
  await db.transaction(async tx => {
    await tx
      .insert(serverSetting)
      .values({ key: SAVED, value, updatedAt: now })
      .onConflictDoUpdate({ target: serverSetting.key, set: { value, updatedAt: now } });
    await tellAdmins(tx, newerThan(value, current)[0]?.version);
  });
}

/** For an admin who does not want to wait. Pressing again and again asks GitHub only once a minute. */
export async function checkNow(db: Database, actor: Actor, load: LoadReleases): Promise<UpdateInfo> {
  await requireAdmin(db, actor);
  refuseAi(actor);
  if (!(await readFeatures(db)).update_check) {
    throw new CoreError('invalid', 'Turn on the update notice under Features first.');
  }
  try {
    await checkForUpdates(db, load, new Date(), version, MINUTE_MS);
  } catch {
    // The reason is of no use on screen. It can be a missing connection, or GitHub that is busy.
    throw new CoreError('conflict', 'GitHub could not be reached. Try again later.');
  }
  return updateInfo(db, actor);
}

const KEY = 'update:';

/** Once for each version. When several came out since the last look, only the newest one counts. */
async function tellAdmins(db: Queryable, newest: string | undefined): Promise<void> {
  if (!newest) return;
  const admins = await db
    .select({ id: authUser.id })
    .from(authUser)
    .where(and(eq(authUser.role, 'admin'), isNull(authUser.blockedAt)));
  await notify(
    db,
    admins.map(admin => admin.id),
    {
      category: 'updates',
      title: `RicheButler ${newest} is out`,
      body: 'See what is new, and how to update.',
      link: '/settings/about?changes=1',
      onceKey: `${KEY}${newest}`,
    }
  );
}

/** After an update, nobody has to be told about it any more. */
async function clearOld(db: Queryable, current: string): Promise<void> {
  const open = await db
    .select({ id: notification.id, onceKey: notification.onceKey })
    .from(notification)
    .where(and(eq(notification.category, 'updates'), isNull(notification.readAt)));
  const old = open.filter(item => compareVersions(item.onceKey?.slice(KEY.length) ?? '', current) <= 0);
  if (old.length === 0) return;
  await db
    .update(notification)
    .set({ readAt: new Date() })
    .where(
      inArray(
        notification.id,
        old.map(item => item.id)
      )
    );
}

const newerThan = (releases: Release[], current: string) =>
  releases
    .filter(item => compareVersions(item.version, current) > 0)
    .sort((a, b) => compareVersions(b.version, a.version));

/** Only for admins, because nobody else can update the server. */
export async function updateInfo(db: Queryable, actor: Actor, current = version): Promise<UpdateInfo> {
  await requireAdmin(db, actor);
  const isOn = (await readFeatures(db)).update_check;
  const [found] = isOn ? await db.select().from(serverSetting).where(eq(serverSetting.key, SAVED)) : [];
  const releases = saved.safeParse(found?.value).data ?? [];
  return { current, checkedAt: found?.updatedAt.toISOString() ?? null, newer: newerThan(releases, current) };
}
