import type { Day, Holding, HoldingEntry, Paise, Portfolio, Price, SpaceFilter } from '@financetracker/contract';
import { and, asc, desc, eq, gt, inArray, isNull, ne, sql } from 'drizzle-orm';
import type { Actor } from '@/core/actor';
import { CoreError } from '@/core/errors';
import { readFeatures } from '@/core/features';
import { flowsOf, remainingCost, yearlyReturn, type Flow } from '@/core/returns';
import { canEdit, listSpaces, requireRole, visibleSpaces } from '@/core/spaces';
import { adjustPrice, lastTraded, replay } from '@/core/stocks';
import { valueOf } from '@/core/units';
import type { Queryable } from '@/db/client';
import { fundPrice, holding, holdingEntry, ledgerAccount, ledgerTransaction, posting, space } from '@/db/schema';

/** Every holding of these accounts with its units and latest price. No permission check: callers pass accounts they checked. */
async function valued(db: Queryable, accountIds: string[]) {
  if (accountIds.length === 0) return [];
  const rows = await db
    .select()
    .from(holding)
    .where(inArray(holding.accountId, accountIds))
    .orderBy(asc(holding.name), asc(holding.id));
  if (rows.length === 0) return [];
  const prices = await db
    .selectDistinctOn([fundPrice.isin])
    .from(fundPrice)
    .where(
      inArray(
        fundPrice.isin,
        rows.map(row => row.isin)
      )
    )
    .orderBy(fundPrice.isin, desc(fundPrice.date));
  const totals = await db
    .select({ id: holdingEntry.holdingId, units: sql<string>`coalesce(sum(${holdingEntry.units}), 0)` })
    .from(holdingEntry)
    .where(
      inArray(
        holdingEntry.holdingId,
        rows.map(row => row.id)
      )
    )
    .groupBy(holdingEntry.holdingId);
  const stockIds = rows.filter(row => row.kind === 'stock').map(row => row.id);
  const stockEntries =
    stockIds.length === 0 ? [] : await db.select().from(holdingEntry).where(inArray(holdingEntry.holdingId, stockIds));
  const priceOf = new Map(prices.map(item => [item.isin, item]));
  const unitsOf = new Map(totals.map(item => [item.id, Number(item.units)]));
  return rows.map(row => {
    const listed = priceOf.get(row.isin);
    if (row.kind === 'stock') {
      const { entries, units } = replay(stockEntries.filter(entry => entry.holdingId === row.id));
      const traded = lastTraded(entries) ?? { price: 0, date: row.statementTo };
      const typed = row.typedPrice && row.typedPriceDate ? { price: row.typedPrice, date: row.typedPriceDate } : null;
      // On the same day, a typed price is newer than a trade. Exchange traded funds are in AMFI's list too.
      const latest = [typed, listed].reduce<{ price: Price; date: Day }>(
        (best, item) => (item && (item.date > best.date || (item === typed && item.date === best.date)) ? item : best),
        traded
      );
      const price = adjustPrice(latest.price, latest.date, entries);
      const statementTo = entries.findLast(entry => entry.type !== 'payout')?.date ?? row.statementTo;
      return { ...row, units, price, priceDate: latest.date, value: valueOf(units, price), statementTo, entries };
    }
    const units = unitsOf.get(row.id) ?? 0;
    const printed = { price: row.statementPrice ?? 0, date: row.statementPriceDate ?? row.statementTo };
    const latest = listed && listed.date > printed.date ? listed : printed;
    return {
      ...row,
      units,
      price: latest.price,
      priceDate: latest.date,
      value: valueOf(units, latest.price),
      entries: null,
    };
  });
}

/**
 * What investment accounts with holdings are worth. Money moved in after the last statement is added, because its units
 * are not known yet. Otherwise a SIP would look like a loss until the next statement.
 */
export async function investmentValues(db: Queryable, accountIds: string[]): Promise<Map<string, Paise>> {
  const holdings = await valued(db, accountIds);
  const values = new Map<string, Paise>();
  const until = new Map<string, Day>();
  for (const item of holdings) {
    values.set(item.accountId, (values.get(item.accountId) ?? 0) + item.value);
    const known = until.get(item.accountId);
    if (!known || item.statementTo > known) until.set(item.accountId, item.statementTo);
  }
  for (const [accountId, day] of until) {
    const [added] = await db
      .select({ total: sql<string>`coalesce(sum(${posting.amount}), 0)` })
      .from(posting)
      .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, posting.transactionId))
      .where(
        and(
          eq(posting.accountId, accountId),
          isNull(ledgerTransaction.voidedAt),
          ne(ledgerTransaction.type, 'opening'),
          gt(ledgerTransaction.date, day)
        )
      );
    values.set(accountId, values.get(accountId)! + Number(added!.total));
  }
  return values;
}

