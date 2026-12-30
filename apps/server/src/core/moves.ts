import { and, eq } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { CoreError } from '@/core/errors';
import { getEntry } from '@/core/edit';
import {
  amountsOf,
  findOtherHalf,
  post,
  redirect,
  refuseRefunded,
  spendingCategory,
  wasSentBefore,
  writableAccount,
  writeEntry,
  type NewEntry,
} from '@/core/ledger';
import { followLoanPayment } from '@/core/loan-payments';
import { requireRole } from '@/core/spaces';
import { writeTags } from '@/core/tags';
import type { Database, Queryable, Transaction } from '@/db/client';
import { newId } from '@/db/ids';
import { billEvent, ledgerAccount, ledgerTransaction, posting } from '@/db/schema';

/** Stands for the other side in each space. It never says which space or account that is. */
export const OTHER_SPACE = 'Another space';

async function otherSide(tx: Transaction, spaceId: string): Promise<string> {
  const values = { spaceId, name: OTHER_SPACE, kind: 'equity' as const };
  await tx.insert(ledgerAccount).values(values).onConflictDoNothing();
  const [found] = await tx
    .select({ id: ledgerAccount.id })
    .from(ledgerAccount)
    .where(
      and(eq(ledgerAccount.spaceId, spaceId), eq(ledgerAccount.kind, 'equity'), eq(ledgerAccount.name, OTHER_SPACE))
    );
  return found!.id;
}

/**
 * Adds a transaction. Money moved between two spaces becomes two linked ones, so each space balances on its own and
 * sees only its side. Needs the right to change both.
 */
export async function addTransaction(db: Database, actor: Actor, input: NewEntry): Promise<string> {
  return db.transaction(async tx => {
    if (input.type !== 'transfer' || !input.toAccountId) return writeEntry(tx, actor, input);
    const from = await writableAccount(tx, actor, input.accountId);
    const to = await writableAccount(tx, actor, input.toAccountId);
    if (from.spaceId === to.spaceId) return writeEntry(tx, actor, input);

    refuseAi(actor);
    if (input.id && (await wasSentBefore(tx, actor, input.id))) return input.id;
    const { date, description } = input;
    const { worth, sent: out, received: arrived } = await amountsOf(tx, input, from, to);
    const shared = { date, description, type: 'transfer' as const, moveId: newId() };
    const [outside, inside] = [await otherSide(tx, from.spaceId), await otherSide(tx, to.spaceId)];
    const sent = await post(tx, actor, { ...shared, id: input.id, spaceId: from.spaceId }, from.id, outside, -worth, {
      from: out && -out,
      to: null,
    });
    const received = await post(tx, actor, { ...shared, spaceId: to.spaceId }, inside, to.id, -worth, {
      from: null,
      to: arrived,
    });
    if (input.tags?.length) await writeTags(tx, from.spaceId, sent, input.tags);
    // The loan is on the other side, so only people there see what it was.
    await followLoanPayment(tx, received, input);
    await audit(tx, actor, { action: 'transaction.add', spaceId: from.spaceId, subjectId: sent });
    await audit(tx, actor, { action: 'transaction.add', spaceId: to.spaceId, subjectId: received });
    return sent;
  });
}

/** Checks that expenses can be put into this family by this person. */
async function requireFamily(tx: Queryable, actor: Actor, spaceId: string): Promise<void> {
  refuseAi(actor);
  const { kind } = await requireRole(tx, actor, spaceId, 'editor');
  if (kind !== 'family') throw new CoreError('invalid', 'Choose a family space.');
}

/** The family's side: it was spent for them, with money from someone's own space. No family account changes. */
async function postForFamily(
  tx: Transaction,
  actor: Actor,
  spaceId: string,
  details: { amount: number; date: string; description: string; category: string; moveId: string }
): Promise<void> {
  const { amount, date, description, moveId } = details;
  const outside = await otherSide(tx, spaceId);
  const category = await spendingCategory(tx, spaceId, details.category);
  const id = await post(tx, actor, { spaceId, date, description, type: 'expense', moveId }, outside, category, -amount);
  await audit(tx, actor, { action: 'transaction.add', spaceId, subjectId: id });
}

