import { createHash, randomUUID } from 'node:crypto';
import type {
  Day,
  HandEntry,
  InvestmentPlace,
  Price,
  StockExtra,
  TradeMapping,
  TradePreview,
} from '@richebutler/contract';
import { and, eq, inArray, like } from 'drizzle-orm';
import { audit, type Actor } from '@/core/actor';
import { factsOf, type HoldingBefore } from '@/core/cas-import';
import { CoreError } from '@/core/errors';
import { checkStocks, lockAccount, withoutSaving } from '@/core/holding-imports';
import { requireRole } from '@/core/spaces';
import { parseCsv, StatementError } from '@/core/statement';
import { replay } from '@/core/stocks';
import { cleanSymbol, guessTradeMapping, MAX_AMOUNT, readTrades, type Trade, type TradedStock } from '@/core/trades';
import { valueOf } from '@/core/units';
import type { Database, Transaction } from '@/db/client';
import { newId } from '@/db/ids';
import { holding, holdingEntry, holdingImport } from '@/db/schema';
import { refuseFuture } from '@/core/day';
import { pictureOf } from '@/core/picture';

export interface TradesInput extends InvestmentPlace {
  /** The file's text. Used in memory and never stored. */
  text: string;
  mapping?: TradeMapping;
  /** Splits, bonuses and earlier trades that the file does not have. */
  extras: StockExtra[];
}

type Holding = typeof holding.$inferSelect;
type EntryRow = typeof holdingEntry.$inferSelect;
type NewEntry = Omit<EntryRow, 'id' | 'holdingId' | 'importId'>;

const HAND = 'hand:';

function readFile({ text, mapping: chosen }: TradesInput) {
  try {
    const lines = parseCsv(text);
    const mapping = chosen ?? guessTradeMapping(lines);
    const header = lines[mapping.headerLine];
    if (!header) throw new StatementError('The line with column names is not in this file.');
    return { mapping, columns: header, ...readTrades(lines, mapping) };
  } catch (error) {
    if (error instanceof StatementError) throw new CoreError('invalid', error.message);
    throw error;
  }
}

const looksOf = (entry: Pick<EntryRow, 'date' | 'type' | 'units' | 'price'>) =>
  [entry.date, entry.type, entry.units, entry.price].join('|');

/**
 * Leaves out trades that are already there. The exchange's number decides when both have one. Otherwise each trade that
 * looks the same is matched once, so two equal purchases on one day still count as two.
 */
function newTrades(trades: Trade[], saved: EntryRow[]): NewEntry[] {
  const keys = new Set(saved.map(entry => entry.key));
  const unmatched = saved.filter(entry => !entry.ratioFrom);
  const added: NewEntry[] = [];
  for (const [position, { tradeId, ...trade }] of trades.entries()) {
    const units = trade.type === 'sell' ? -trade.units : trade.units;
    const looks = looksOf({ ...trade, units });
    const key = tradeId
      ? `id:${createHash('sha256').update(`${tradeId}|${looks}`).digest('base64url')}`
      : `row:${randomUUID()}`;
    if (keys.has(key)) continue;
    const twin = unmatched.findIndex(entry => looksOf(entry) === looks && !(tradeId && entry.key.startsWith('id:')));
    if (twin !== -1) {
      unmatched.splice(twin, 1);
      continue;
    }
    keys.add(key);
    const text = trade.type === 'buy' ? 'Bought' : 'Sold';
    added.push({ ...trade, units, key, position, text, ratioFrom: null, ratioTo: null });
  }
  return added;
}

