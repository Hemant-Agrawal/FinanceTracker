import { createHash, createHmac } from 'node:crypto';
import type { CasPreview, CasScheme, Day, InvestmentPlace, Paise, Price, Units } from '@richebutler/contract';
import { and, eq } from 'drizzle-orm';
import { audit, type Actor } from '@/core/actor';
import { parseCas, type CasEntry, type ParsedCas, type ParsedScheme } from '@/core/cas';
import { foliosOf, isDematCas } from '@/core/demat';
import { CoreError } from '@/core/errors';
import { lockAccount, withoutSaving } from '@/core/holding-imports';
import { addDays } from '@/core/schedule';
import { StatementError } from '@/core/statement';
import { valueOf } from '@/core/units';
import type { Database, Transaction } from '@/db/client';
import { newId } from '@/db/ids';
import { holding, holdingEntry, holdingImport } from '@/db/schema';

const TOLERANCE = 10;

type EntryRow = typeof holdingEntry.$inferSelect;

/** What the newest statement printed about a holding. */
interface StatementFacts {
  statementTo: Day;
  statementCost: Paise | null;
  statementPrice: Price | null;
  statementPriceDate: Day | null;
  /** Missing in what was saved before brokers could be read. */
  statementUnits?: Units | null;
}

/** The state of a holding before an import changed it. */
export interface HoldingBefore {
  holdingId: string;
  /** Empty when the import created the holding. */
  statement: StatementFacts | null;
  /** Placeholder for unknown earlier units that a fuller statement made unnecessary. */
  removedOpening: EntryRow | null;
  /** The same for stocks, which can have several. */
  removedOpenings?: EntryRow[];
}

export interface CasInput extends InvestmentPlace {
  /** Lines of the PDF, read in the browser. Used in memory and never stored. */
  rows: string[];
}

function read(rows: string[]): ParsedCas {
  try {
    return isDematCas(rows) ? foliosOf(rows) : parseCas(rows);
  } catch (error) {
    if (error instanceof StatementError) throw new CoreError('invalid', error.message);
    throw error;
  }
}

function withKeys(entries: CasEntry[]): (CasEntry & { key: string; position: number })[] {
  const seen = new Map<string, number>();
  return entries.map((entry, position) => {
    // The balance after a line makes it unique. Charges have none, so equal ones on a day are counted.
    const text = [entry.date, entry.type, entry.amount, entry.units, entry.balance].join('|');
    const count = seen.get(text) ?? 0;
    seen.set(text, count + 1);
    return { ...entry, position, key: createHash('sha256').update(`${text}|${count}`).digest('base64url') };
  });
}

type Holding = typeof holding.$inferSelect;

/** Finds the holding a scheme belongs to. */
async function findHolding(
  tx: Transaction,
  account: { id: string; spaceId: string },
  scheme: ParsedScheme,
  folioHash: string,
  keys: string[]
): Promise<{ existing: Holding | null; problem: string | null }> {
  const same = await tx
    .select()
    .from(holding)
    .where(and(eq(holding.spaceId, account.spaceId), eq(holding.isin, scheme.isin!)));
  const exact = same.filter(item => item.folioHash === folioHash);
  const here = exact.find(item => item.accountId === account.id);
  if (here) return { existing: here, problem: null };
  if (exact.length > 0) {
    return { existing: null, problem: 'This fund is already in another account of this space. Import it there.' };
  }
  // The fingerprint changes when the server's secret does, for example after moving to a new server.
  // Shared lines, or units that carry on exactly, then show that it is the same folio.
  const end = folioEnd(scheme);
  for (const item of same.filter(row => row.accountId === account.id && row.folioEnd === end)) {
    const saved = await tx.select().from(holdingEntry).where(eq(holdingEntry.holdingId, item.id));
    const shared = saved.some(entry => keys.includes(entry.key));
    if (shared || (scheme.opening > 0 && sum(saved) === scheme.opening)) return { existing: item, problem: null };
  }
  return { existing: null, problem: null };
}

/** What people see of a folio number. The part after the slash is only a check digit. */
const folioEnd = (scheme: ParsedScheme) => scheme.folio.split('/')[0]!.slice(-4);

const sum = (rows: { units: number | null }[]) => rows.reduce((total, entry) => total + (entry.units ?? 0), 0);
const isClose = (a: number, b: number) => Math.abs(a - b) <= TOLERANCE;

/** Compares one scheme with what is already there, and works out what to add. */
async function plan(
  tx: Transaction,
  account: { id: string; spaceId: string },
  secret: string,
  scheme: ParsedScheme,
  period: { from: Day; to: Day }
) {
  const folioHash = createHmac('sha256', secret).update(`folio:${scheme.folio}`).digest('base64url');
  const entries = withKeys(scheme.entries);
  const fresh = {
    folioHash,
    existing: null,
    entries,
    removedOpening: null,
    addOpening: scheme.opening > 0,
    before: null,
    after: scheme.closing,
  };
  if (scheme.problem) return { ...fresh, problem: scheme.problem };
  const keys = entries.map(entry => entry.key);
  const { existing, problem } = await findHolding(tx, account, scheme, folioHash, keys);
  if (!existing) return { ...fresh, problem };

  const saved = await tx.select().from(holdingEntry).where(eq(holdingEntry.holdingId, existing.id));
  const known = new Set(saved.map(entry => entry.key));
  const added = entries.filter(entry => !known.has(entry.key));
  const oldOpening = saved.find(entry => entry.type === 'opening');
  // A statement that starts earlier explains the units that were unknown before.
  const removedOpening = oldOpening && period.from <= oldOpening.date ? oldOpening : null;
  const kept = saved.filter(entry => entry !== removedOpening);
  const addOpening = removedOpening !== null && scheme.opening > 0;

  const unitsOn = (day: Day) =>
    sum(kept.filter(entry => entry.date <= day)) +
    sum(added.filter(entry => entry.date <= day)) +
    (addOpening ? scheme.opening : 0);
  // An older statement ends before later purchases that are already here.
  const isExplained =
    isClose(unitsOn(period.to), scheme.closing) &&
    // Nothing may be missing between an older statement and the first one that was imported.
    (!removedOpening || isClose(unitsOn(removedOpening.date), removedOpening.units!));
  return {
    folioHash,
    existing,
    entries: added,
    removedOpening,
    addOpening,
    before: sum(saved),
    after: sum(kept) + sum(added) + (addOpening ? scheme.opening : 0),
    problem: isExplained
      ? null
      : 'The units do not match what is already here. Some months may be missing in between. Upload one statement that covers them all.',
  };
}

