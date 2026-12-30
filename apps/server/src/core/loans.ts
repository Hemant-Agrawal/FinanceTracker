import type {
  Day,
  LoanPayment,
  LoanPaymentKind,
  LoansPage,
  LoanStep,
  Prepayment,
  PrepaymentAnswer,
  SpaceFilter,
} from '@richebutler/contract';
import { and, asc, desc, eq, gt, inArray, isNull, or } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { isLoan } from '@/core/asset-kinds';
import { listAssets } from '@/core/assets';
import { CoreError } from '@/core/errors';
import { requireFeature } from '@/core/features';
import { spareMoney } from '@/core/forecast';
import { getEntry, updateEntry } from '@/core/edit';
import { guessKind, writeLoanPayment } from '@/core/loan-payments';
import { pictureOf } from '@/core/picture';
import { canEdit, requireRole } from '@/core/spaces';
import { payOff, prepay, stepsOf } from '@/core/loan-math';
import { addMonths } from '@/core/schedule';
import type { Database, Queryable } from '@/db/client';
import { asset, assetValue, ledgerAccount, ledgerTransaction, loanPayment, posting, spaceMember } from '@/db/schema';

/** Every open loan with what it still costs, the dearest first, because extra money saves most there. */
export async function listLoans(db: Queryable, actor: Actor, filter: SpaceFilter, today: Day): Promise<LoansPage> {
  await requireFeature(db, 'investments');
  const open = (await listAssets(db, actor, filter)).filter(
    item => isLoan(item.kind) && !item.closedOn && item.value < 0
  );
  const ids = open.map(item => item.accountId);
  const values =
    ids.length === 0
      ? []
      : await db.select().from(assetValue).where(inArray(assetValue.accountId, ids)).orderBy(asc(assetValue.date));
  const loans = open
    .map(({ accountId, name, spaceId, kind, provider, value, valueDate, rate, monthly }) => {
      const owed = -value;
      const first = values.find(row => row.accountId === accountId);
      const plan = rate === null || !monthly ? null : payOff({ owed, rate, emi: monthly });
      return {
        accountId,
        name,
        spaceId,
        kind,
        provider,
        owed,
        valueDate,
        rate,
        emi: monthly,
        plan,
        endsOn: plan && addMonths(today, plan.months),
        start: { amount: first?.value ?? owed, date: first?.date ?? valueDate },
      };
    })
    .sort((a, b) => (b.rate ?? -1) - (a.rate ?? -1) || a.owed - b.owed || a.name.localeCompare(b.name));
  return { loans, spare: loans.length === 0 ? [] : await spareMoney(db, actor, filter, today) };
}

export async function loanSteps(db: Queryable, actor: Actor, accountId: string, today: Day): Promise<LoanStep[]> {
  const loan = (await listLoans(db, actor, 'all', today)).loans.find(item => item.accountId === accountId);
  if (!loan) throw new CoreError('missing', 'Loan not found.');
  return loan.rate === null || !loan.emi ? [] : stepsOf({ owed: loan.owed, rate: loan.rate, emi: loan.emi }, today);
}

/** Months to compare with paying now. */
const LATER = [0, 3, 6, 12, 24];

export async function checkPrepayment(
  db: Queryable,
  actor: Actor,
  accountId: string,
  today: Day,
  input: Prepayment
): Promise<PrepaymentAnswer> {
  const loan = (await listLoans(db, actor, 'all', today)).loans.find(item => item.accountId === accountId);
  if (!loan) throw new CoreError('missing', 'Loan not found.');
  if (loan.rate === null || !loan.emi) throw new CoreError('invalid', 'Enter the rate and the EMI of this loan first.');
  if (!loan.plan) throw new CoreError('invalid', 'The EMI does not cover the interest, so this loan never ends.');
  if (input.once === 0 && input.monthly === 0) throw new CoreError('invalid', 'Enter an amount above zero.');
  if (input.once > loan.owed) throw new CoreError('invalid', 'That is more than you still owe.');
  if (input.afterMonths >= loan.plan.months) throw new CoreError('invalid', 'The loan has ended by then.');
  if (input.keep === 'end' && input.monthly > 0) {
    throw new CoreError('invalid', 'Paying more each month always ends the loan sooner.');
  }
  const own = { owed: loan.owed, rate: loan.rate, emi: loan.emi };
  const result = prepay(own, input)!;
  const months = input.once > 0 ? LATER.filter(month => month < loan.plan!.months) : [];
  return {
    result,
    later: months.map(afterMonths => ({ afterMonths, saved: prepay(own, { ...input, afterMonths })!.saved })),
  };
}