function handRow(entry: HandEntry): NewEntry {
  const base = { date: entry.date, position: 0, key: `${HAND}${randomUUID()}`, price: null, units: null, amount: null };
  const none = { ratioFrom: null, ratioTo: null };
  refuseFuture(entry.date);
  if ('from' in entry) {
    const { type, from, to } = entry;
    if (type === 'split' && from === to) throw new CoreError('invalid', 'A split needs two different numbers.');
    const text = type === 'split' ? `${from} became ${to}` : `${to} new for every ${from} held`;
    return { ...base, type, text, ratioFrom: from, ratioTo: to };
  }
  if ('amount' in entry) return { ...base, ...none, type: 'payout', text: 'Dividend', amount: entry.amount };
  const { type, units, price } = entry;
  const amount = valueOf(units, price);
  if (amount <= 0 || amount > MAX_AMOUNT) throw new CoreError('invalid', 'Check the number and the price.');
  const text = type === 'buy' ? 'Bought, added by hand' : 'Sold, added by hand';
  return { ...base, ...none, type, text, units: type === 'sell' ? -units : units, price, amount };
}

interface Step {
  stock: TradedStock;
  existing: Holding | null;
  added: NewEntry[];
  isNew: number;
  /** Held now. Empty when the stock is not here yet. */
  before: number | null;
  units: number;
  problem: string | null;
  /** Whether the file knows this stock better than what is saved. */
  isNewer: boolean;
  /** Plain counts from a demat statement that the trades now explain. */
  explained: EntryRow[];
}

async function plan(tx: Transaction, accountId: string, stocks: TradedStock[], extras: StockExtra[]): Promise<Step[]> {
  const holdings = await tx.select().from(holding).where(eq(holding.accountId, accountId));
  const entries =
    holdings.length === 0
      ? []
      : await tx
          .select()
          .from(holdingEntry)
          .where(
            inArray(
              holdingEntry.holdingId,
              holdings.map(item => item.id)
            )
          );
  return stocks.map(stock => {
    const existing = holdings.find(item => isSame(item, stock)) ?? null;
    const saved = existing ? entries.filter(entry => entry.holdingId === existing.id) : [];
    const trades = newTrades(stock.trades, saved);
    const added = [...trades, ...extras.filter(item => item.key === stock.key).map(item => handRow(item.entry))];
    const { explained, problem: gap } = explainCounts(saved, added);
    const kept = saved.filter(entry => !explained.includes(entry));
    const { units, problem: sold } = replay([...kept, ...added]);
    const problem = gap ?? sold;
    const newest = (rows: { date: Day }[]) => rows.reduce((last, { date }) => (date > last ? date : last), '');
    const isNewer = newest(stock.trades) >= newest(saved);
    const before = existing && replay(saved).units;
    return { stock, existing, added, isNew: trades.length, before, units, problem, isNewer, explained };
  });
}

/**
 * A demat statement only counts shares. Trades from before that day are part of the count, so they must lead to the same
 * number, and then take its place.
 */
function explainCounts(saved: EntryRow[], added: NewEntry[]): { explained: EntryRow[]; problem: string | null } {
  const counts = saved.filter(entry => entry.type === 'opening');
  const day = counts.reduce((last, { date }) => (date > last ? date : last), '');
  if (!added.some(entry => entry.date <= day)) return { explained: [], problem: null };
  const until = (rows: NewEntry[]) => replay(rows.filter(entry => entry.date <= day)).units;
  const counted = until(saved);
  const traded = until([...saved.filter(entry => entry.type !== 'opening'), ...added]);
  if (counted === traded) return { explained: counts, problem: null };
  const number = (units: number) => String(units / 10_000);
  return {
    explained: [],
    problem: `Your demat statement has ${number(counted)} on ${day}, but these trades lead to ${number(traded)}. An earlier purchase, a split or a bonus may be missing.`,
  };
}

const isSame = (item: Holding, stock: { symbol: string; isin: string | null }) =>
  item.symbol === stock.symbol || (stock.isin !== null && item.isin === stock.isin);

