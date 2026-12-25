import { createHash, createHmac, randomUUID } from 'node:crypto';
import type { CasPreview, CasScheme, Day, PastCas, Paise, Price } from '@financetracker/contract';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { parseCas, type CasEntry, type ParsedCas, type ParsedScheme } from '@/core/cas';
import { CoreError } from '@/core/errors';
import { requireFeature } from '@/core/features';
import { writableAccount } from '@/core/ledger';
import { addDays } from '@/core/schedule';
import { canEdit, listSpaces, requireRole } from '@/core/spaces';
import { StatementError } from '@/core/statement';
import { valueOf } from '@/core/units';
import type { Database, Transaction } from '@/db/client';
import { holding, holdingEntry, holdingImport, ledgerAccount } from '@/db/schema';

const TOLERANCE = 10;

type EntryRow = typeof holdingEntry.$inferSelect;

/** What the newest statement printed about a holding. */
interface StatementFacts {
  statementTo: Day;
  statementCost: Paise | null;
  statementPrice: Price | null;
  statementPriceDate: Day | null;
}

/** The state of a holding before an import changed it. */
export interface HoldingBefore {
  holdingId: string;
  /** Empty when the import created the holding. */
  statement: StatementFacts | null;
  /** Placeholder for unknown earlier units that a fuller statement made unnecessary. */
  removedOpening: EntryRow | null;
}

export interface CasInput {
  accountId: string;
  /** Lines of the PDF, read in the browser. Used in memory and never stored. */
  rows: string[];
}

function read(rows: string[]): ParsedCas {
  try {
    return parseCas(rows);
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
  const fresh = { folioHash, existing: null, entries, removedOpening: null, addOpening: scheme.opening > 0 };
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
    problem: isExplained
      ? null
      : 'The units do not match what is already here. Some months may be missing in between. Upload one statement that covers them all.',
  };
}

async function lockAccount(tx: Transaction, actor: Actor, accountId: string) {
  refuseAi(actor);
  await requireFeature(tx, 'investments');
  const account = await writableAccount(tx, actor, accountId);
  if (account.kind !== 'investment') throw new CoreError('invalid', 'Choose an investment account.');
  await tx.select({ id: ledgerAccount.id }).from(ledgerAccount).where(eq(ledgerAccount.id, accountId)).for('update');
  return account;
}

/** Shows what a statement would add. Nothing is saved. */
export async function previewCas(db: Database, actor: Actor, secret: string, input: CasInput): Promise<CasPreview> {
  return db.transaction(async tx => {
    const account = await lockAccount(tx, actor, input.accountId);
    const cas = read(input.rows);
    const schemes: CasScheme[] = [];
    for (const [index, scheme] of cas.schemes.entries()) {
      const { entries, problem } = await plan(tx, account, secret, scheme, cas);
      schemes.push({
        index,
        name: scheme.name,
        isin: scheme.isin,
        folio: folioEnd(scheme),
        units: scheme.closing,
        price: scheme.price,
        value: scheme.price === null ? null : valueOf(scheme.closing, scheme.price),
        newEntries: entries.length,
        problem,
      });
    }
    return { from: cas.from, to: cas.to, schemes };
  });
}

const factsOf = ({ statementTo, statementCost, statementPrice, statementPriceDate }: Holding): StatementFacts => ({
  statementTo,
  statementCost,
  statementPrice,
  statementPriceDate,
});

export async function importCas(
  db: Database,
  actor: Actor,
  secret: string,
  input: CasInput & { indexes: number[] }
): Promise<{ id: string; funds: number; entries: number }> {
  return db.transaction(async tx => {
    const account = await lockAccount(tx, actor, input.accountId);
    const cas = read(input.rows);
    const chosen = [...new Set(input.indexes)].map(index => cas.schemes[index]);
    if (chosen.length === 0) throw new CoreError('invalid', 'Choose at least one fund.');
    const importId = randomUUID();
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
        holdingId = randomUUID();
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

/** Takes back the last statement of an account. Older ones cannot be removed from underneath a newer one. */
export async function undoCas(db: Database, actor: Actor, id: string): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    const missing = () => new CoreError('missing', 'Import not found.');
    const [found] = await tx.select().from(holdingImport).where(eq(holdingImport.id, id)).for('update');
    if (!found) throw missing();
    await requireRole(tx, actor, found.spaceId, 'viewer').catch(() => {
      throw missing();
    });
    await requireRole(tx, actor, found.spaceId, 'editor');
    const [latest] = await tx
      .select({ id: holdingImport.id })
      .from(holdingImport)
      .where(eq(holdingImport.accountId, found.accountId))
      .orderBy(desc(holdingImport.createdAt))
      .limit(1);
    if (latest!.id !== id) throw new CoreError('conflict', 'Undo the later statements of this account first.');
    await tx.delete(holdingEntry).where(eq(holdingEntry.importId, id));
    for (const state of found.before) {
      if (state.statement === null) {
        await tx.delete(holding).where(eq(holding.id, state.holdingId));
        continue;
      }
      await tx.update(holding).set(state.statement).where(eq(holding.id, state.holdingId));
      if (state.removedOpening) await tx.insert(holdingEntry).values(state.removedOpening);
    }
    await tx.delete(holdingImport).where(eq(holdingImport.id, id));
    await audit(tx, actor, { action: 'cas.undo', spaceId: found.spaceId, subjectId: id });
  });
}

export async function listCas(db: Database, actor: Actor): Promise<PastCas[]> {
  const spaces = new Map((await listSpaces(db, actor)).map(item => [item.id, item.role]));
  const rows = await db
    .select({
      item: holdingImport,
      account: ledgerAccount.name,
      latest: sql<boolean>`${holdingImport.createdAt} = max(${holdingImport.createdAt}) over (partition by ${holdingImport.accountId})`,
    })
    .from(holdingImport)
    .innerJoin(ledgerAccount, eq(ledgerAccount.id, holdingImport.accountId))
    .where(inArray(holdingImport.spaceId, [...spaces.keys()]))
    .orderBy(desc(holdingImport.createdAt))
    .limit(10);
  return rows.map(({ item, account, latest }) => ({
    id: item.id,
    account,
    to: item.periodTo,
    createdAt: item.createdAt.toISOString(),
    canUndo: latest && canEdit(spaces.get(item.spaceId)!),
  }));
}
