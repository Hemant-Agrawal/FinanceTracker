import type { Day, Paise } from '@richebutler/contract';
import { and, desc, eq, gt, isNull, sql } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { FALLBACKS } from '@/core/categories';
import { RUPEE } from '@/core/currency';
import { getEntry } from '@/core/edit';
import { CoreError } from '@/core/errors';
import { post, redirect, writableAccount } from '@/core/ledger';
import { requireRole } from '@/core/spaces';
import type { Database, Transaction } from '@/db/client';
import { billEvent, ledgerAccount, ledgerTransaction, posting } from '@/db/schema';
import { refuseFarAhead } from '@/core/day';

// Money that comes back for an expense lowers what was spent in its category. It is not income, or a returned phone
// would look like a good month.

/** The expense, locked, with the category money goes back to and how much still can. */
async function lockExpense(tx: Transaction, actor: Actor, id: string) {
  await tx
    .select({ id: ledgerTransaction.id })
    .from(ledgerTransaction)
    .where(eq(ledgerTransaction.id, id))
    .for('update');
  const expense = await getEntry(tx, actor, id);
  if (expense.type !== 'expense') throw new CoreError('invalid', 'Choose the expense this money came back for.');
  await requireRole(tx, actor, expense.spaceId, 'editor');
  const [largest] = await tx
    .select({ accountId: posting.accountId })
    .from(posting)
    .where(and(eq(posting.transactionId, id), gt(posting.position, 0)))
    .orderBy(desc(posting.amount))
    .limit(1);
  const [back] = await tx
    .select({ total: sql<number>`coalesce(sum(${posting.amount}), 0)`.mapWith(Number) })
    .from(ledgerTransaction)
    .innerJoin(posting, and(eq(posting.transactionId, ledgerTransaction.id), eq(posting.position, 0)))
    .where(and(eq(ledgerTransaction.refundOf, id), isNull(ledgerTransaction.voidedAt)));
  return { ...expense, categoryId: largest!.accountId, left: (expense.worth ?? expense.amount) - back!.total };
}

function requireRoom(amount: Paise, left: Paise): void {
  if (amount > left) throw new CoreError('invalid', 'More cannot come back than was spent.');
}

/** Adds money that came back. */
export async function addRefund(
  db: Database,
  actor: Actor,
  expenseId: string,
  input: { amount: Paise; date: Day; accountId: string }
): Promise<{ id: string }> {
  refuseAi(actor);
  return db.transaction(async tx => {
    const expense = await lockExpense(tx, actor, expenseId);
    const account = await writableAccount(tx, actor, input.accountId);
    if (account.spaceId !== expense.spaceId) {
      throw new CoreError('invalid', 'Choose an account in the same space as the expense.');
    }
    if (account.currency !== RUPEE) throw new CoreError('invalid', 'Choose an account in rupees.');
    requireRoom(input.amount, expense.left);
    refuseFarAhead(input.date);
    if (input.date < expense.date) throw new CoreError('invalid', 'Money cannot come back before it was spent.');
    const { spaceId, description } = expense;
    const details = { spaceId, date: input.date, description, type: 'expense' as const, refundOf: expenseId };
    const id = await post(tx, actor, details, account.id, expense.categoryId, input.amount);
    await audit(tx, actor, { action: 'transaction.refund', spaceId, subjectId: id });
    return { id };
  });
}

/** Says that money which was already there, for example from a statement, came back for an expense. */
export async function linkRefund(db: Database, actor: Actor, id: string, expenseId: string): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    const expense = await lockExpense(tx, actor, expenseId);
    const income = await getEntry(tx, actor, id);
    if (income.spaceId !== expense.spaceId) throw new CoreError('invalid', 'Both must be in the same space.');
    if (income.type !== 'income' || income.parts) {
      throw new CoreError('invalid', 'Only money received in one category can be a refund.');
    }
    if ((await tx.$count(billEvent, eq(billEvent.transactionId, id))) > 0) {
      throw new CoreError('conflict', 'This was expected income. Undo that under Bills and SIPs first.');
    }
    requireRoom(income.worth ?? income.amount, expense.left);
    await redirect(tx, id, { type: 'expense', targetId: expense.categoryId });
    await tx
      .update(ledgerTransaction)
      .set({ refundOf: expenseId, needsReview: false })
      .where(eq(ledgerTransaction.id, id));
    await audit(tx, actor, { action: 'transaction.refund', spaceId: expense.spaceId, subjectId: id });
  });
}

/** Makes a refund ordinary income again. */
export async function unlinkRefund(db: Database, actor: Actor, id: string): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    const missing = () => new CoreError('missing', 'Transaction not found.');
    const [found] = await tx.select().from(ledgerTransaction).where(eq(ledgerTransaction.id, id)).for('update');
    if (!found || found.voidedAt || found.type !== 'expense') throw missing();
    await requireRole(tx, actor, found.spaceId, 'editor').catch(() => {
      throw missing();
    });
    const [main] = await tx
      .select({ amount: posting.amount })
      .from(posting)
      .where(and(eq(posting.transactionId, id), eq(posting.position, 0)));
    if (main!.amount < 0) throw new CoreError('invalid', 'This is not a refund.');
    const [other] = await tx
      .select({ id: ledgerAccount.id })
      .from(ledgerAccount)
      .where(and(eq(ledgerAccount.spaceId, found.spaceId), eq(ledgerAccount.standardName, FALLBACKS.income)));
    await redirect(tx, id, { type: 'income', targetId: other!.id });
    await tx.update(ledgerTransaction).set({ refundOf: null }).where(eq(ledgerTransaction.id, id));
    await audit(tx, actor, { action: 'transaction.unrefund', spaceId: found.spaceId, subjectId: id });
  });
}
