import type { CardData, CardQuery, DashboardPeriod, Day, SpaceFilter } from '@richebutler/contract';
import { and, eq, exists, gte, inArray, isNull, lte, sql, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { Actor } from '@/core/actor';
import { CoreError } from '@/core/errors';
import { requireFeature } from '@/core/features';
import { ilikeText } from '@/core/ledger';
import { netWorthHistory } from '@/core/net-worth-history';
import { periodOf } from '@/core/report';
import { addDays, addMonths, daysBetween } from '@/core/schedule';
import { visibleSpaces } from '@/core/spaces';
import { withTag } from '@/core/tags';
import type { Queryable } from '@/db/client';
import {
  ledgerAccount,
  ledgerTransaction,
  posting,
  space as spaceTable,
  tag as tagTable,
  transactionTag,
} from '@/db/schema';

interface Range {
  from: Day;
  to: Day;
}

/** Up to today, because days to come would only show as nothing. The stretch before has the same length. */
export function rangeOf(period: DashboardPeriod, today: Day): Range & { before: Range } {
  const months = (from: Day, end: Day, back: number) => {
    const to = end < today ? end : today;
    const start = addMonths(from, -back);
    const last = addDays(from, -1);
    // A whole month against a whole one, even if they differ in length.
    const same = to === end ? last : addDays(start, daysBetween(from, to));
    return { from, to, before: { from: start, to: same < last ? same : last } };
  };
  const days = (count: number) => {
    const from = addDays(today, 1 - count);
    return { from, to: today, before: { from: addDays(from, -count), to: addDays(from, -1) } };
  };
  const month = periodOf('month', today);
  switch (period) {
    case 'this_month':
      return months(month.from, month.to, 1);
    case 'last_month': {
      const last = periodOf('month', addDays(month.from, -1));
      return months(last.from, last.to, 1);
    }
    case 'last_30_days':
      return days(30);
    case 'last_90_days':
      return days(90);
    case 'last_6_months':
      return months(addMonths(month.from, -5), month.to, 6);
    case 'last_12_months':
      return months(addMonths(month.from, -11), month.to, 12);
    case 'this_fy':
    case 'this_year': {
      const { from, to } = periodOf(period === 'this_fy' ? 'fy' : 'year', today);
      return months(from, to, 12);
    }
    case 'last_fy':
    case 'last_year': {
      const { from, to } = periodOf(period === 'last_fy' ? 'fy' : 'year', addMonths(today, -12));
      return months(from, to, 12);
    }
  }
}

const mondayOf = (day: Day) => addDays(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7));

/** Every step of the time shown, so a day on which nothing happened is a zero and not a gap. */
function stepsOf(group: CardQuery['group'], { from, to }: Range): string[] | null {
  const steps: string[] = [];
  if (group === 'weekday') return ['1', '2', '3', '4', '5', '6', '7'];
  if (group === 'day') for (let day = from; day <= to; day = addDays(day, 1)) steps.push(day);
  else if (group === 'week') for (let day = mondayOf(from); day <= to; day = addDays(day, 7)) steps.push(day);
  else if (group === 'month') {
    for (let day = `${from.slice(0, 7)}-01`; day <= to; day = addMonths(day, 1)) steps.push(day.slice(0, 7));
  } else return null;
  return steps;
}

const category = alias(ledgerAccount, 'category');
const main = alias(posting, 'main');
const filtered = alias(posting, 'filtered');

const DIMENSIONS: Record<Exclude<CardQuery['group'], 'none'>, SQL<string>> = {
  category: sql`${category.name}`,
  tag: sql`${tagTable.name}`,
  payee: sql`${ledgerTransaction.description}`,
  account: sql`${ledgerAccount.name}`,
  space: sql`${spaceTable.name}`,
  day: sql`${ledgerTransaction.date}::text`,
  week: sql`to_char(date_trunc('week', ${ledgerTransaction.date}), 'YYYY-MM-DD')`,
  month: sql`to_char(${ledgerTransaction.date}, 'YYYY-MM')`,
  weekday: sql`extract(isodow from ${ledgerTransaction.date})::text`,
};

// Categories hold the other half of each entry: spending is positive there, and income negative.
const amount = sql`sum(${posting.amount})`;
const payments = sql`count(distinct ${ledgerTransaction.id})`;
const MEASURES: Record<CardQuery['measure'], SQL> = {
  spent: amount,
  received: sql`-${amount}`,
  kept: sql`-${amount}`,
  count: payments,
  average: sql`round(${amount} / nullif(${payments}, 0))`,
};

interface Row {
  group: string;
  split: string;
  value: number;
}

