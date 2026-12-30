import { beforeAll, describe, expect, it } from 'vitest';
import type { Actor } from '@/core/actor';
import { createAsset, listAssets } from '@/core/assets';
import { updateEntry } from '@/core/edit';
import { createBill, payBill } from '@/core/bills';
import { transactionQuery } from '@/http/input';
import { listHistory } from '@/core/history';
import { addEntry, getTransaction, listTransactions } from '@/core/ledger';
import { listLoanPayments, setLoanPayment } from '@/core/loans';
import { addTransaction } from '@/core/moves';
import type { Database } from '@/db/client';
import { createAdmin, createDatabase, createMember, openAccount, privateSpace } from './helpers';

const EMI = 42_000_00;

describe('payments for a loan', () => {
  let db: Database;
  let actor: Actor;
  let other: Actor;
  let bank: string;
  let loan: string;
  beforeAll(async () => {
    ({ db } = await createDatabase());
    const admin = await createAdmin(db);
    actor = await createMember(db, admin, 'asha');
    other = await createMember(db, admin, 'bala');
    const spaceId = await privateSpace(db, actor);
    bank = await openAccount(db, actor, spaceId, 'HDFC', 50_00_000_00);
    ({ accountId: loan } = await createAsset(db, actor, {
      target: { spaceId, name: 'Home loan', holder: null },
      kind: 'home_loan',
      date: '2026-12-01',
      value: 30_00_000_00,
      invested: null,
      maturesOn: null,
      maturityValue: null,
      provider: 'SBI',
      rate: 850,
      monthly: EMI,
    }));
  });
  const owed = async () => -(await listAssets(db, actor, 'all')).find(item => item.accountId === loan)!.value;
  const spend = (amount: number, description: string) =>
    addEntry(db, actor, {
      type: 'expense',
      accountId: bank,
      category: 'Home',
      amount,
      date: '2026-12-10',
      description,
    });
  const move = (amount: number, more = {}) =>
    addTransaction(db, actor, {
      type: 'transfer',
      accountId: bank,
      toAccountId: loan,
      amount,
      date: '2026-12-11',
      description: 'Paid',
      ...more,
    });
  const kindOf = async (id: string) => (await getTransaction(db, actor, id)).loanPayment;

  it('knows an EMI by its amount, and asks about anything else', async () => {
    expect(await kindOf(await move(EMI))).toEqual({ accountId: loan, kind: 'emi' });
    const unknown = await move(1_000_00);
    expect(await kindOf(unknown)).toEqual({ accountId: loan, kind: null });
    await setLoanPayment(db, actor, unknown, { loanId: loan, kind: 'prepayment' });
    expect(await kindOf(unknown)).toEqual({ accountId: loan, kind: 'prepayment' });
    const { rows } = await listHistory(db, actor, { space: 'all', subject: unknown });
    expect(rows[0]!.changes).toMatchObject([{ field: 'loanPayment', from: null, to: 'prepayment' }]);
    await setLoanPayment(db, actor, unknown, { loanId: loan, kind: null });
    expect(await kindOf(unknown)).toEqual({ accountId: loan, kind: null });
  });

  it('keeps an EMI as spending, and moves a prepayment into the loan', async () => {
    const before = await owed();
    const emi = await spend(41_000_00, 'EMI by bank');
    await setLoanPayment(db, actor, emi, { loanId: loan, kind: 'emi' });
    expect(await getTransaction(db, actor, emi)).toMatchObject({
      type: 'expense',
      loanPayment: { accountId: loan, kind: 'emi' },
    });
    expect(await owed()).toBe(before);
    await setLoanPayment(db, actor, emi, { loanId: loan, kind: 'prepayment' });
    expect(await getTransaction(db, actor, emi)).toMatchObject({
      type: 'transfer',
      targetId: loan,
      loanPayment: { accountId: loan, kind: 'prepayment' },
    });
    expect(await owed()).toBe(before - 41_000_00);
  });

  it('lists them all, and forgets what no longer goes to the loan', async () => {
    const id = await move(2_00_000_00, { loanPayment: 'prepayment' });
    const listed = async () => (await listLoanPayments(db, actor, loan)).find(item => item.id === id);
    expect(await listed()).toMatchObject({ amount: 2_00_000_00, kind: 'prepayment', canEdit: true });
    await updateEntry(db, actor, id, {
      type: 'expense',
      accountId: bank,
      category: 'Home',
      amount: 2_00_000_00,
      date: '2026-12-11',
      description: 'Not the loan',
    });
    expect(await listed()).toBeUndefined();
    expect(await kindOf(id)).toBeNull();
  });

  it('knows whose EMI a bill paid, and shows it with the loan', async () => {
    const id = await createBill(db, actor, {
      name: 'Home loan EMI',
      kind: 'emi',
      amount: EMI,
      accountId: bank,
      category: 'Home',
      frequency: 'monthly',
      nextDue: '2026-12-05',
      endDate: null,
      remindDaysBefore: 3,
      responsibleId: null,
    });
    const before = await owed();
    await payBill(db, actor, id, { dueDate: '2026-12-05', amount: EMI, date: '2026-12-05', accountId: bank });
    const { rows } = await listTransactions(db, actor, {
      ...transactionQuery.parse({ search: 'Home loan EMI' }),
      account: [loan],
    });
    expect(rows).toMatchObject([{ type: 'expense', loanPayment: { accountId: loan, kind: 'emi' } }]);
    expect(await owed()).toBe(before);
  });

  it('refuses what is no payment for a loan, and what belongs to someone else', async () => {
    const lunch = await spend(300_00, 'Lunch');
    await expect(setLoanPayment(db, actor, lunch, { loanId: bank, kind: 'emi' })).rejects.toThrow(/Loan not found/);
    await expect(setLoanPayment(db, other, lunch, { loanId: loan, kind: 'emi' })).rejects.toMatchObject({
      kind: 'missing',
    });
    await expect(listLoanPayments(db, other, loan)).rejects.toMatchObject({ kind: 'missing' });
    const salary = await addEntry(db, actor, {
      type: 'income',
      accountId: bank,
      category: 'Salary',
      amount: 5_00,
      date: '2026-12-10',
      description: 'Pay',
    });
    await expect(setLoanPayment(db, actor, salary, { loanId: loan, kind: 'emi' })).rejects.toThrow(/no payment/);
  });
});
