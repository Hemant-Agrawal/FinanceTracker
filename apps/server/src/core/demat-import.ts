import type {
  DematItem,
  DematPreview,
  DematStatement,
  Day,
  InvestmentPlace,
  Paise,
  Price,
} from '@richebutler/contract';
import { and, eq, inArray, isNull, lte, or } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { factsOf } from '@/core/cas-import';
import { parseDemat, type DematHolding, type ParsedDemat } from '@/core/demat';
import { CoreError } from '@/core/errors';
import { requireFeature } from '@/core/features';
import { checkStocks, lockAccount, withoutSaving } from '@/core/holding-imports';
import { StatementError } from '@/core/statement';
import { refuseFuture } from '@/core/day';
import { createHolding } from '@/core/stock-import';
import { replay } from '@/core/stocks';
import { cleanSymbol } from '@/core/trades';
import type { Database, Queryable, Transaction } from '@/db/client';
import { newId } from '@/db/ids';
import { holding, holdingEntry, holdingImport } from '@/db/schema';

export interface DematInput extends InvestmentPlace {
  /** Lines of the PDF, read in the browser. Used in memory and never stored. */
  rows: string[];
  /** Which demat account of the statement. */
  ending: string;
}

function read(rows: string[]): ParsedDemat {
  try {
    const parsed = parseDemat(rows);
    refuseFuture(parsed.date);
    return parsed;
  } catch (error) {
    if (error instanceof StatementError) throw new CoreError('invalid', error.message);
    throw error;
  }
}

/** What a statement holds, before anyone chooses where it goes. Nothing is saved. */
export async function readDemat(db: Queryable, actor: Actor, rows: string[]): Promise<DematStatement> {
  refuseAi(actor);
  await requireFeature(db, 'investments');
  const { date, demats, folios, unread } = read(rows);
  const total = (items: { value: number }[]) => items.reduce((sum, item) => sum + item.value, 0);
  return {
    date,
    demats: demats.map(item => ({ ending: item.ending, count: item.holdings.length, value: total(item.holdings) })),
    folios: { count: folios.length, value: total(folios) },
    unread: unread.map(item => item.name),
  };
}

const KEY = 'demat:';
/** Remembers which demat account a count came from. */
const keyOf = (ending: string, date: string) => `${KEY}${ending}:${date}`;

type Holding = typeof holding.$inferSelect;

/** Something that lists how much of each security is held on one day, but not every trade behind it. */
export interface Count {
  date: Day;
  holdings: (Omit<DematHolding, 'price'> & { price: Price | null; cost?: Paise | null })[];
  /** Listed, but not readable, so nothing is known about them. */
  unread: { isin?: string; symbol?: string }[];
  /** The day of the prices, when it is another one. */
  pricedOn?: Day;
}
type Counted = Count['holdings'][number];

interface Step extends DematItem {
  existing: Holding | null;
  /** Empty for a stock that is here but not in the statement. */
  printed: Counted | null;
}

/** The part of a statement that is about one demat account. */
function partOf(statement: ParsedDemat, ending: string): Count {
  const chosen = statement.demats.find(item => item.ending === ending);
  if (!chosen) throw new CoreError('invalid', 'That demat account is not in this statement.');
  return { date: statement.date, holdings: chosen.holdings, unread: statement.unread };
}

/** The keys of all counts of this account until a day, which say where each came from. */
export async function countKeys(tx: Transaction, accountId: string, until: Day): Promise<string[]> {
  const rows = await tx
    .select({ key: holdingEntry.key })
    .from(holdingEntry)
    .innerJoin(holding, eq(holding.id, holdingEntry.holdingId))
    .where(and(eq(holding.accountId, accountId), eq(holdingEntry.type, 'opening'), lte(holdingEntry.date, until)));
  return rows.map(row => row.key);
}

/** Shares of another demat account would look as if they had been sold. */
async function refuseOtherDemat(tx: Transaction, accountId: string, ending: string, date: Day): Promise<void> {
  const keys = await countKeys(tx, accountId, date);
  const other = keys.find(key => key.startsWith(KEY) && !key.startsWith(keyOf(ending, '')));
  if (!other) return;
  const [, otherEnding] = other.split(':');
  throw new CoreError(
    'conflict',
    `This account already holds the demat account ending ${otherEnding}. Use another investment account for this one.`
  );
}