/** Shows what a file would add. Nothing is saved. */
export async function previewTrades(db: Database, actor: Actor, input: TradesInput): Promise<TradePreview> {
  return withoutSaving(db, async tx => {
    const account = await lockAccount(tx, actor, input, 'stock');
    const { mapping, columns, stocks, leftOut } = readFile(input);
    const steps = await plan(tx, account.id, stocks, input.extras);
    return {
      mapping,
      columns,
      leftOut,
      stocks: steps.map(({ stock, existing, isNew, before, units, problem }) => ({
        key: stock.key,
        symbol: stock.symbol,
        isin: stock.isin,
        trades: stock.trades.length,
        newTrades: isNew,
        isNew: !existing,
        before,
        units,
        problem,
      })),
    };
  });
}

export async function importTrades(
  db: Database,
  actor: Actor,
  input: TradesInput & { mapping: TradeMapping; keys: string[] }
): Promise<{ id: string; stocks: number; trades: number }> {
  return db.transaction(async tx => {
    const account = await lockAccount(tx, actor, input, 'stock');
    const { stocks } = readFile(input);
    const wanted = new Set(input.keys);
    const chosen = stocks.filter(item => wanted.has(item.key));
    if (chosen.length === 0) throw new CoreError('invalid', 'Choose at least one stock.');
    if (chosen.length < wanted.size) throw new CoreError('invalid', 'One of the stocks is not in this file.');
    const steps = await plan(tx, account.id, chosen, input.extras);
    const stuck = steps.find(step => step.problem);
    if (stuck) throw new CoreError('conflict', `${stuck.stock.symbol}: ${stuck.problem}`);

    const importId = newId();
    const days = chosen.flatMap(item => item.trades.map(trade => trade.date));
    await tx.insert(holdingImport).values({
      id: importId,
      kind: 'stock',
      spaceId: account.spaceId,
      accountId: account.id,
      periodTo: days.reduce((last, day) => (day > last ? day : last)),
      before: [],
      createdBy: actor.userId,
    });
    const before: HoldingBefore[] = [];
    for (const { stock, existing, added, isNewer, explained } of steps) {
      const holdingId = existing?.id ?? (await createHolding(tx, account, stock, added[0]!.date));
      if (existing && isNewer && stock.isin && existing.isin !== stock.isin) {
        await tx.update(holding).set({ isin: stock.isin }).where(eq(holding.id, existing.id));
      }
      if (existing && explained.length > 0) {
        await tx.delete(holdingEntry).where(
          inArray(
            holdingEntry.id,
            explained.map(entry => entry.id)
          )
        );
        before.push({ holdingId, statement: factsOf(existing), removedOpening: null, removedOpenings: explained });
      }
      for (let i = 0; i < added.length; i += 500) {
        await tx.insert(holdingEntry).values(added.slice(i, i + 500).map(entry => ({ ...entry, holdingId, importId })));
      }
    }
    if (before.length > 0) await tx.update(holdingImport).set({ before }).where(eq(holdingImport.id, importId));
    const count = steps.reduce((total, step) => total + step.isNew, 0);
    await audit(tx, actor, {
      action: 'trades.import',
      spaceId: account.spaceId,
      subjectId: importId,
      detail: { stocks: String(chosen.length), trades: String(count) },
    });
    return { id: importId, stocks: chosen.length, trades: count };
  });
}

export async function createHolding(
  tx: Transaction,
  account: { id: string; spaceId: string },
  stock: { symbol: string; isin: string | null; name?: string },
  day: Day
): Promise<string> {
  const id = newId();
  await tx.insert(holding).values({
    id,
    kind: 'stock',
    spaceId: account.spaceId,
    accountId: account.id,
    symbol: stock.symbol,
    name: stock.name ?? stock.symbol,
    isin: stock.isin ?? '',
    // Shares have no folio. The symbol keeps each one apart when the ISIN is not known.
    folioHash: `stock:${stock.symbol}`,
    folioEnd: '',
    statementTo: day,
  });
  return id;
}

