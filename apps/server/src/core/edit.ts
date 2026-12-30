import type { Minor } from '@richebutler/contract';
import { and, asc, eq, inArray, isNull } from 'drizzle-orm';
import { audit, type Actor } from '@/core/actor';
import { CoreError } from '@/core/errors';
import { refuseSplit } from '@/core/split-guard';
import { shiftOpening } from '@/core/imports';
import { refuseRefunded, resolveEntry, sidesOf, type NewEntry } from '@/core/ledger';
import { followLoanPayment } from '@/core/loan-payments';
import { requireRole } from '@/core/spaces';
import { tagsOf, writeTags } from '@/core/tags';
import type { Queryable, Transaction } from '@/db/client';
import {
  billEvent,
  importBatch,
  importRow,
  ledgerAccount,
  ledgerTransaction,
  MONEY_KINDS,
  posting,
  spaceMember,
} from '@/db/schema';
import { pictureOf } from '@/core/picture';

export interface CurrentEntry extends NewEntry {
  id: string;
  spaceId: string;
}

/** The transaction as it would be typed in, so it can be shown, changed and put back. */
export async function getEntry(db: Queryable, actor: Actor, id: string): Promise<CurrentEntry> {
  const [found] = await db
    .select({ entry: ledgerTransaction })
    .from(ledgerTransaction)
    .innerJoin(
      spaceMember,
      and(eq(spaceMember.spaceId, ledgerTransaction.spaceId), eq(spaceMember.userId, actor.userId))
    )
    .where(and(eq(ledgerTransaction.id, id), isNull(ledgerTransaction.voidedAt)));
  if (!found) throw new CoreError('missing', 'Transaction not found.');
  const { spaceId, date, description, type } = found.entry;
  await requireRole(db, actor, spaceId, 'viewer').catch(() => {
    throw new CoreError('missing', 'Transaction not found.');
  });
  await refuseSplit(db, id);
  if (found.entry.moveId) {
    throw new CoreError('conflict', 'Money moved between spaces cannot be changed. Delete it and add it again.');
  }
  if (type === 'opening') {
    throw new CoreError('invalid', 'This is the balance the account started with. It cannot be changed here.');
  }
  const [main, ...others] = await db
    .select({
      accountId: posting.accountId,
      amount: posting.amount,
      foreignAmount: posting.foreignAmount,
      name: ledgerAccount.name,
    })
    .from(posting)
    .innerJoin(ledgerAccount, eq(ledgerAccount.id, posting.accountId))
    .where(eq(posting.transactionId, id))
    .orderBy(asc(posting.position));
  const other = others[0]!;
  if (type === 'expense' && main!.amount > 0) {
    throw new CoreError('conflict', 'This is money that came back for an expense. Delete it and add it again.');
  }
  return {
    id,
    spaceId,
    type,
    date,
    description,
    amount: Math.abs(main!.foreignAmount ?? main!.amount),
    ...(main!.foreignAmount !== null && { worth: Math.abs(main!.amount) }),
    ...(type === 'transfer' &&
      (main!.foreignAmount !== null || other.foreignAmount !== null) && {
        toAmount: Math.abs(other.foreignAmount ?? other.amount),
      }),
    accountId: main!.accountId,
    tags: (await tagsOf(db, [id])).get(id) ?? [],
    ...(type === 'transfer' && { toAccountId: other.accountId }),
    ...(type !== 'transfer' &&
      (others.length > 1
        ? { parts: others.map(side => ({ category: side.name, amount: Math.abs(side.amount) })) }
        : { category: other.name })),
  };
}

