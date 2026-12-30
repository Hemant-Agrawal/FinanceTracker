import type { LoanPaymentKind, Paise, Transaction as TransactionRow } from '@richebutler/contract';
import { and, eq, inArray, isNull } from 'drizzle-orm';
import { CoreError } from '@/core/errors';
import type { Queryable, Transaction } from '@/db/client';
import { asset, ledgerAccount, ledgerTransaction, loanPayment } from '@/db/schema';

/** Nobody has to say it for each EMI: a payment of exactly that amount is one. */
export const guessKind = (amount: Paise, emi: Paise | null): LoanPaymentKind | null =>
  emi !== null && Math.abs(amount) === emi ? 'emi' : null;

export async function writeLoanPayment(
  tx: Transaction,
  transactionId: string,
  accountId: string,
  kind: LoanPaymentKind
): Promise<void> {
  const [found] = await tx
    .select({ kind: ledgerAccount.kind })
    .from(ledgerAccount)
    .where(eq(ledgerAccount.id, accountId));
  if (found?.kind !== 'loan')
    throw new CoreError('invalid', 'Only a payment into a loan can be an EMI or a prepayment.');
  await tx
    .insert(loanPayment)
    .values({ transactionId, accountId, kind })
    .onConflictDoUpdate({ target: loanPayment.transactionId, set: { accountId, kind } });
}

/** After a change: what was said about a loan only stays while the money still goes there. */
export async function followLoanPayment(
  tx: Transaction,
  id: string,
  { type, toAccountId, loanPayment: kind }: { type: string; toAccountId?: string; loanPayment?: LoanPaymentKind }
): Promise<void> {
  if (type === 'transfer' && toAccountId && kind) return writeLoanPayment(tx, id, toAccountId, kind);
  const [found] = await tx.select().from(loanPayment).where(eq(loanPayment.transactionId, id));
  if (!found) return;
  const stays = type === 'transfer' ? found.accountId === toAccountId : type === 'expense' && found.kind === 'emi';
  if (!stays) await tx.delete(loanPayment).where(eq(loanPayment.transactionId, id));
}

/** Which of these rows paid a loan, and as what. */
export async function loanPaymentsOf(
  db: Queryable,
  rows: Pick<TransactionRow, 'id' | 'type' | 'targetId' | 'amount'>[]
): Promise<Map<string, NonNullable<TransactionRow['loanPayment']>>> {
  const found = new Map<string, NonNullable<TransactionRow['loanPayment']>>();
  const paid = rows.filter(row => row.type === 'transfer' || row.type === 'expense');
  if (paid.length === 0) return found;
  const moved = paid.filter(row => row.type === 'transfer');
  if (moved.length > 0) {
    const targets = [...new Set(moved.map(row => row.targetId))];
    const loans = await db
      .select({ id: ledgerAccount.id, emi: asset.monthly })
      .from(ledgerAccount)
      .leftJoin(asset, eq(asset.accountId, ledgerAccount.id))
      .where(and(inArray(ledgerAccount.id, targets), eq(ledgerAccount.kind, 'loan')));
    for (const row of moved) {
      const loan = loans.find(item => item.id === row.targetId);
      if (loan) found.set(row.id, { accountId: loan.id, kind: guessKind(row.amount, loan.emi) });
    }
  }
  const ids = paid.map(row => row.id);
  const said = await db.select().from(loanPayment).where(inArray(loanPayment.transactionId, ids));
  for (const { transactionId, accountId, kind } of said) found.set(transactionId, { accountId, kind });
  return found;
}

/** An EMI paid through its bill belongs to the loan with that EMI. Two such loans cannot be told apart. */
export async function linkEmi(tx: Transaction, spaceId: string, transactionId: string, emi: Paise): Promise<void> {
  const loans = await tx
    .select({ id: ledgerAccount.id })
    .from(ledgerAccount)
    .innerJoin(asset, eq(asset.accountId, ledgerAccount.id))
    .where(
      and(
        eq(ledgerAccount.spaceId, spaceId),
        eq(ledgerAccount.kind, 'loan'),
        eq(asset.monthly, emi),
        isNull(asset.closedOn)
      )
    );
  const spent = and(eq(ledgerTransaction.id, transactionId), eq(ledgerTransaction.type, 'expense'));
  if (loans.length !== 1 || (await tx.$count(ledgerTransaction, spent)) === 0) return;
  await tx.insert(loanPayment).values({ transactionId, accountId: loans[0]!.id, kind: 'emi' }).onConflictDoNothing();
}