/** Compares a count with what is here. Shared by statements and brokers. */
export async function compareCount(tx: Transaction, accountId: string, count: Count): Promise<Step[]> {
  const here = await tx.select().from(holding).where(eq(holding.accountId, accountId));
  const ids = here.map(item => item.id);
  const entries =
    ids.length === 0
      ? []
      : await tx
          .select()
          .from(holdingEntry)
          .where(and(inArray(holdingEntry.holdingId, ids), lte(holdingEntry.date, count.date)));
  const matched = new Set<string>();
  const compare = (existing: Holding, printed: Counted | null): Step => {
    const history = entries.filter(entry => entry.holdingId === existing.id);
    const before = replay(history).units;
    const units = printed?.units ?? 0;
    // Where only counts are known, the next count simply follows. A list of trades has to explain itself.
    const isCounted = history.some(entry => entry.type === 'opening');
    return {
      isin: existing.isin,
      name: existing.name,
      units,
      before,
      value: printed?.value ?? 0,
      status: before === units ? 'same' : isCounted ? 'changed' : 'differs',
      existing,
      printed,
    };
  };
  const steps = count.holdings.map((printed): Step => {
    const symbol = printed.symbol && cleanSymbol(printed.symbol);
    const existing = here.find(
      item => item.isin === printed.isin || (item.isin === '' && symbol !== null && item.symbol === symbol)
    );
    if (existing) {
      matched.add(existing.id);
      return compare(existing, printed);
    }
    const { isin, name, units, value } = printed;
    return { isin, name, units, before: 0, value, status: 'new', existing: null, printed };
  });
  const isUnread = (item: Holding) =>
    count.unread.some(
      ({ isin, symbol }) => (isin && isin === item.isin) || (symbol && cleanSymbol(symbol) === item.symbol)
    );
  const gone = here
    .filter(item => !matched.has(item.id) && !isUnread(item))
    .map(item => compare(item, null))
    .filter(step => step.before > 0);
  return [...steps, ...gone];
}

export const itemsOf = (steps: Step[]): DematItem[] =>
  steps.map(({ isin, name, units, before, value, status }) => ({ isin, name, units, before, value, status }));

/** Shows what a statement would add or change. Nothing is saved. */
export async function previewDemat(db: Database, actor: Actor, input: DematInput): Promise<DematPreview> {
  return withoutSaving(db, async tx => {
    const account = await lockAccount(tx, actor, input, 'stock');
    const count = partOf(read(input.rows), input.ending);
    await refuseOtherDemat(tx, account.id, input.ending, count.date);
    return { date: count.date, items: itemsOf(await compareCount(tx, account.id, count)) };
  });
}

/** Adds what is new, follows what changed, and updates the prices of everything in the statement. */
export async function importDemat(
  db: Database,
  actor: Actor,
  input: DematInput
): Promise<{ id: string; count: number }> {
  return db.transaction(async tx => {
    const account = await lockAccount(tx, actor, input, 'stock');
    const count = partOf(read(input.rows), input.ending);
    await refuseOtherDemat(tx, account.id, input.ending, count.date);
    return saveCount(tx, actor, account, count, {
      action: 'demat.import',
      key: () => keyOf(input.ending, count.date),
      added: 'In your demat statement',
      changed: 'Changed since the statement before',
      late: 'Later sales here need more shares than this statement has. Import a newer one.',
    });
  });
}

interface CountWords {
  action: string;
  key: (importId: string) => string;
  added: string;
  changed: string;
  /** Said when sales after that day would not be covered any more. */
  late: string;
}

export async function saveCount(
  tx: Transaction,
  actor: Actor,
  account: { id: string; spaceId: string },
  source: Count,
  words: CountWords
): Promise<{ id: string; count: number }> {
  const { date, pricedOn = date } = source;
  const steps = await compareCount(tx, account.id, source);
  const importId = newId();
  await tx.insert(holdingImport).values({
    id: importId,
    kind: 'stock',
    spaceId: account.spaceId,
    accountId: account.id,
    periodTo: date,
    before: steps.flatMap(({ existing, printed }) =>
      existing && printed?.cost !== undefined
        ? { holdingId: existing.id, statement: factsOf(existing), removedOpening: null }
        : []
    ),
    createdBy: actor.userId,
  });
  let count = 0;
  const touched: string[] = [];
  for (const { existing, printed, status, units, before } of steps) {
    let holdingId = existing?.id;
    if (!holdingId) {
      const { isin, name, symbol } = printed!;
      // Without a symbol, the ISIN keeps two companies with the same start of their name apart.
      const stock = { symbol: symbol ? cleanSymbol(symbol) : isin, isin, name };
      holdingId = await createHolding(tx, account, stock, date);
    }
    if (status === 'new' || status === 'changed') {
      await tx.insert(holdingEntry).values({
        holdingId,
        importId,
        key: words.key(importId),
        position: 0,
        date,
        type: 'opening',
        text: status === 'new' ? words.added : words.changed,
        units: units - before,
      });
      count++;
      touched.push(holdingId);
    }
    if (printed?.price) {
      await tx
        .update(holding)
        .set({ typedPrice: printed.price, typedPriceDate: pricedOn, isin: printed.isin })
        .where(
          and(eq(holding.id, holdingId), or(isNull(holding.typedPriceDate), lte(holding.typedPriceDate, pricedOn)))
        );
    }
    if (printed?.cost !== undefined) {
      await tx
        .update(holding)
        .set({ statementCost: printed.cost, statementUnits: printed.units })
        .where(eq(holding.id, holdingId));
    }
  }
  // An older statement can come after later sales.
  await checkStocks(tx, touched, words.late);
  await audit(tx, actor, {
    action: words.action,
    spaceId: account.spaceId,
    subjectId: importId,
    detail: { stocks: String(steps.length), changed: String(count) },
  });
  return { id: importId, count };
}