async function readEntries(
  db: Queryable,
  spaceIds: string[],
  query: CardQuery,
  range: Range,
  group: CardQuery['group'],
  split: CardQuery['split']
): Promise<Row[]> {
  const kinds = { spent: 'expense', count: 'expense', average: 'expense', received: 'income', kept: null } as const;
  const kind = kinds[query.measure];
  const none = sql<string>`''`;
  const all = db
    .select({
      group: group === 'none' ? none : DIMENSIONS[group],
      split: split ? DIMENSIONS[split] : none,
      value: sql<number>`${MEASURES[query.measure]}`.mapWith(Number),
    })
    .from(ledgerTransaction)
    .innerJoin(posting, eq(posting.transactionId, ledgerTransaction.id))
    .innerJoin(
      category,
      and(eq(category.id, posting.accountId), inArray(category.kind, kind ? [kind] : ['expense', 'income']))
    )
    .innerJoin(main, and(eq(main.transactionId, ledgerTransaction.id), eq(main.position, 0)))
    .innerJoin(ledgerAccount, eq(ledgerAccount.id, main.accountId))
    .innerJoin(spaceTable, eq(spaceTable.id, ledgerTransaction.spaceId))
    .$dynamic();
  // One with two tags counts for both, so tags can add up to more than the total.
  const chosen =
    group === 'tag' || split === 'tag'
      ? all
          .innerJoin(transactionTag, eq(transactionTag.transactionId, ledgerTransaction.id))
          .innerJoin(tagTable, eq(tagTable.id, transactionTag.tagId))
      : all;
  const rows = await chosen
    .where(
      and(
        inArray(ledgerTransaction.spaceId, spaceIds),
        isNull(ledgerTransaction.voidedAt),
        gte(ledgerTransaction.date, range.from),
        lte(ledgerTransaction.date, range.to),
        query.categories.length > 0 ? inArray(category.name, query.categories) : undefined,
        query.accounts.length > 0
          ? exists(
              db
                .select({ one: sql`1` })
                .from(filtered)
                .where(
                  and(eq(filtered.transactionId, ledgerTransaction.id), inArray(filtered.accountId, query.accounts))
                )
            )
          : undefined,
        query.tags.length > 0 ? withTag(db, query.tags) : undefined,
        query.search ? ilikeText(ledgerTransaction.description, query.search) : undefined
      )
    )
    .groupBy(sql`1`, sql`2`);
  // Nothing at all still gives one row without a group, whose sum is empty.
  return rows.filter(row => Number.isFinite(row.value)) as Row[];
}

const MOST_SERIES = 7;
const OTHER = 'Other';

const sumBy = (rows: Row[], key: 'group' | 'split') => {
  const sums = new Map<string, number>();
  for (const row of rows) sums.set(row[key], (sums.get(row[key]) ?? 0) + row.value);
  return sums;
};
/** The largest first. Names break ties, so nothing changes place between two looks at the same data. */
const largest = (sums: Map<string, number>) =>
  [...sums].sort(([a, x], [b, y]) => y - x || a.localeCompare(b)).map(([name]) => name);

/** Works out one card. Uses the permissions of whoever asks, never those of who made it. */
export async function cardData(
  db: Queryable,
  actor: Actor,
  query: CardQuery,
  { period, space, today, compare }: { period: DashboardPeriod; space: SpaceFilter; today: Day; compare: boolean }
): Promise<CardData> {
  await requireFeature(db, 'reports');
  const { before, ...range } = rangeOf(period, today);
  if (query.source === 'text') throw new CoreError('invalid', 'A text has no numbers.');
  if (query.source === 'net_worth') return netWorthCard(db, actor, space, range, today, compare);

  const spaceIds = await visibleSpaces(db, actor, space);
  const total = async (days: Range) =>
    (await readEntries(db, spaceIds, query, days, 'none', null)).reduce((sum, row) => sum + row.value, 0);
  const rows = await readEntries(db, spaceIds, query, range, query.group, query.split);

  // Averages cannot be added up, so for them there is no "Other".
  const canAdd = query.measure !== 'average';
  const steps = stepsOf(query.group, range);
  const ranked = steps ?? largest(sumBy(rows, 'group'));
  const shown = steps ? ranked : ranked.slice(0, query.limit);
  const hasRest = canAdd && shown.length < ranked.length;
  const names = query.split ? largest(sumBy(rows, 'split')) : [''];
  const named = new Set(names.slice(0, MOST_SERIES));
  const labels = hasRest ? [...shown, OTHER] : shown;
  const place = new Map(shown.map((name, index) => [name, index]));

  const series = new Map<string, number[]>();
  for (const name of named)
    series.set(
      name,
      labels.map(() => 0)
    );
  for (const row of rows) {
    const index = place.get(row.group) ?? (hasRest ? labels.length - 1 : -1);
    if (index < 0) continue;
    const name = named.has(row.split) ? row.split : OTHER;
    if (!series.has(name))
      series.set(
        name,
        labels.map(() => 0)
      );
    series.get(name)![index]! += row.value;
  }
  return {
    ...range,
    unit: query.measure === 'count' ? 'count' : 'money',
    labels,
    series: [...series].map(([name, values]) => ({ name: query.split ? name : null, values })),
    total: await total(range),
    before: compare ? { ...before, total: await total(before) } : null,
  };
}

/** What everything is worth at the end of each month, and today. */
async function netWorthCard(
  db: Queryable,
  actor: Actor,
  space: SpaceFilter,
  range: Range,
  today: Day,
  compare: boolean
): Promise<CardData> {
  const [year, month] = range.from.split('-').map(Number) as [number, number];
  const [thisYear, thisMonth] = today.split('-').map(Number) as [number, number];
  // From the end of the month before, so that a single month is a line too.
  const months = (thisYear - year) * 12 + thisMonth - month + 1;
  const past = (await netWorthHistory(db, actor, { space, months, today }))
    .filter(point => point.date <= range.to)
    .map(point => ({ day: point.date, value: point.owned - point.owed }));
  const first = past[0];
  const last = past.at(-1);
  return {
    ...range,
    unit: 'money',
    labels: past.map(point => point.day),
    series: [{ name: null, values: past.map(point => point.value) }],
    total: last?.value ?? 0,
    before: compare && first && past.length > 1 ? { from: first.day, to: first.day, total: first.value } : null,
  };
}
