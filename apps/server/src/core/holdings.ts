import type {
  AccountHolds,
  Day,
  Holding,
  HoldingEntry,
  InvestmentCategory,
  Paise,
  Portfolio,
  Price,
  SpaceFilter,
  TaxEstimate,
} from '@richebutler/contract';
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import type { Actor } from '@/core/actor';
import { assetFlows, movedAfter, valuedAssets } from '@/core/asset-values';
import { CoreError } from '@/core/errors';
import { readFeatures } from '@/core/features';
import { fundHouse } from '@/core/fund-houses';
import { flowsOf, lotsOf, remainingCost, yearlyReturn, type Flow } from '@/core/returns';
import { estimateTax, type TaxInput } from '@/core/tax';
import { canEdit, listSpaces, requireRole, visibleSpaces } from '@/core/spaces';
import { adjustPrice, lastTraded, replay } from '@/core/stocks';
import { valueOf } from '@/core/units';
import type { Queryable } from '@/db/client';
import { brokerConnection, fundPrice, holding, holdingEntry, ledgerAccount, space } from '@/db/schema';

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
 * What investment accounts are worth and what they hold. Money moved in after the last statement is added, because its
 * units are not known yet. Otherwise a SIP would look like a loss until the next statement.
 */
export async function investmentValues(
  db: Queryable,
  accountIds: string[]
): Promise<Map<string, { value: Paise; holds: AccountHolds }>> {
  const values = new Map<string, { value: Paise; holds: AccountHolds }>();
  const until = new Map<string, Day>();
  for (const { accountId, kind, value, statementTo } of await valued(db, accountIds)) {
    values.set(accountId, { value: (values.get(accountId)?.value ?? 0) + value, holds: kind });
    const known = until.get(accountId);
    if (!known || statementTo > known) until.set(accountId, statementTo);
  }
  for (const [accountId, day] of until) values.get(accountId)!.value += await movedAfter(db, accountId, day);
  for (const { accountId, kind, value } of await valuedAssets(db, accountIds))
    values.set(accountId, { value, holds: kind });
  return values;
}

const byDate = (a: { date: Day; position: number }, b: { date: Day; position: number }) =>
  a.date.localeCompare(b.date) || a.position - b.position;

/** One of what is invested, with just what its category needs. */
interface Part {
  kind: InvestmentCategory['kind'];
  isHeld: boolean;
  value: Paise;
  invested: Paise | null;
  /** With the value as the last one. Empty when the days of payment are not known. */
  flows: Flow[] | null;
}

function categoriesOf(parts: Part[]): InvestmentCategory[] {
  return [...Map.groupBy(parts, part => part.kind)]
    .map(([kind, all]): InvestmentCategory => {
      const held = all.filter(part => part.isHeld);
      const value = held.reduce((sum, part) => sum + part.value, 0);
      const invested = held.every(part => part.invested !== null)
        ? held.reduce((sum, part) => sum + part.invested!, 0)
        : null;
      // What was sold still counts here, because its gain was real.
      const flows = all.every(part => part.flows) ? all.flatMap(part => part.flows!) : null;
      const last = flows?.reduce((day, flow) => (flow.date > day ? flow.date : day), '');
      return {
        kind,
        count: held.length,
        value,
        invested,
        gain: invested === null ? null : value - invested,
        yearlyReturn: flows && last ? yearlyReturn(flows, 0, last) : null,
      };
    })
    .sort((a, b) => b.value - a.value || a.kind.localeCompare(b.kind));
}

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
  // A connection belongs to one person, so others in the space do not learn about it here.
  const connections = await db
    .select({ accountId: brokerConnection.accountId, broker: brokerConnection.broker })
    .from(brokerConnection)
    .where(eq(brokerConnection.ownerId, actor.userId));
  const brokerOf = new Map(connections.map(item => [item.accountId, item.broker]));
  const allFlows: (Flow[] | null)[] = [];
  const parts: Part[] = [];
  const rows = holdings.map((item): Holding => {
    const history = item.entries ?? historyOf.get(item.id) ?? [];
    const flows = flowsOf(history);
    allFlows.push(flows);
    // What a broker says about the cost only fits the number of shares it had listed.
    const isCostKnown = item.kind === 'fund' || item.statementUnits === item.units;
    const invested = remainingCost(history) ?? (isCostKnown ? item.statementCost : null);
    const account = accountOf.get(item.accountId)!;
    const isHeld = item.units > 0;
    const worth = isHeld ? [{ date: item.priceDate, amount: item.value }] : [];
    parts.push({ kind: item.kind, isHeld, value: item.value, invested, flows: flows && [...flows, ...worth] });
    return {
      id: item.id,
      spaceId: item.spaceId,
      spaceName: account.spaceName,
      accountId: item.accountId,
      account: account.name,
      holder: account.holder,
      kind: item.kind,
      name: item.name,
      provider: item.kind === 'fund' ? fundHouse(item.name) : null,
      broker: brokerOf.get(item.accountId) ?? null,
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
  // What is typed in by hand counts in the totals. It has no list of payments, so the yearly return leaves it out.
  const assets = await valuedAssets(db, [...accountOf.keys()]);
  const paidInto = await assetFlows(db, [...accountOf.keys()]);
  for (const { accountId, kind, value, invested, closedOn } of assets) {
    // Nobody typed what a closed one paid out, so it stays out of the yearly return.
    const flows = closedOn ? [] : (paidInto.get(accountId) ?? null);
    parts.push({ kind, isHeld: !closedOn, value, invested, flows });
  }
  const all = [...rows, ...assets];
  const value = all.reduce((sum, item) => sum + item.value, 0);
  const isKnown = all.every(item => item.invested !== null);
  const invested = isKnown ? all.reduce((sum, item) => sum + item.invested!, 0) : null;
  const traded = rows.reduce((sum, item) => sum + item.value, 0);
  const isComplete = allFlows.every(item => item !== null);
  const flows = isComplete ? allFlows.flatMap(item => item ?? []) : null;
  // The value belongs to the day of its prices, which can be some days ago.
  const pricedOn = rows.reduce((day, item) => (item.value > 0 && item.priceDate > day ? item.priceDate : day), '');
  return {
    // Largest first. Sold ones stay at the end, because their history still counts.
    holdings: rows.sort((a, b) => b.value - a.value || a.name.localeCompare(b.name)),
    categories: categoriesOf(parts),
    value,
    invested,
    gain: invested === null ? null : value - invested,
    yearlyReturn: flows && yearlyReturn(flows, traded, pricedOn),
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

/** Tax on selling one fund or stock today. Needs its whole history, because each purchase has its own day and price. */
export async function holdingTax(
  db: Queryable,
  actor: Actor,
  holdingId: string,
  today: Day,
  query: TaxInput
): Promise<TaxEstimate> {
  const history = (await listHoldingEntries(db, actor, holdingId)).toReversed();
  const [found] = await db.select({ spaceId: holding.spaceId }).from(holding).where(eq(holding.id, holdingId));
  const item = (await getPortfolio(db, actor, found!.spaceId)).holdings.find(row => row.id === holdingId);
  const lots = lotsOf(history);
  if (!item || !lots || lots.length === 0) {
    throw new CoreError('invalid', 'The whole history of this one is needed to work out the tax.');
  }
  return estimateTax(lots, item.price, today, query);
}
