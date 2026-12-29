import type { HistoryItem, Page, SpaceFilter } from '@richebutler/contract';
import { and, desc, eq, inArray, isNull, like, notInArray, or, sql } from 'drizzle-orm';
import { refuseAi, type Actor } from '@/core/actor';
import { requireAdmin } from '@/core/admin';
import { visibleSpaces } from '@/core/spaces';
import type { Queryable } from '@/db/client';
import { auditLog, authUser, historyDetail, space } from '@/db/schema';

/** Steps of another change that is listed already, and what is only counted. */
const NOT_SHOWN = ['split.land', 'reader.use'];
const PAGE = 50;

interface HistoryQuery {
  space: SpaceFilter;
  /** Only what happened to this one thing. */
  subject?: string;
  page?: number;
  pageSize?: number;
}

/**
 * Who changed what. For a space, everyone in it sees the same. What belongs to no space, such as logins and saved cards,
 * is shown to the person it is about and to nobody else.
 */
export async function listHistory(
  db: Queryable,
  actor: Actor,
  { space: filter, subject, page = 1, pageSize = PAGE }: HistoryQuery
): Promise<Page<HistoryItem>> {
  refuseAi(actor);
  const spaceIds = await visibleSpaces(db, actor, filter);
  const own = and(
    isNull(auditLog.spaceId),
    or(eq(auditLog.userId, actor.userId), eq(auditLog.subjectId, actor.userId))
  );
  const inSpaces = inArray(auditLog.spaceId, spaceIds);
  return read(
    db,
    and(filter === 'all' ? or(inSpaces, own) : inSpaces, subject ? eq(auditLog.subjectId, subject) : undefined),
    page,
    pageSize
  );
}

const SERVER_ACTIONS = ['user.%', 'feature.%', 'backup.%', 'server.%', 'reset.%', 'secret.%', 'reader.%'];
/** What people do with their own login is theirs, also on a server someone else runs. */
const THEIR_OWN = ['user.login', 'user.password', 'user.password_used'];

/** What was done to the server and to logins. Never anything about money. */
export async function listServerHistory(
  db: Queryable,
  actor: Actor,
  { page = 1, pageSize = PAGE }: { page?: number; pageSize?: number }
): Promise<Page<HistoryItem>> {
  await requireAdmin(db, actor);
  const about = or(...SERVER_ACTIONS.map(pattern => like(auditLog.action, pattern)));
  return read(db, and(isNull(auditLog.spaceId), about, notInArray(auditLog.action, THEIR_OWN)), page, pageSize);
}

async function read(
  db: Queryable,
  which: ReturnType<typeof and>,
  page: number,
  pageSize: number
): Promise<Page<HistoryItem>> {
  const where = and(which, notInArray(auditLog.action, NOT_SHOWN));
  const rows = await db
    .select({
      id: auditLog.id,
      at: auditLog.at,
      via: auditLog.via,
      who: authUser.name,
      action: auditLog.action,
      subjectId: auditLog.subjectId,
      spaceName: space.name,
      count: sql<string | null>`coalesce(${auditLog.detail} ->> 'added', ${auditLog.detail} ->> 'count')`,
      name: historyDetail.name,
      changes: historyDetail.changes,
    })
    .from(auditLog)
    .leftJoin(authUser, eq(authUser.id, auditLog.userId))
    .leftJoin(space, eq(space.id, auditLog.spaceId))
    .leftJoin(historyDetail, eq(historyDetail.auditId, auditLog.id))
    .where(where)
    .orderBy(desc(auditLog.id))
    .limit(pageSize)
    .offset((page - 1) * pageSize);
  // The person something was done to, when that is all there is to say, such as for a new login.
  const about = rows.filter(row => !row.name && row.subjectId).map(row => row.subjectId!);
  const people = about.length
    ? await db.select({ id: authUser.id, name: authUser.name }).from(authUser).where(inArray(authUser.id, about))
    : [];
  const total = await db.$count(auditLog, where);
  return {
    rows: rows.map(({ subjectId, at, count, name, changes, ...row }) => ({
      ...row,
      at: at.toISOString(),
      count: count === null ? null : Number(count),
      name: name ?? people.find(item => item.id === subjectId)?.name ?? null,
      changes: changes ?? [],
    })),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
  };
}