/** Shows what a statement would add. Nothing is saved. */
export async function previewCas(db: Database, actor: Actor, secret: string, input: CasInput): Promise<CasPreview> {
  return withoutSaving(db, async tx => {
    const account = await lockAccount(tx, actor, input, 'fund');
    const cas = read(input.rows);
    const schemes: CasScheme[] = [];
    for (const [index, scheme] of cas.schemes.entries()) {
      const { entries, existing, before, after, problem } = await plan(tx, account, secret, scheme, cas);
      schemes.push({
        index,
        name: scheme.name,
        isin: scheme.isin,
        folio: folioEnd(scheme),
        units: scheme.closing,
        price: scheme.price,
        value: scheme.price === null ? null : valueOf(scheme.closing, scheme.price),
        // A demat CAS has no movements, only the units.
        newEntries: entries.length || Number(!existing && scheme.opening > 0),
        before,
        after,
        problem,
      });
    }
    return { from: cas.from > cas.to ? cas.to : cas.from, to: cas.to, schemes };
  });
}

export const factsOf = ({
  statementTo,
  statementCost,
  statementPrice,
  statementPriceDate,
  statementUnits,
}: Holding): StatementFacts => ({
  statementTo,
  statementCost,
  statementPrice,
  statementPriceDate,
  statementUnits,
});

export async function importCas(
  db: Database,
  actor: Actor,
  secret: string,
  input: CasInput & { indexes: number[] }
): Promise<{ id: string; funds: number; entries: number }> {
  return db.transaction(async tx => {
    const account = await lockAccount(tx, actor, input, 'fund');
    const cas = read(input.rows);
    const chosen = [...new Set(input.indexes)].map(index => cas.schemes[index]);
    if (chosen.length === 0) throw new CoreError('invalid', 'Choose at least one fund.');
    const importId = newId();
    const before: HoldingBefore[] = [];
    let count = 0;
    await tx.insert(holdingImport).values({
      id: importId,
      spaceId: account.spaceId,
      accountId: account.id,
      periodTo: cas.to,
      before,
      createdBy: actor.userId,
    });

    for (const scheme of chosen) {
      if (!scheme) throw new CoreError('invalid', 'That fund is not in this statement.');
      const step = await plan(tx, account, secret, scheme, cas);
      if (step.problem) throw new CoreError('conflict', `${scheme.name}: ${step.problem}`);

      const facts: StatementFacts = {
        statementTo: cas.to,
        statementCost: scheme.cost,
        statementPrice: scheme.price,
        statementPriceDate: scheme.priceDate,
      };
      let holdingId = step.existing?.id;
      const isLatest = !step.existing || cas.to >= step.existing.statementTo;
      if (!holdingId) {
        holdingId = newId();
        await tx.insert(holding).values({
          id: holdingId,
          spaceId: account.spaceId,
          accountId: account.id,
          isin: scheme.isin!,
          name: scheme.name,
          folioHash: step.folioHash,
          folioEnd: folioEnd(scheme),
          ...facts,
        });
      } else if (isLatest) {
        await tx
          .update(holding)
          .set({ ...facts, folioHash: step.folioHash })
          .where(eq(holding.id, holdingId));
      }
      if (step.removedOpening) await tx.delete(holdingEntry).where(eq(holdingEntry.id, step.removedOpening.id));
      before.push({
        holdingId,
        statement: step.existing && factsOf(step.existing),
        removedOpening: step.removedOpening,
      });

      const rows: (typeof holdingEntry.$inferInsert)[] = step.entries.map(
        ({ key, position, date, type, text, amount, units, price }) => ({
          holdingId,
          importId,
          key,
          position,
          date,
          type,
          text,
          amount,
          units,
          price,
        })
      );
      if (step.addOpening) {
        rows.push({
          holdingId,
          importId,
          key: 'opening',
          position: -1,
          date: addDays(cas.from, -1),
          type: 'opening',
          text: 'Units from before this statement',
          units: scheme.opening,
        });
      }
      for (let i = 0; i < rows.length; i += 500) await tx.insert(holdingEntry).values(rows.slice(i, i + 500));
      count += step.entries.length;
    }
    await tx.update(holdingImport).set({ before }).where(eq(holdingImport.id, importId));
    await audit(tx, actor, {
      action: 'cas.import',
      spaceId: account.spaceId,
      subjectId: importId,
      detail: { funds: String(chosen.length), entries: String(count) },
    });
    return { id: importId, funds: chosen.length, entries: count };
  });
}