const byDate = (a: { date: Day; position: number }, b: { date: Day; position: number }) =>
  a.date.localeCompare(b.date) || a.position - b.position;

export async function getPortfolio(db: Queryable, actor: Actor, filter: SpaceFilter): Promise<Portfolio> {
  const spaceIds = await visibleSpaces(db, actor, filter);
  const accounts = await db
    .select({ id: ledgerAccount.id, name: ledgerAccount.name, holder: ledgerAccount.holder, spaceName: space.name })
    .from(ledgerAccount)
    .innerJoin(space, eq(space.id, ledgerAccount.spaceId))
    .where(and(inArray(ledgerAccount.spaceId, spaceIds), eq(ledgerAccount.kind, 'investment')));
  const accountOf = new Map(accounts.map(item => [item.id, item]));
  const holdings = await valued(db, [...accountOf.keys()]);
  const entries =
    holdings.length === 0
      ? []
      : await db
          .select()
          .from(holdingEntry)
          .where(
            inArray(
              holdingEntry.holdingId,
              holdings.map(item => item.id)
            )
          );
  const historyOf = new Map<string, typeof entries>();
  for (const entry of entries.sort(byDate)) {
    const history = historyOf.get(entry.holdingId);
    if (history) history.push(entry);
    else historyOf.set(entry.holdingId, [entry]);
  }

  const roles = new Map((await listSpaces(db, actor)).map(item => [item.id, item.role]));
  const allFlows: (Flow[] | null)[] = [];
  const rows = holdings.map((item): Holding => {
    const history = item.entries ?? historyOf.get(item.id) ?? [];
    const flows = flowsOf(history);
    allFlows.push(flows);
    const invested = remainingCost(history) ?? item.statementCost;
    const account = accountOf.get(item.accountId)!;
    return {
      id: item.id,
      spaceId: item.spaceId,
      spaceName: account.spaceName,
      accountId: item.accountId,
      account: account.name,
      holder: account.holder,
      kind: item.kind,
      name: item.name,
      canEdit: canEdit(roles.get(item.spaceId)!),
      isin: item.isin,
      folio: item.folioEnd,
      units: item.units,
      price: item.price,
      priceDate: item.priceDate,
      value: item.value,
      invested,
      gain: invested === null ? null : item.value - invested,
      yearlyReturn: flows && yearlyReturn(flows, item.value, item.priceDate),
      statementTo: item.statementTo,
    };
  });
  const value = rows.reduce((sum, item) => sum + item.value, 0);
  const isKnown = rows.every(item => item.invested !== null);
  const invested = isKnown ? rows.reduce((sum, item) => sum + item.invested!, 0) : null;
  const isComplete = allFlows.every(item => item !== null);
  const flows = isComplete ? allFlows.flatMap(item => item ?? []) : null;
  // The value belongs to the day of its prices, which can be some days ago.
  const pricedOn = rows.reduce((day, item) => (item.value > 0 && item.priceDate > day ? item.priceDate : day), '');
  return {
    // Largest first. Sold ones stay at the end, because their history still counts.
    holdings: rows.sort((a, b) => b.value - a.value || a.name.localeCompare(b.name)),
    value,
    invested,
    gain: invested === null ? null : value - invested,
    yearlyReturn: flows && yearlyReturn(flows, value, pricedOn),
    dailyPrices: (await readFeatures(db)).fund_prices,
  };
}

export async function listHoldingEntries(db: Queryable, actor: Actor, holdingId: string): Promise<HoldingEntry[]> {
  const missing = () => new CoreError('missing', 'Holding not found.');
  const [found] = await db
    .select({ spaceId: holding.spaceId, kind: holding.kind })
    .from(holding)
    .where(eq(holding.id, holdingId));
  if (!found) throw missing();
  await requireRole(db, actor, found.spaceId, 'viewer').catch(() => {
    throw missing();
  });
  const rows = await db.select().from(holdingEntry).where(eq(holdingEntry.holdingId, holdingId));
  const ordered = found.kind === 'stock' ? replay(rows).entries : rows.sort(byDate);
  return ordered.reverse().map(({ id, date, type, text, amount, units, price, key }) => ({
    id,
    date,
    type,
    text,
    amount,
    units,
    price,
    byHand: key.startsWith('hand:'),
  }));
}
