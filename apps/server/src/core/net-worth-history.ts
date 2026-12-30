import type {
  Account,
  ChartRange,
  Day,
  NetWorthPoint,
  Paise,
  Price,
  SpaceFilter,
  WealthPart,
} from '@richebutler/contract';
import { and, asc, eq, inArray, isNull, lte, sql } from 'drizzle-orm';
import type { Actor } from '@/core/actor';
import { isLoan } from '@/core/asset-kinds';
import { convert, rateOn, RUPEE } from '@/core/currency';
import { listBooks, ownAmount } from '@/core/ledger';
import { getNetWorth } from '@/core/net-worth';
import { CoreError } from '@/core/errors';
import { addDays, addMonths, daysBetween, endOfMonth } from '@/core/schedule';
import { adjustPrice, lastTraded, replay } from '@/core/stocks';
import { valueOf } from '@/core/units';
import type { Queryable } from '@/db/client';
import {
  asset,
  assetValue,
  fundPrice,
  holding,
  holdingEntry,
  ledgerAccount,
  ledgerTransaction,
  posting,
} from '@/db/schema';

type Known = { date: Day; price: Price };
const newest = (prices: Known[], day: Day): Known | null =>
  prices.reduce<Known | null>(
    (best, item) => (item.date <= day && (!best || item.date >= best.date) ? item : best),
    null
  );

/** More would not be seen in a chart, and takes longer to work out. */
const MOST_POINTS = 60;

/** Days spread evenly over a time that ends today, without today. Never from before anything was known. */
export function daysOf(range: ChartRange, today: Day, known: Day | null): Day[] {
  const starts: Record<Exclude<ChartRange, 'all'>, Day> = {
    '1d': addDays(today, -1),
    '1w': addDays(today, -7),
    '1m': addMonths(today, -1),
    '6m': addMonths(today, -6),
    '1y': addMonths(today, -12),
    '5y': addMonths(today, -60),
  };
  if (!known) return [];
  const start = range === 'all' || starts[range] < known ? known : starts[range];
  const length = Math.max(0, daysBetween(start, today));
  const count = Math.min(length, MOST_POINTS);
  return Array.from({ length: count }, (_, index) => addDays(start, Math.round((index * length) / count)));
}

interface HistoryQuery {
  space: SpaceFilter;
  months?: number;
  today: Day;
  of?: WealthPart;
  range?: ChartRange;
  /** Only this account, or only this one fund or stock. */
  account?: string;
  holding?: string;
  /** Exactly these days, and not today. */
  on?: Day[];
}

/**
 * What everything was worth at the end of each month, worked out from what is there today. So a transaction that is
 * added late also corrects the past. Investments are worth their units of that day at the last price known by then.
 */
