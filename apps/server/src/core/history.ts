import type { HistoryItem, Page, SpaceFilter } from '@richebutler/contract';
import { and, desc, eq, gte, inArray, isNotNull, isNull, like, lt, notInArray, or, sql, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { refuseAi, type Actor } from '@/core/actor';
import { requireAdmin } from '@/core/admin';
import { ilikeText } from '@/core/ledger';
import { visibleSpaces } from '@/core/spaces';
import type { Queryable } from '@/db/client';
import { auditLog, authUser, historyDetail, holding, holdingEntry, posting, space } from '@/db/schema';

/** Steps of another change that is listed already, and what is only counted. */
const NOT_SHOWN = ['split.land', 'reader.use'];
const PAGE = 50;

interface LogQuery {
  page?: number;
  pageSize?: number;
  /** Only lines older than this one. New lines on top then never shift what comes next. */
  before?: number;
  search?: string;
  /** Actions whose words fit the search, because only the app knows its language. */
  searchActions?: string[];
  /** The first part of an action, such as "bill". */
  area?: string[];
  via?: HistoryItem['via'];
  /** Moments. The end is not included. */
  from?: string;
  until?: string;
}

interface HistoryQuery extends LogQuery {
  space: SpaceFilter;
  /** Only what happened to this one thing. */
  subject?: string;
  /** Also what happened to the transactions of an account, and the statements a fund came from. */
  entries?: boolean;
}

/**
 * Who changed what. For a space, everyone in it sees the same. What belongs to no space, such as logins and saved cards,
 * is shown to the person it is about and to nobody else.
 */
export async function listHistory(
  db: Queryable,
  actor: Actor,
  { space: filter, subject, entries, ...query }: HistoryQuery
): Promise<Page<HistoryItem>> {
  refuseAi(actor);
  const spaceIds = await visibleSpaces(db, actor, filter);
  const own = and(
    isNull(auditLog.spaceId),
    or(eq(auditLog.userId, actor.userId), eq(auditLog.subjectId, actor.userId))
  );
  const inSpaces = inArray(auditLog.spaceId, spaceIds);
  const booked =
    subject && entries
      ? inArray(
          auditLog.subjectId,
          db
            .select({ id: sql<string>`${posting.transactionId}::text` })
            .from(posting)
            .where(eq(posting.accountId, subject))
        )
      : undefined;
  // A statement adds to several funds at once, so it is remembered by itself.
  const imported =
    subject && entries
      ? inArray(
          auditLog.subjectId,
          db
            .select({ id: sql<string>`${holdingEntry.importId}::text` })
            .from(holdingEntry)
            .innerJoin(holding, eq(holding.id, holdingEntry.holdingId))
            .where(and(isNotNull(holdingEntry.importId), or(eq(holding.id, subject), eq(holding.accountId, subject))))
        )
      : undefined;
  const about = subject ? or(eq(auditLog.subjectId, subject), booked, imported) : undefined;
  return read(db, and(filter === 'all' ? or(inSpaces, own) : inSpaces, about), query);
}

const SERVER_ACTIONS = ['user.%', 'feature.%', 'backup.%', 'server.%', 'reset.%', 'secret.%', 'reader.%', 'email.%'];
/** What people do with their own login is theirs, also on a server someone else runs. */
const THEIR_OWN = ['user.profile', 'user.login', 'user.password', 'user.password_used'];

/** What was done to the server and to logins. Never anything about money. */
export async function listServerHistory(db: Queryable, actor: Actor, query: LogQuery): Promise<Page<HistoryItem>> {
  await requireAdmin(db, actor);
  const about = or(...SERVER_ACTIONS.map(pattern => like(auditLog.action, pattern)));
  return read(db, and(isNull(auditLog.spaceId), about, notInArray(auditLog.action, THEIR_OWN)), query);
}

/** The person something was done to, such as for a new login. */
const other = alias(authUser, 'other');

/** Never more than the caller may see: every filter only narrows `which`. */
async function read(db: Queryable, which: SQL | undefined, query: LogQuery): Promise<Page<HistoryItem>> {
  const { page = 1, pageSize = PAGE, before, searchActions, area, via, from, until } = query;
  const search = query.search?.trim();
  const where = and(
    which,
    notInArray(auditLog.action, NOT_SHOWN),
    area?.length ? inArray(sql`split_part(${auditLog.action}, '.', 1)`, area) : undefined,
    via ? eq(auditLog.via, via) : undefined,
    from ? gte(auditLog.at, new Date(from)) : undefined,
    until ? lt(auditLog.at, new Date(until)) : undefined,
    search
      ? or(
          ilikeText(historyDetail.name, search),
          ilikeText(authUser.name, search),
          and(isNull(historyDetail.name), ilikeText(other.name, search)),
          searchActions?.length ? inArray(auditLog.action, searchActions) : undefined
        )
      : undefined
  );
  const rows = await db
    .select({
      id: auditLog.id,
      at: auditLog.at,
      via: auditLog.via,
      who: authUser.name,
      action: auditLog.action,
      about: other.name,
      spaceName: space.name,
      count: sql<string | null>`coalesce(${auditLog.detail} ->> 'added', ${auditLog.detail} ->> 'count')`,
      name: historyDetail.name,
      changes: historyDetail.changes,
    })
    .from(auditLog)
    .leftJoin(authUser, eq(authUser.id, auditLog.userId))
    .leftJoin(space, eq(space.id, auditLog.spaceId))
    .leftJoin(historyDetail, eq(historyDetail.auditId, auditLog.id))
    .leftJoin(other, eq(other.id, auditLog.subjectId))
    .where(and(where, before ? lt(auditLog.id, before) : undefined))
    .orderBy(desc(auditLog.id))
    .limit(pageSize)
    .offset((page - 1) * pageSize);
  const [counted] = await db
    .select({ total: sql<number>`count(*)`.mapWith(Number) })
    .from(auditLog)
    .leftJoin(authUser, eq(authUser.id, auditLog.userId))
    .leftJoin(historyDetail, eq(historyDetail.auditId, auditLog.id))
    .leftJoin(other, eq(other.id, auditLog.subjectId))
    .where(where);
  const { total } = counted!;
  return {
    rows: rows.map(({ about, at, count, name, changes, ...row }) => ({
      ...row,
      at: at.toISOString(),
      count: count === null ? null : Number(count),
      name: name ?? about,
      changes: changes ?? [],
    })),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
  };
}
