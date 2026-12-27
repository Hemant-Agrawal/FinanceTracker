import type { Day, NetWorthPoint, Paise, Price, SpaceFilter } from '@financetracker/contract';
import { and, asc, eq, inArray, isNull, lte, sql } from 'drizzle-orm';
import type { Actor } from '@/core/actor';
import { isLoan } from '@/core/asset-kinds';
import { convert, rateOn, RUPEE } from '@/core/currency';
import { listAccounts, ownAmount } from '@/core/ledger';
import { getNetWorth } from '@/core/net-worth';
import { addMonths, endOfMonth } from '@/core/schedule';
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

/**
 * What everything was worth at the end of each month, worked out from what is there today. So a transaction that is
 * added late also corrects the past. Investments are worth their units of that day at the last price known by then.
 */
export async function netWorthHistory(
  db: Queryable,
  actor: Actor,
  { space, months, today }: { space: SpaceFilter; months: number; today: Day }
): Promise<NetWorthPoint[]> {
  const ids = (await listAccounts(db, actor, space)).map(account => account.id);
  if (ids.length === 0) return [];
  const first = `${today.slice(0, 7)}-01`;
  const days = Array.from({ length: months }, (_, index) => endOfMonth(addMonths(first, index - months)));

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
  const holdings = await db.select().from(holding).where(inArray(holding.accountId, ids));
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
      // Before the first purchase that is known, it was an ordinary account.
      return until ? total + moved(account.id, until, day, false) : moved(account.id, null, day, true);
    }
    const own = moved(account.id, null, day, true);
    if (account.currency === RUPEE || own === 0) return own;
    return convert(own, account.currency, await rateOn(db, account.id, day));
  };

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
  // Months before anything was written down would only show a flat line.
  const start = points.findIndex(point => point.owned !== 0 || point.owed !== 0);
  const now = await getNetWorth(db, actor, space);
  return [...(start === -1 ? [] : points.slice(start)), { date: today, owned: now.totalOwned, owed: now.totalOwed }];
}