/** Everything paid for a loan, the newest first: what was moved into it, and spending that someone said was its EMI. */
export async function listLoanPayments(db: Queryable, actor: Actor, accountId: string): Promise<LoanPayment[]> {
  await requireFeature(db, 'investments');
  const missing = () => new CoreError('missing', 'Loan not found.');
  const [loan] = await db
    .select({ spaceId: ledgerAccount.spaceId, emi: asset.monthly })
    .from(ledgerAccount)
    .innerJoin(asset, eq(asset.accountId, ledgerAccount.id))
    .where(and(eq(ledgerAccount.id, accountId), eq(ledgerAccount.kind, 'loan')));
  if (!loan) throw missing();
  const { role } = await requireRole(db, actor, loan.spaceId, 'viewer').catch(() => {
    throw missing();
  });
  const main = alias(posting, 'main');
  const movedIn = db
    .select({ id: posting.transactionId })
    .from(posting)
    .where(and(eq(posting.accountId, accountId), gt(posting.amount, 0)));
  const rows = await db
    .select({
      id: ledgerTransaction.id,
      date: ledgerTransaction.date,
      description: ledgerTransaction.description,
      amount: main.amount,
      kind: loanPayment.kind,
    })
    .from(ledgerTransaction)
    .innerJoin(main, and(eq(main.transactionId, ledgerTransaction.id), eq(main.position, 0)))
    .leftJoin(loanPayment, eq(loanPayment.transactionId, ledgerTransaction.id))
    .where(
      and(
        eq(ledgerTransaction.spaceId, loan.spaceId),
        isNull(ledgerTransaction.voidedAt),
        or(
          and(eq(ledgerTransaction.type, 'transfer'), inArray(ledgerTransaction.id, movedIn)),
          eq(loanPayment.accountId, accountId)
        )
      )
    )
    .orderBy(desc(ledgerTransaction.date), desc(ledgerTransaction.createdAt));
  return rows.map(row => ({
    ...row,
    amount: Math.abs(row.amount),
    kind: row.kind ?? guessKind(row.amount, loan.emi),
    canEdit: canEdit(role),
  }));
}

/**
 * Says that a payment was an EMI or a prepayment, or takes that back. Spending that was a prepayment becomes money moved
 * into the loan, because it was no spending: less is owed now.
 */
export async function setLoanPayment(
  db: Database,
  actor: Actor,
  id: string,
  { loanId, kind }: { loanId: string; kind: LoanPaymentKind | null }
): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    await requireFeature(tx, 'investments');
    const [found] = await tx
      .select({ spaceId: ledgerTransaction.spaceId, type: ledgerTransaction.type })
      .from(ledgerTransaction)
      .innerJoin(
        spaceMember,
        and(eq(spaceMember.spaceId, ledgerTransaction.spaceId), eq(spaceMember.userId, actor.userId))
      )
      .where(and(eq(ledgerTransaction.id, id), isNull(ledgerTransaction.voidedAt)))
      .for('update', { of: ledgerTransaction });
    if (!found) throw new CoreError('missing', 'Transaction not found.');
    const { spaceId, type } = found;
    await requireRole(tx, actor, spaceId, 'editor');
    const [loan] = await tx
      .select({ id: ledgerAccount.id })
      .from(ledgerAccount)
      .where(and(eq(ledgerAccount.id, loanId), eq(ledgerAccount.spaceId, spaceId), eq(ledgerAccount.kind, 'loan')));
    if (!loan) throw new CoreError('missing', 'Loan not found.');
    const sides = await tx
      .select({ accountId: posting.accountId, amount: posting.amount, position: posting.position })
      .from(posting)
      .where(eq(posting.transactionId, id));
    const isPaid =
      type === 'transfer'
        ? sides.some(side => side.accountId === loanId && side.amount > 0)
        : type === 'expense' && sides.some(side => side.position === 0 && side.amount < 0);
    if (!isPaid) throw new CoreError('invalid', 'This is no payment for that loan.');

    if (type === 'expense' && kind === 'prepayment') {
      const { accountId, amount, worth, date, description } = await getEntry(tx, actor, id);
      const moved = { type: 'transfer' as const, accountId, toAccountId: loanId, amount, date, description };
      return updateEntry(tx, actor, id, { ...moved, worth, toAmount: worth, loanPayment: kind });
    }
    const before = await pictureOf(tx, 'transaction', spaceId, id);
    if (kind) await writeLoanPayment(tx, id, loanId, kind);
    else await tx.delete(loanPayment).where(eq(loanPayment.transactionId, id));
    const detail = { changed: 'loanPayment' };
    await audit(tx, actor, { action: 'transaction.update', spaceId, subjectId: id, detail, before });
  });
}