export async function netWorthHistory(
  db: Queryable,
  actor: Actor,
  { space, months = 12, today, of = 'everything', range, account: only, holding: onlyHolding, on }: HistoryQuery
): Promise<NetWorthPoint[]> {
  const kind = { everything: null, investments: 'investment', loans: 'loan' }[of];
  const [held] = onlyHolding
    ? await db.select({ accountId: holding.accountId }).from(holding).where(eq(holding.id, onlyHolding))
    : [];
  const one = onlyHolding ? (held?.accountId ?? '') : only;
  const books = (await listBooks(db, actor, space)).filter(
    account => (!kind || account.kind === kind) && (one === undefined || account.id === one)
  );
  if (one !== undefined && books.length === 0) throw new CoreError('missing', 'Account not found.');
  const ids = books.map(account => account.id);
  if (ids.length === 0) return [];
  const first = `${today.slice(0, 7)}-01`;

  const accounts = await db.select().from(ledgerAccount).where(inArray(ledgerAccount.id, ids));
  const moves = await db
    .select({
      id: posting.accountId,
      date: ledgerTransaction.date,
      isOpening: sql<boolean>`${ledgerTransaction.type} = 'opening'`,
      amount: sql<number>`sum(${ownAmount})`.mapWith(Number),
    })
    .from(posting)
    .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, posting.transactionId))
    .where(and(inArray(posting.accountId, ids), isNull(ledgerTransaction.voidedAt), lte(ledgerTransaction.date, today)))
    .groupBy(posting.accountId, ledgerTransaction.date, sql`3`);
  const movesOf = Map.groupBy(moves, row => row.id);
  const moved = (id: string, from: Day | null, to: Day, withOpening: boolean): Paise =>
    (movesOf.get(id) ?? []).reduce(
      (sum, row) =>
        sum + ((!from || row.date > from) && row.date <= to && (withOpening || !row.isOpening) ? row.amount : 0),
      0
    );

  const assets = new Map(
    (await db.select().from(asset).where(inArray(asset.accountId, ids))).map(row => [row.accountId, row])
  );
  const values = Map.groupBy(
    await db.select().from(assetValue).where(inArray(assetValue.accountId, ids)).orderBy(asc(assetValue.date)),
    row => row.accountId
  );
  const holdings = await db
    .select()
    .from(holding)
    .where(onlyHolding ? eq(holding.id, onlyHolding) : inArray(holding.accountId, ids));
  const holdingIds = holdings.map(row => row.id);
  const entries = Map.groupBy(
    holdingIds.length === 0
      ? []
      : await db.select().from(holdingEntry).where(inArray(holdingEntry.holdingId, holdingIds)),
    row => row.holdingId
  );
  const isins = holdings.map(row => row.isin).filter(Boolean);
  const listed = Map.groupBy(
    isins.length === 0 ? [] : await db.select().from(fundPrice).where(inArray(fundPrice.isin, isins)),
    row => row.isin
  );

  const worthOf = async (account: (typeof accounts)[number], day: Day): Promise<Paise> => {
    const owned = assets.get(account.id);
    if (owned) {
      const last = (values.get(account.id) ?? []).findLast(row => row.date <= day);
      const known = owned.closedOn && owned.closedOn <= day ? { date: owned.closedOn, value: 0 } : last;
      if (!known) return 0;
      return (isLoan(owned.kind) ? -1 : 1) * known.value + moved(account.id, known.date, day, false);
    }
    const held = holdings.filter(row => row.accountId === account.id);
    if (held.length > 0) {
      let total = 0;
      let until: Day | null = null;
      for (const item of held) {
        const own = (entries.get(item.id) ?? []).filter(entry => entry.date <= day);
        if (own.length === 0) continue;
        const prices: Known[] = [...(listed.get(item.isin) ?? [])];
        const lastDay = own.reduce((latest, entry) => (entry.date > latest ? entry.date : latest), own[0]!.date);
        if (!until || lastDay > until) until = lastDay;
        if (item.kind === 'stock') {
          const past = replay(own);
          const traded = lastTraded(past.entries);
          if (traded) prices.unshift(traded);
          if (item.typedPrice && item.typedPriceDate)
            prices.push({ price: item.typedPrice, date: item.typedPriceDate });
          const best = newest(prices, day);
          if (best) total += valueOf(past.units, adjustPrice(best.price, best.date, past.entries));
          continue;
        }
        for (const entry of own) if (entry.price) prices.push({ price: entry.price, date: entry.date });
        if (item.statementPrice) {
          prices.push({ price: item.statementPrice, date: item.statementPriceDate ?? item.statementTo });
        }
        const units = own.reduce((sum, entry) => sum + (entry.units ?? 0), 0);
        const best = newest(prices, day);
        if (best) total += valueOf(units, best.price);
        if (item.statementTo <= day && item.statementTo > until) until = item.statementTo;
      }
      if (onlyHolding) return total;
      // Before the first purchase that is known, it was an ordinary account.
      return until ? total + moved(account.id, until, day, false) : moved(account.id, null, day, true);
    }
    const own = moved(account.id, null, day, true);
    if (account.currency === RUPEE || own === 0) return own;
    return convert(own, account.currency, await rateOn(db, account.id, day));
  };

  const known = [...moves, ...[...values.values()].flat(), ...[...entries.values()].flat()]
    .filter(row => !onlyHolding || 'holdingId' in row)
    .reduce<Day | null>((earliest, row) => (!earliest || row.date < earliest ? row.date : earliest), null);
  const days = on
    ? on
    : range
      ? daysOf(range, today, known)
      : Array.from({ length: months }, (_, index) => endOfMonth(addMonths(first, index - months)));
  const points: NetWorthPoint[] = [];
  for (const date of days) {
    const point = { date, owned: 0, owed: 0 };
    for (const account of accounts) {
      const value = await worthOf(account, date);
      if (value > 0) point.owned += value;
      else point.owed -= value;
    }
    points.push(point);
  }
  if (on) return points;
  // Months before anything was written down would only show a flat line.
  const start = points.findIndex(point => point.owned !== 0 || point.owed !== 0);
  const now = onlyHolding
    ? { owned: await worthOf(accounts[0]!, today), owed: 0 }
    : kind || only
      ? sumOf(books)
      : await totalsOf(db, actor, space);
  if (start === -1 && now.owned + now.owed === 0) return [];
  return [...(start === -1 ? [] : points.slice(start)), { date: today, ...now }];
}

/** What everything was worth at the end of each of these days. Zero before anything was written down. */
export async function worthOn(
  db: Queryable,
  actor: Actor,
  space: SpaceFilter,
  on: Day[],
  today: Day
): Promise<NetWorthPoint[]> {
  const points = await netWorthHistory(db, actor, { space, today, on });
  return points.length > 0 ? points : on.map(date => ({ date, owned: 0, owed: 0 }));
}

const sumOf = (books: Account[]) => ({
  owned: books.reduce((sum, account) => sum + Math.max(0, account.balance), 0),
  owed: books.reduce((sum, account) => sum + Math.max(0, -account.balance), 0),
});

/** As the page for net worth adds it up, where money with friends counts too. */
async function totalsOf(db: Queryable, actor: Actor, space: SpaceFilter) {
  const { totalOwned, totalOwed } = await getNetWorth(db, actor, space);
  return { owned: totalOwned, owed: totalOwed };
}
