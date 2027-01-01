import type { HoldingKind, InvestmentPlace, PastHoldingImport } from '@richebutler/contract';
import { and, desc, eq, inArray, ne, notExists, sql, TransactionRollbackError } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { CoreError } from '@/core/errors';
import { requireFeature } from '@/core/features';
import { createAccount, writableAccount } from '@/core/ledger';
import { canEdit, listSpaces, requireRole } from '@/core/spaces';
import { replay } from '@/core/stocks';
import { releaseFile } from '@/core/statement-files';
import type { Database, Transaction } from '@/db/client';
import { asset, holding, holdingEntry, holdingImport, ledgerAccount, statementFile } from '@/db/schema';

/** Runs an import to see what it would do, and takes everything back, also an account that was made for it. */
export async function withoutSaving<T>(db: Database, look: (tx: Transaction) => Promise<T>): Promise<T> {
  let seen: { result: T } | undefined;
  await db
    .transaction(async tx => {
      seen = { result: await look(tx) };
      tx.rollback();
    })
    .catch((error: unknown) => {
      if (!seen || !(error instanceof TransactionRollbackError)) throw error;
    });
  return seen!.result;
}

const LONGEST_NAME = 80;

/** Makes an account for funds or stocks. Its name only tells it apart, so a taken one gets a number. */
export async function makePlace(tx: Transaction, actor: Actor, place: NonNullable<InvestmentPlace['newAccount']>) {
  const { spaceId, holder } = place;
  // Before its names are read, so nobody learns them from a number.
  await requireRole(tx, actor, spaceId, 'editor');
  const rows = await tx
    .select({ name: ledgerAccount.name })
    .from(ledgerAccount)
    .where(eq(ledgerAccount.spaceId, spaceId));
  const taken = new Set(rows.map(row => row.name));
  let name = place.name;
  for (let number = 2; taken.has(name); number++) {
    const end = ` ${number}`;
    name = place.name.slice(0, LONGEST_NAME - end.length) + end;
  }
  const date = new Date().toISOString().slice(0, 10);
  return createAccount(tx, actor, { spaceId, name, holder, kind: 'investment', openingBalance: 0, date });
}

/**
 * Checks that someone may change this account, and holds back other changes to it until this one is done. Makes the
 * account when there is none yet.
 */
export async function lockAccount(tx: Transaction, actor: Actor, place: InvestmentPlace, kind: HoldingKind) {
  refuseAi(actor);
  await requireFeature(tx, 'investments');
  if (Boolean(place.accountId) === Boolean(place.newAccount)) throw new CoreError('invalid', 'Choose an account.');
  const accountId = place.accountId ?? (await makePlace(tx, actor, place.newAccount!));
  const account = await writableAccount(tx, actor, accountId);
  if (account.kind !== 'investment') throw new CoreError('invalid', 'Choose an investment account.');
  await tx.select({ id: ledgerAccount.id }).from(ledgerAccount).where(eq(ledgerAccount.id, accountId)).for('update');
  if ((await tx.$count(asset, eq(asset.accountId, accountId))) > 0) {
    throw new CoreError('invalid', 'This account is used for a deposit, provident fund or gold. Choose another one.');
  }
  const [other] = await tx
    .select({ id: holding.id })
    .from(holding)
    .where(and(eq(holding.accountId, accountId), ne(holding.kind, kind)))
    .limit(1);
  if (other) {
    // Money moved in counts until the next statement, which only works when an account has one kind of statement.
    throw new CoreError(
      'invalid',
      kind === 'stock'
        ? 'This account holds mutual funds. Use another investment account for stocks.'
        : 'This account holds stocks. Use another investment account for mutual funds.'
    );
  }
  return account;
}

/** Refuses a change that would leave a stock with fewer than zero shares. */
export async function checkStocks(tx: Transaction, holdingIds: string[], message: string): Promise<void> {
  if (holdingIds.length === 0) return;
  const entries = await tx.select().from(holdingEntry).where(inArray(holdingEntry.holdingId, holdingIds));
  for (const id of holdingIds) {
    if (replay(entries.filter(entry => entry.holdingId === id)).problem) throw new CoreError('conflict', message);
  }
}