/** Finds a stock someone may change, without telling others that it exists. */
async function editableStock(tx: Transaction, actor: Actor, holdingId: string): Promise<Holding> {
  const missing = () => new CoreError('missing', 'Holding not found.');
  const [found] = await tx.select().from(holding).where(eq(holding.id, holdingId));
  if (!found) throw missing();
  await requireRole(tx, actor, found.spaceId, 'viewer').catch(() => {
    throw missing();
  });
  if (found.kind !== 'stock') throw new CoreError('invalid', 'Mutual funds are only changed by importing a CAS.');
  await lockAccount(tx, actor, { accountId: found.accountId }, 'stock');
  return found;
}

/** Adds one trade, dividend, split or bonus, to a stock that is there or to a new one. */
export async function addHandEntry(
  db: Database,
  actor: Actor,
  target: { holdingId: string } | (InvestmentPlace & { symbol: string }),
  entry: HandEntry
): Promise<{ holdingId: string }> {
  return db.transaction(async tx => {
    let holdingId: string;
    let spaceId: string;
    if ('holdingId' in target) {
      ({ id: holdingId, spaceId } = await editableStock(tx, actor, target.holdingId));
    } else {
      const account = await lockAccount(tx, actor, target, 'stock');
      const stock = { symbol: cleanSymbol(target.symbol), isin: null };
      if (!stock.symbol) throw new CoreError('invalid', 'Enter the symbol of the stock.');
      const [existing] = await tx
        .select()
        .from(holding)
        .where(and(eq(holding.accountId, account.id), eq(holding.symbol, stock.symbol)));
      if (!existing && entry.type !== 'buy') {
        throw new CoreError('invalid', `There is no ${stock.symbol} in this account yet. Add a purchase first.`);
      }
      holdingId = existing?.id ?? (await createHolding(tx, account, stock, entry.date));
      spaceId = account.spaceId;
    }
    await tx.insert(holdingEntry).values({ ...handRow(entry), holdingId });
    await checkStocks(tx, [holdingId], 'That is more than there was on this day. Check the date and the number.');
    await audit(tx, actor, { action: 'holding.add', spaceId, subjectId: holdingId, detail: { type: entry.type } });
    return { holdingId };
  });
}

/** Removes something added by hand. Imported trades go away by undoing their import. */
export async function removeHandEntry(db: Database, actor: Actor, holdingId: string, entryId: string): Promise<void> {
  await db.transaction(async tx => {
    const stock = await editableStock(tx, actor, holdingId);
    const removed = await tx
      .delete(holdingEntry)
      .where(
        and(eq(holdingEntry.id, entryId), eq(holdingEntry.holdingId, holdingId), like(holdingEntry.key, `${HAND}%`))
      )
      .returning({ id: holdingEntry.id });
    if (removed.length === 0) throw new CoreError('missing', 'This entry was not added by hand, or is already gone.');
    await checkStocks(tx, [holdingId], 'A later sale needs these shares. Remove that sale first.');
    const [left] = await tx
      .select({ id: holdingEntry.id })
      .from(holdingEntry)
      .where(eq(holdingEntry.holdingId, holdingId))
      .limit(1);
    if (!left) await tx.delete(holding).where(eq(holding.id, holdingId));
    await audit(tx, actor, { action: 'holding.remove', spaceId: stock.spaceId, subjectId: holdingId });
  });
}

/** Saves prices someone typed in. They count until a newer trade or price. */
export async function setPrices(
  db: Database,
  actor: Actor,
  date: Day,
  prices: { holdingId: string; price: Price }[]
): Promise<void> {
  refuseFuture(date);
  await db.transaction(async tx => {
    // Always in the same order, so two people saving at once cannot block each other.
    for (const { holdingId, price } of [...prices].sort((a, b) => a.holdingId.localeCompare(b.holdingId))) {
      const stock = await editableStock(tx, actor, holdingId);
      const before = await pictureOf(tx, 'holding', stock.spaceId, stock.id);
      await tx.update(holding).set({ typedPrice: price, typedPriceDate: date }).where(eq(holding.id, stock.id));
      await audit(tx, actor, { action: 'holding.price', spaceId: stock.spaceId, subjectId: stock.id, before });
    }
  });
}
