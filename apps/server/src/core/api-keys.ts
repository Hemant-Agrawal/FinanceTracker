import { createHash, randomBytes } from 'node:crypto';
import type { ApiAccess, ApiKey, NewApiKey } from '@richebutler/contract';
import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { CoreError } from '@/core/errors';
import { readFeatures, requireFeature } from '@/core/features';
import { notify } from '@/core/notifications';
import { listSpaces } from '@/core/spaces';
import type { Database, Queryable } from '@/db/client';
import { apiKey, authUser } from '@/db/schema';

const MOST_KEYS = 20;
const hashOf = (token: string) => createHash('sha256').update(token).digest('hex');

export async function createApiKey(
  db: Database,
  actor: Actor,
  appUrl: string,
  input: { name: string; access: ApiAccess; spaceIds: string[] }
): Promise<NewApiKey> {
  refuseAi(actor);
  await requireFeature(db, 'api');
  const own = new Set((await listSpaces(db, actor)).map(item => item.id));
  if (!input.spaceIds.every(id => own.has(id))) throw new CoreError('missing', 'Space not found.');
  const token = `rb_${randomBytes(32).toString('base64url')}`;
  return db.transaction(async tx => {
    // One at a time, so the limit holds when several arrive together.
    await tx.select({ id: authUser.id }).from(authUser).where(eq(authUser.id, actor.userId)).for('update');
    if ((await tx.$count(apiKey, eq(apiKey.userId, actor.userId))) >= MOST_KEYS) {
      throw new CoreError('invalid', 'Remove a key you no longer use first.');
    }
    const [created] = await tx
      .insert(apiKey)
      .values({ ...input, userId: actor.userId, tokenHash: hashOf(token) })
      .returning({ id: apiKey.id });
    await audit(tx, actor, { action: 'api_key.add', subjectId: created!.id, detail: { access: input.access } });
    await notify(tx, [actor.userId], {
      category: 'security',
      title: `${input.name} got a key to your money data`,
      body: 'If this was not you, remove it and change your password.',
      link: '/keys',
    });
    return { id: created!.id, token, url: new URL('/api/v1', appUrl).href };
  });
}

export async function listApiKeys(db: Queryable, actor: Actor): Promise<ApiKey[]> {
  refuseAi(actor);
  const names = new Map((await listSpaces(db, actor)).map(item => [item.id, item.name]));
  const rows = await db
    .select()
    .from(apiKey)
    .where(eq(apiKey.userId, actor.userId))
    .orderBy(desc(apiKey.createdAt), desc(apiKey.id));
  return rows.map(row => ({
    id: row.id,
    name: row.name,
    access: row.access,
    spaces: row.spaceIds.flatMap(id => names.get(id) ?? []),
    createdAt: row.createdAt.toISOString(),
    lastUsedAt: row.lastUsedAt?.toISOString() ?? null,
  }));
}

/** The key stops working at once. */
export async function removeApiKey(db: Database, actor: Actor, id: string): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    const removed = await tx
      .delete(apiKey)
      .where(and(eq(apiKey.id, id), eq(apiKey.userId, actor.userId)))
      .returning({ id: apiKey.id });
    if (removed.length === 0) throw new CoreError('missing', 'Key not found.');
    await audit(tx, actor, { action: 'api_key.remove', subjectId: id });
  });
}

export interface OpenKey {
  id: string;
  access: ApiAccess;
  timezone: string;
  actor: Actor;
}

/** Empty for anything unknown, for a blocked person, and while the feature is off. */
export async function openApiKey(db: Queryable, token: string): Promise<OpenKey | null> {
  const [found] = await db
    .select({ key: apiKey, timezone: authUser.timezone })
    .from(apiKey)
    .innerJoin(authUser, eq(authUser.id, apiKey.userId))
    .where(and(eq(apiKey.tokenHash, hashOf(token)), isNull(authUser.blockedAt)));
  if (!found || !(await readFeatures(db)).api) return null;
  const { id, userId, access, spaceIds } = found.key;
  // Once a minute is enough to see whether a key is still in use.
  await db
    .update(apiKey)
    .set({ lastUsedAt: new Date() })
    .where(
      and(eq(apiKey.id, id), sql`(${apiKey.lastUsedAt} is null or ${apiKey.lastUsedAt} < now() - interval '1 minute')`)
    );
  return { id, access, timezone: found.timezone, actor: { userId, via: 'api', spaces: spaceIds } };
}