/** Takes back the last import of an account. Older ones cannot be removed from underneath a newer one. */
export async function undoHoldingImport(db: Database, actor: Actor, id: string): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    const missing = () => new CoreError('missing', 'Import not found.');
    const [seen] = await tx.select().from(holdingImport).where(eq(holdingImport.id, id));
    if (!seen) throw missing();
    await requireRole(tx, actor, seen.spaceId, 'viewer').catch(() => {
      throw missing();
    });
    await requireRole(tx, actor, seen.spaceId, 'editor');
    // The account first, in the same order as an import, so the two can never wait for each other.
    await tx
      .select({ id: ledgerAccount.id })
      .from(ledgerAccount)
      .where(eq(ledgerAccount.id, seen.accountId))
      .for('update');
    const [latest] = await tx
      .select()
      .from(holdingImport)
      .where(eq(holdingImport.accountId, seen.accountId))
      .orderBy(desc(holdingImport.createdAt))
      .limit(1);
    if (!latest) throw missing();
    if (latest.id !== id) throw new CoreError('conflict', 'Undo the later imports of this account first.');

    await tx.delete(holdingEntry).where(eq(holdingEntry.importId, id));
    const counts = latest.before.flatMap(state => state.removedOpenings ?? []);
    if (counts.length > 0) await tx.insert(holdingEntry).values(counts);
    if (latest.kind === 'stock') {
      const own = eq(holding.accountId, latest.accountId);
      const entries = tx.select().from(holdingEntry).where(eq(holdingEntry.holdingId, holding.id));
      await tx.delete(holding).where(and(own, notExists(entries)));
      const left = await tx.select({ id: holding.id }).from(holding).where(own);
      await checkStocks(
        tx,
        left.map(item => item.id),
        'A sale you added by hand needs shares from this import. Remove that sale first.'
      );
    }
    for (const state of latest.before) {
      if (state.statement === null) {
        await tx.delete(holding).where(eq(holding.id, state.holdingId));
        continue;
      }
      await tx.update(holding).set(state.statement).where(eq(holding.id, state.holdingId));
      if (state.removedOpening) await tx.insert(holdingEntry).values(state.removedOpening);
    }
    await tx.delete(holdingImport).where(eq(holdingImport.id, id));
    await releaseFile(tx, actor, latest);
    await audit(tx, actor, { action: 'holdings.undo', spaceId: latest.spaceId, subjectId: id });
  });
}

export async function listHoldingImports(db: Database, actor: Actor, kind: HoldingKind): Promise<PastHoldingImport[]> {
  const spaces = new Map((await listSpaces(db, actor)).map(item => [item.id, item.role]));
  const rows = await db
    .select({
      item: holdingImport,
      account: ledgerAccount.name,
      fileId: statementFile.id,
      latest: sql<boolean>`${holdingImport.createdAt} = max(${holdingImport.createdAt}) over (partition by ${holdingImport.accountId})`,
    })
    .from(holdingImport)
    .innerJoin(ledgerAccount, eq(ledgerAccount.id, holdingImport.accountId))
    // Only whoever sent the file is told that it is here.
    .leftJoin(statementFile, and(eq(statementFile.id, holdingImport.fileId), eq(statementFile.ownerId, actor.userId)))
    .where(and(inArray(holdingImport.spaceId, [...spaces.keys()]), eq(holdingImport.kind, kind)))
    .orderBy(desc(holdingImport.createdAt))
    .limit(10);
  return rows.map(({ item, account, latest, fileId }) => ({
    id: item.id,
    account,
    to: item.periodTo,
    createdAt: item.createdAt.toISOString(),
    fileId,
    canUndo: latest && canEdit(spaces.get(item.spaceId)!),
  }));
}
