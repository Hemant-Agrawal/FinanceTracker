import type { DematItem, DematPreview, DematStatement } from '@richebutler/contract';
import { and, eq, inArray, isNull, lte, or } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { parseDemat, type DematHolding, type ParsedDemat } from '@/core/demat';
import { CoreError } from '@/core/errors';
import { requireFeature } from '@/core/features';
import { checkStocks, lockAccount } from '@/core/holding-imports';
import { StatementError } from '@/core/statement';
import { refuseFuture } from '@/core/day';
import { createHolding } from '@/core/stock-import';
import { replay } from '@/core/stocks';
import { cleanSymbol } from '@/core/trades';
import type { Database, Queryable, Transaction } from '@/db/client';
import { newId } from '@/db/ids';
import { holding, holdingEntry, holdingImport } from '@/db/schema';

export interface DematInput {
  accountId: string;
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

interface Step extends DematItem {
  existing: Holding | null;
  /** Empty for a stock that is here but not in the statement. */
  printed: DematHolding | null;
}

async function plan(tx: Transaction, input: DematInput, statement: ParsedDemat): Promise<Step[]> {
  const chosen = statement.demats.find(item => item.ending === input.ending);
  if (!chosen) throw new CoreError('invalid', 'That demat account is not in this statement.');
  const here = await tx.select().from(holding).where(eq(holding.accountId, input.accountId));
  const ids = here.map(item => item.id);
  const entries =
    ids.length === 0
      ? []
      : await tx
          .select()
          .from(holdingEntry)
          .where(and(inArray(holdingEntry.holdingId, ids), lte(holdingEntry.date, statement.date)));
  // Shares of another demat account would look as if they had been sold.
  const other = entries.find(entry => entry.key.startsWith(KEY) && !entry.key.startsWith(keyOf(input.ending, '')));
  if (other) {
    const [, ending] = other.key.split(':');
    throw new CoreError(
      'conflict',
      `This account already holds the demat account ending ${ending}. Use another investment account for this one.`
    );
  }
  const matched = new Set<string>();
  const compare = (existing: Holding, printed: DematHolding | null): Step => {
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
  const steps = chosen.holdings.map((printed): Step => {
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
  const unread = new Set(statement.unread.map(item => item.isin));
  const gone = here
    .filter(item => !matched.has(item.id) && !unread.has(item.isin))
    .map(item => compare(item, null))
    .filter(step => step.before > 0);
  return [...steps, ...gone];
}

/** Shows what a statement would add or change. Nothing is saved. */
export async function previewDemat(db: Database, actor: Actor, input: DematInput): Promise<DematPreview> {
  return db.transaction(async tx => {
    await lockAccount(tx, actor, input.accountId, 'stock');
    const statement = read(input.rows);
    const steps = await plan(tx, input, statement);
    return {
      date: statement.date,
      items: steps.map(({ isin, name, units, before, value, status }) => ({
        isin,
        name,
        units,
        before,
        value,
        status,
      })),
    };
  });
}

/** Adds what is new, follows what changed, and updates the prices of everything in the statement. */
export async function importDemat(
  db: Database,
  actor: Actor,
  input: DematInput
): Promise<{ id: string; count: number }> {
  return db.transaction(async tx => {
    const account = await lockAccount(tx, actor, input.accountId, 'stock');
    const statement = read(input.rows);
    const { date } = statement;
    const steps = await plan(tx, input, statement);
    const importId = newId();
    await tx.insert(holdingImport).values({
      id: importId,
      kind: 'stock',
      spaceId: account.spaceId,
      accountId: account.id,
      periodTo: date,
      before: [],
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
          key: keyOf(input.ending, date),
          position: 0,
          date,
          type: 'opening',
          text: status === 'new' ? 'In your demat statement' : 'Changed since the statement before',
          units: units - before,
        });
        count++;
        touched.push(holdingId);
      }
      if (printed) {
        await tx
          .update(holding)
          .set({ typedPrice: printed.price, typedPriceDate: date, isin: printed.isin })
          .where(and(eq(holding.id, holdingId), or(isNull(holding.typedPriceDate), lte(holding.typedPriceDate, date))));
      }
    }
    // An older statement can come after later sales.
    await checkStocks(tx, touched, 'Later sales here need more shares than this statement has. Import a newer one.');
    await audit(tx, actor, {
      action: 'demat.import',
      spaceId: account.spaceId,
      subjectId: importId,
      detail: { stocks: String(steps.length), changed: String(count) },
    });
    return { id: importId, count };
  });
}