/** Adds an expense paid with own money, but for a family. It counts as the family's spending. */
export async function addForFamily(db: Database, actor: Actor, familyId: string, input: NewEntry): Promise<string> {
  return db.transaction(async tx => {
    // Sent twice by a phone without a connection: it is already there, and already shared.
    if (input.id && (await wasSentBefore(tx, actor, input.id))) return input.id;
    const id = await writeEntry(tx, actor, input);
    await share(tx, actor, id, familyId);
    return id;
  });
}

/** Turns an own expense into one for a family. */
export async function shareWithFamily(db: Database, actor: Actor, id: string, familyId: string): Promise<void> {
  await db.transaction(tx => share(tx, actor, id, familyId));
}

/** An own expense that nothing else depends on, locked until the change is done. */
export async function ownExpense(tx: Transaction, actor: Actor, id: string) {
  await tx
    .select({ id: ledgerTransaction.id })
    .from(ledgerTransaction)
    .where(eq(ledgerTransaction.id, id))
    .for('update');
  const entry = await getEntry(tx, actor, id);
  if (entry.type !== 'expense') throw new CoreError('invalid', 'Only an expense can be shared.');
  await writableAccount(tx, actor, entry.accountId);
  if (entry.parts) {
    throw new CoreError('conflict', 'This is divided over several categories. Give it one category first.');
  }
  await refuseRefunded(tx, id);
  if ((await tx.$count(billEvent, eq(billEvent.transactionId, id))) > 0) {
    throw new CoreError('conflict', 'This paid a bill. Undo the payment under Bills and SIPs first.');
  }
  return entry;
}

async function share(tx: Transaction, actor: Actor, id: string, familyId: string): Promise<void> {
  await requireFamily(tx, actor, familyId);
  const entry = await ownExpense(tx, actor, id);
  if (entry.spaceId === familyId) throw new CoreError('invalid', 'This is already in that space.');
  const moveId = newId();
  await redirect(tx, id, { type: 'transfer', targetId: await otherSide(tx, entry.spaceId), moveId });
  const { date, description, category } = entry;
  // The family's side is always in rupees.
  const amount = entry.worth ?? entry.amount;
  await postForFamily(tx, actor, familyId, { amount, date, description, category: category!, moveId });
  await audit(tx, actor, { action: 'transaction.share', spaceId: entry.spaceId, subjectId: id });
}

/** Makes an expense for a family an own one again. */
export async function takeBackFromFamily(db: Database, actor: Actor, id: string): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    const missing = () => new CoreError('missing', 'Transaction not found.');
    const [own] = await tx.select().from(ledgerTransaction).where(eq(ledgerTransaction.id, id)).for('update');
    if (!own || own.voidedAt) throw missing();
    await requireRole(tx, actor, own.spaceId, 'editor').catch(() => {
      throw missing();
    });
    const other = own.moveId && own.type === 'transfer' ? await findOtherHalf(tx, own.moveId, id) : null;
    if (other?.type !== 'expense') throw new CoreError('invalid', 'This was not shared with a family.');
    await requireRole(tx, actor, other.spaceId, 'editor').catch(() => {
      throw new CoreError('conflict', 'You can no longer change that family space.');
    });
    const [side] = await tx
      .select({ category: ledgerAccount.name })
      .from(posting)
      .innerJoin(ledgerAccount, eq(ledgerAccount.id, posting.accountId))
      .where(and(eq(posting.transactionId, other.id), eq(posting.position, 1)));
    const targetId = await spendingCategory(tx, own.spaceId, side!.category);
    await redirect(tx, id, { type: 'expense', targetId, moveId: null });
    await tx
      .update(ledgerTransaction)
      .set({ voidedAt: new Date(), moveId: null })
      .where(eq(ledgerTransaction.id, other.id));
    await audit(tx, actor, { action: 'transaction.unshare', spaceId: own.spaceId, subjectId: id });
  });
}
