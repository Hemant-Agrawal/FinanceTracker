import type { Day, Paise, SpaceFilter } from '@financetracker/contract';
import { and, asc, eq, gte, inArray, isNull, lte, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { Actor } from '@/core/actor';
import { visibleSpaces } from '@/core/spaces';
import type { Queryable } from '@/db/client';
import { ledgerAccount, ledgerTransaction, posting } from '@/db/schema';

export type ReportGroup = 'category' | 'month' | 'account' | 'description';

export interface ReportRow {
  group: string;
  type: 'expense' | 'income';
  total: Paise;
  count: number;
}

const target = alias(ledgerAccount, 'target');
const targetPosting = alias(posting, 'target_posting');

/** Adds up spending and income. Moved money is neither, so it is left out. */
export async function report(
  db: Queryable,
  actor: Actor,
  query: { space: SpaceFilter; from: Day; to: Day; groupBy: ReportGroup }
): Promise<ReportRow[]> {
  const spaceIds = await visibleSpaces(db, actor, query.space);
  const group = {
    category: sql<string>`${target.name}`,
    month: sql<string>`to_char(${ledgerTransaction.date}, 'YYYY-MM')`,
    account: sql<string>`${ledgerAccount.name}`,
    description: sql<string>`${ledgerTransaction.description}`,
  }[query.groupBy];
  const total = sql<number>`sum(abs(${posting.amount}))`.mapWith(Number);
  const rows = await db
    .select({ group, type: ledgerTransaction.type, total, count: sql<number>`count(*)`.mapWith(Number) })
    .from(ledgerTransaction)
    .innerJoin(posting, and(eq(posting.transactionId, ledgerTransaction.id), eq(posting.position, 0)))
    .innerJoin(ledgerAccount, eq(ledgerAccount.id, posting.accountId))
    .innerJoin(targetPosting, and(eq(targetPosting.transactionId, ledgerTransaction.id), eq(targetPosting.position, 1)))
    .innerJoin(target, eq(target.id, targetPosting.accountId))
    .where(
      and(
        inArray(ledgerTransaction.spaceId, spaceIds),
        isNull(ledgerTransaction.voidedAt),
        inArray(ledgerTransaction.type, ['expense', 'income']),
        gte(ledgerTransaction.date, query.from),
        lte(ledgerTransaction.date, query.to)
      )
    )
    .groupBy(sql`1`, ledgerTransaction.type)
    .orderBy(query.groupBy === 'month' ? asc(sql`1`) : sql`3 desc`, asc(sql`1`))
    .limit(200);
  return rows as ReportRow[];
}
