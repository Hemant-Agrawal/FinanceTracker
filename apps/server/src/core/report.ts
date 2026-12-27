import type { Day, Paise, ReportPeriod, SpaceFilter, SpendingReport } from '@financetracker/contract';
import { and, asc, eq, gte, inArray, isNull, lte, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { Actor } from '@/core/actor';
import { requireFeature } from '@/core/features';
import { addDays, addMonths, daysBetween, endOfMonth } from '@/core/schedule';
import { visibleSpaces } from '@/core/spaces';
import type { Queryable } from '@/db/client';
import { ledgerAccount, ledgerTransaction, posting } from '@/db/schema';

export type ReportGroup = 'category' | 'day' | 'month' | 'account' | 'description';

export interface ReportRow {
  group: string;
  type: 'expense' | 'income';
  total: Paise;
  count: number;
}

const category = alias(ledgerAccount, 'category');
const main = alias(posting, 'main');

/**
 * Adds up spending and income by the categories they were put into. Money that came back lowers what was spent. Moved
 * money is neither, so it is left out.
 */
export async function report(
  db: Queryable,
  actor: Actor,
  query: { space: SpaceFilter; from: Day; to: Day; groupBy: ReportGroup }
): Promise<ReportRow[]> {
  const spaceIds = await visibleSpaces(db, actor, query.space);
  const group = {
    category: sql<string>`${category.name}`,
    day: sql<string>`${ledgerTransaction.date}::text`,
    month: sql<string>`to_char(${ledgerTransaction.date}, 'YYYY-MM')`,
    account: sql<string>`${ledgerAccount.name}`,
    description: sql<string>`${ledgerTransaction.description}`,
  }[query.groupBy];
  // Categories hold the other half of each entry, so income is negative there.
  const total = sql<number>`sum(case when ${category.kind} = 'expense' then ${posting.amount} else -${posting.amount} end)`;
  const isTime = query.groupBy === 'month' || query.groupBy === 'day';
  const rows = await db
    .select({
      group,
      type: category.kind,
      total: total.mapWith(Number),
      count: sql<number>`count(distinct ${ledgerTransaction.id})`.mapWith(Number),
    })
    .from(ledgerTransaction)
    .innerJoin(posting, eq(posting.transactionId, ledgerTransaction.id))
    .innerJoin(category, and(eq(category.id, posting.accountId), inArray(category.kind, ['expense', 'income'])))
    .innerJoin(main, and(eq(main.transactionId, ledgerTransaction.id), eq(main.position, 0)))
    .innerJoin(ledgerAccount, eq(ledgerAccount.id, main.accountId))
    .where(
      and(
        inArray(ledgerTransaction.spaceId, spaceIds),
        isNull(ledgerTransaction.voidedAt),
        gte(ledgerTransaction.date, query.from),
        lte(ledgerTransaction.date, query.to)
      )
    )
    .groupBy(sql`1`, category.kind)
    .orderBy(isTime ? asc(sql`1`) : sql`3 desc`, asc(sql`1`))
    .limit(isTime ? 1000 : 200);
  return rows as ReportRow[];
}

const PAYEES = 10;

/** First and last day of the month, financial year (April to March) or calendar year a day is in. */
export function periodOf(period: ReportPeriod, day: Day): { from: Day; to: Day } {
  const year = Number(day.slice(0, 4));
  if (period === 'month') return { from: `${day.slice(0, 7)}-01`, to: endOfMonth(day) };
  if (period === 'year') return { from: `${year}-01-01`, to: `${year}-12-31` };
  const start = Number(day.slice(5, 7)) < 4 ? year - 1 : year;
  return { from: `${start}-04-01`, to: `${start + 1}-03-31` };
}

/** Everything the report page shows about the period that `day` is in. */
export async function spendingReport(
  db: Queryable,
  actor: Actor,
  { space, period, day, today }: { space: SpaceFilter; period: ReportPeriod; day: Day; today: Day }
): Promise<SpendingReport> {
  await requireFeature(db, 'reports');
  const { from, to } = periodOf(period, day);
  const earlier = periodOf(period, addDays(from, -1));
  // Half a month against a whole one would always look like saving.
  const isRunning = from <= today && today < to;
  const sameDay = addDays(earlier.from, daysBetween(from, today));
  const before = { from: earlier.from, to: isRunning && sameDay < earlier.to ? sameDay : earlier.to };

  const total = (rows: ReportRow[], type: ReportRow['type']) =>
    rows.reduce((sum, row) => sum + (row.type === type ? row.total : 0), 0);
  const read = (groupBy: ReportGroup, range: { from: Day; to: Day }) => report(db, actor, { space, ...range, groupBy });
  const now = await read('category', { from, to });
  const then = await read('category', before);
  const months = await read('month', { from: period === 'month' ? addMonths(from, -5) : from, to });
  const payees = await read('description', { from, to });

  const spending = now
    .filter(row => row.type === 'expense')
    .map(row => ({
      name: row.group,
      amount: row.total,
      before: then.find(item => item.type === 'expense' && item.group === row.group)?.total ?? 0,
    }));
  const count = period === 'month' ? 6 : 12;
  const first = period === 'month' ? addMonths(from, -5) : from;
  return {
    from,
    to,
    spent: total(now, 'expense'),
    received: total(now, 'income'),
    before: { ...before, spent: total(then, 'expense') },
    spending,
    income: now.filter(row => row.type === 'income').map(row => ({ name: row.group, amount: row.total })),
    months: Array.from({ length: count }, (_, index) => {
      const month = addMonths(first, index).slice(0, 7);
      const own = months.filter(row => row.group === month);
      return { month, spent: total(own, 'expense'), received: total(own, 'income') };
    }),
    payees: payees
      .filter(row => row.type === 'expense' && row.total > 0)
      .slice(0, PAYEES)
      .map(row => ({ name: row.group, amount: row.total, count: row.count })),
  };
}