/** Changes a transaction. What the bank reported about an imported one stays as it is. */
export async function updateEntry(db: Queryable, actor: Actor, id: string, input: NewEntry): Promise<void> {
  await db.transaction(async tx => {
    await tx
      .select({ id: ledgerTransaction.id })
      .from(ledgerTransaction)
      .where(eq(ledgerTransaction.id, id))
      .for('update');
    const before = await getEntry(tx, actor, id);
    const old = await pictureOf(tx, 'transaction', before.spaceId, id);
    const next = await resolveEntry(tx, actor, input);
    if (input.type !== 'expense') await refuseRefunded(tx, id);
    if (next.spaceId !== before.spaceId) {
      throw new CoreError('invalid', 'A transaction cannot move to another space. Delete it and add it there.');
    }

    if ((await tx.$count(billEvent, eq(billEvent.transactionId, id))) > 0) {
      const sameKind = input.type === before.type && input.toAccountId === before.toAccountId;
      if (!sameKind) {
        throw new CoreError(
          'conflict',
          'This paid a bill. Undo the payment under Bills and SIPs to change where the money went.'
        );
      }
    }

    const { spaceId, accountId, targets, amount, foreign } = next;
    const sides = sidesOf(spaceId, id, accountId, targets, amount, foreign);
    const amounts = new Map(sides.map(side => [side.accountId, side.foreignAmount ?? side.amount]));
    await keepBankFacts(tx, actor, before, input, amounts);

    await tx
      .update(ledgerTransaction)
      // Whoever changes it has looked at it.
      .set({ date: input.date, description: input.description, type: input.type, needsReview: false })
      .where(eq(ledgerTransaction.id, id));
    await tx.delete(posting).where(eq(posting.transactionId, id));
    await tx.insert(posting).values(sides);
    if (input.tags) await writeTags(tx, spaceId, id, input.tags);
    await followLoanPayment(tx, id, input);
    const fields = [
      'type',
      'date',
      'description',
      'amount',
      'toAmount',
      'worth',
      'accountId',
      'category',
      'parts',
      'toAccountId',
    ] as const;
    const changed: string[] = fields.filter(field => JSON.stringify(input[field]) !== JSON.stringify(before[field]));
    if (input.tags && JSON.stringify(input.tags) !== JSON.stringify(before.tags)) changed.push('tags');
    // Names of the changed fields only. Amounts do not belong in the audit log.
    await audit(tx, actor, {
      action: 'transaction.update',
      spaceId: next.spaceId,
      subjectId: id,
      detail: { changed: changed.join(', ') },
      before: old,
    });
  });
}

/** For imported transactions: the statement's account, date and amount must still be true after the change. */
async function keepBankFacts(
  tx: Transaction,
  actor: Actor,
  before: CurrentEntry,
  input: NewEntry,
  amounts: Map<string, Minor>
): Promise<void> {
  const rows = await tx
    .select({ accountId: importRow.accountId, created: importRow.created, batch: importBatch })
    .from(importRow)
    .innerJoin(importBatch, eq(importBatch.id, importRow.batchId))
    .where(eq(importRow.transactionId, before.id));
  if (rows.length === 0) return;
  const old = new Map(
    (await tx.select().from(posting).where(eq(posting.transactionId, before.id))).map(item => [
      item.accountId,
      item.foreignAmount ?? item.amount,
    ])
  );
  const isTrue = rows.every(row => amounts.get(row.accountId) === old.get(row.accountId)) && input.date === before.date;
  if (!isTrue) {
    throw new CoreError(
      'conflict',
      'This came from your bank’s statement. You can change its name and category, but not its date, amount or account.'
    );
  }

  // Money moved to or from another account: rows older than that account's balance are already part of it.
  const source = rows.find(row => row.created);
  if (!source?.batch.keepBalance) return;
  const others = [...new Set([...old.keys(), ...amounts.keys()])].filter(accountId => accountId !== source.accountId);
  const accounts = await tx
    .select({ id: ledgerAccount.id, balanceDate: ledgerAccount.balanceDate })
    .from(ledgerAccount)
    .where(and(inArray(ledgerAccount.id, others), inArray(ledgerAccount.kind, [...MONEY_KINDS])));
  const shifts = { ...source.batch.openingShifts };
  for (const { id, balanceDate } of accounts) {
    if (before.date > balanceDate) continue;
    const change = (old.get(id) ?? 0) - (amounts.get(id) ?? 0);
    if (change === 0) continue;
    await shiftOpening(tx, actor, before.spaceId, id, change, before.date);
    shifts[id] = (shifts[id] ?? 0) + change;
  }
  // Remembered with the import, so undoing it still puts every balance back.
  await tx.update(importBatch).set({ openingShifts: shifts }).where(eq(importBatch.id, source.batch.id));
}
