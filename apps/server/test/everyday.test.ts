import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Actor } from '@/core/actor';
import { createBill, payBill } from '@/core/bills';
import { listBudgets, setBudget } from '@/core/budgets';
import { explained } from '@/core/errors';
import { getEntry, updateEntry } from '@/core/edit';
import { exportTransactions } from '@/core/export';
import { previewImport, runImport, undoImport } from '@/core/imports';
import {
  addEntry,
  createAccount,
  getTransaction,
  listAccounts,
  listTransactions,
  setDeleted,
  type NewEntry,
} from '@/core/ledger';
import { addForFamily, shareWithFamily } from '@/core/moves';
import { balanceAt, lockAccount, unlockAccount } from '@/core/reconcile';
import { addRefund, linkRefund, unlinkRefund } from '@/core/refunds';
import { report } from '@/core/report';
import { confirmAll, confirmReview, countReview } from '@/core/review';
import { addRule, applyRule, listRules, matchRule, removeRule } from '@/core/rules';
import { addMember, createFamilySpace } from '@/core/spaces';
import { getToday } from '@/core/today';
import type { Database } from '@/db/client';
import { newId } from '@/db/ids';
import { ledgerTransaction } from '@/db/schema';
import { createAdmin, createDatabase, createMember, openAccount, privateSpace } from './helpers';

let db: Database;
let admin: Actor;

beforeAll(async () => {
  ({ db } = await createDatabase());
  admin = await createAdmin(db);
});

const DAY = '2026-12-10';
const MONTH = { from: '2026-12-01', to: '2026-12-31' };

async function person(name: string) {
  const actor = await createMember(db, admin, name);
  const spaceId = await privateSpace(db, actor);
  const bank = await openAccount(db, actor, spaceId, 'Bank', 1_00_000_00);
  const spend = (amount: number, category: string, more: Partial<NewEntry> = {}) =>
    addEntry(db, actor, {
      type: 'expense',
      accountId: bank,
      amount,
      category,
      date: DAY,
      description: 'Shop',
      ...more,
    });
  const list = async (more: object = {}) => {
    const usual = {
      space: spaceId,
      search: '',
      type: 'all',
      sort: 'date',
      direction: 'desc',
      page: 1,
      pageSize: 100,
    } as const;
    return (await listTransactions(db, actor, { ...usual, ...more })).rows;
  };
  const row = async (id: string) => (await list()).find(item => item.id === id)!;
  const totals = async (type: 'expense' | 'income' = 'expense') =>
    Object.fromEntries(
      (await report(db, actor, { space: spaceId, ...MONTH, groupBy: 'category' }))
        .filter(item => item.type === type)
        .map(item => [item.group, item.total])
    );
  const balance = async (id = bank) => (await listAccounts(db, actor, spaceId)).find(item => item.id === id)!.balance;
  return { actor, spaceId, bank, spend, list, row, totals, balance };
}

const refusal = async (run: Promise<unknown>): Promise<string> => {
  try {
    await run;
    return 'nothing was refused';
  } catch (error) {
    return (explained(error) as Error).message;
  }
};

describe('a payment over several categories', () => {
  const parts = [
    { category: 'Groceries', amount: 300_00 },
    { category: 'Shopping', amount: 700_00 },
  ];

  it('counts each part where it belongs, everywhere', async () => {
    const { actor, spaceId, spend, row, totals, balance, list } = await person('asha');
    await setBudget(db, actor, { spaceId, category: 'Groceries', amount: 1000_00 });
    const id = await spend(1000_00, '', { category: undefined, parts });
    expect(await totals()).toEqual({ Shopping: 700_00, Groceries: 300_00 });
    expect(await balance()).toBe(99_000_00);
    expect(await row(id)).toMatchObject({ category: 'Shopping', amount: -1000_00, parts: [parts[1], parts[0]] });
    expect((await listBudgets(db, actor, spaceId, DAY))[0]!.spent).toBe(300_00);
    expect((await getToday(db, actor, spaceId, DAY)).spent).toBe(1000_00);
    // Found through either category, but only once.
    expect((await list({ category: ['Groceries'] })).map(item => item.id)).toEqual([id]);
    expect((await list({ search: 'shopping' })).map(item => item.id)).toEqual([id]);
    expect(await exportTransactions(db, actor)).toContain('Shopping 700.00; Groceries 300.00');
  });

  it('can be changed, put back to one category, and put back again', async () => {
    const { actor, spend, row, totals } = await person('bina');
    const id = await spend(1000_00, '', { category: undefined, parts });
    const before = await getEntry(db, actor, id);
    expect(before.parts).toEqual([parts[1], parts[0]]);
    await updateEntry(db, actor, id, { ...before, parts: undefined, category: 'Fuel' });
    expect(await row(id)).toMatchObject({ category: 'Fuel', parts: null });
    await updateEntry(db, actor, id, before);
    expect(await totals()).toEqual({ Shopping: 700_00, Groceries: 300_00 });
  });

  it('must add up, and cannot be shared as it is', async () => {
    const { actor, spend } = await person('chitra');
    const wrong = (list: typeof parts) => refusal(spend(1000_00, '', { category: undefined, parts: list }));
    expect(await wrong([parts[0]!, { category: 'Fun', amount: 1 }])).toContain('add up');
    expect(await wrong([parts[0]!])).toContain('at least two');
    expect(await wrong([parts[0]!, { category: 'Groceries', amount: 700_00 }])).toContain('only once');
    expect(await wrong([parts[0]!, { category: 'Nothing', amount: 700_00 }])).toContain('from the list');
    const id = await spend(1000_00, '', { category: undefined, parts });
    const family = await createFamilySpace(db, actor, 'Home');
    expect(await refusal(shareWithFamily(db, actor, id, family.id))).toContain('several categories');
  });
});

describe('sending the same entry twice', () => {
  it('adds it once, also for a family, and never answers for someone else', async () => {
    const one = await person('dev');
    const two = await person('esha');
    const id = newId();
    expect(await one.spend(50_00, 'Fun', { id })).toBe(id);
    expect(await one.spend(50_00, 'Fun', { id })).toBe(id);
    expect(await one.balance()).toBe(99_950_00);
    expect(await refusal(two.spend(50_00, 'Fun', { id }))).toContain('could not be saved');

    const family = await createFamilySpace(db, one.actor, 'Home');
    const entry = {
      id: newId(),
      type: 'expense' as const,
      accountId: one.bank,
      amount: 10_00,
      category: 'Fun',
      date: DAY,
      description: 'Park',
    };
    await Promise.all([1, 2, 3].map(() => addForFamily(db, one.actor, family.id, entry)));
    expect(await one.balance()).toBe(99_940_00);
  });
});

describe('money that comes back', () => {
  it('lowers what was spent and is no income', async () => {
    const { actor, bank, spend, row, totals, balance } = await person('farah');
    const id = await spend(1000_00, 'Shopping');
    const { id: back } = await addRefund(db, actor, id, { amount: 400_00, date: '2026-12-12', accountId: bank });
    expect(await totals()).toEqual({ Shopping: 600_00 });
    expect(await totals('income')).toEqual({});
    expect(await balance()).toBe(99_400_00);
    expect(await row(id)).toMatchObject({ refunded: 400_00, refundOf: null });
    expect(await row(back)).toMatchObject({
      amount: 400_00,
      type: 'expense',
      refundOf: { id, description: 'Shop', amount: -1000_00 },
    });
    const more = (amount: number, date = '2026-12-13') => addRefund(db, actor, id, { amount, date, accountId: bank });
    expect(await refusal(more(600_01))).toContain('More cannot come back');
    expect(await refusal(more(1, '2026-12-01'))).toContain('before it was spent');
    expect(await refusal(setDeleted(db, actor, id, true))).toContain('Delete the refund first');
    await setDeleted(db, actor, back, true);
    expect(await totals()).toEqual({ Shopping: 1000_00 });
    await setDeleted(db, actor, id, true);
  });

  it('can be linked when the bank already listed it, and taken back', async () => {
    const { actor, bank, spend, totals, row } = await person('gita');
    const id = await spend(1000_00, 'Shopping');
    const got = await addEntry(db, actor, {
      type: 'income',
      accountId: bank,
      amount: 1000_00,
      category: 'Other income',
      date: '2026-12-14',
      description: 'AMAZON',
    });
    await linkRefund(db, actor, got, id);
    expect(await totals()).toEqual({ Shopping: 0 });
    expect(await totals('income')).toEqual({});
    await unlinkRefund(db, actor, got);
    expect(await totals('income')).toEqual({ 'Other income': 1000_00 });
    expect(await row(got)).toMatchObject({ type: 'income', refundOf: null, category: 'Other income' });
    expect(await refusal(unlinkRefund(db, actor, id))).toContain('not a refund');
    const stranger = await person('hari');
    expect(await refusal(linkRefund(db, stranger.actor, got, id))).toContain('not found');
  });
});

describe('a balance that was checked against the bank', () => {
  it('needs both to agree, and then cannot change any more', async () => {
    const { actor, bank, spaceId, spend, balance } = await person('isha');
    const id = await spend(500_00, 'Fuel');
    const late = await spend(50_00, 'Fun', { date: '2026-12-20' });
    expect(await balanceAt(db, actor, bank, '2026-12-15')).toEqual({ date: '2026-12-15', balance: 99_500_00 });
    const lock = (amount: number) => lockAccount(db, actor, bank, { date: '2026-12-15', balance: amount });
    expect(await refusal(lock(99_400_00))).toContain('do not agree');
    await lock(99_500_00);
    expect((await listAccounts(db, actor, spaceId))[0]!.lockedUntil).toBe('2026-12-15');

    const locked = 'already checked against the bank';
    const entry = await getEntry(db, actor, id);
    expect(await refusal(spend(1, 'Fun'))).toContain(locked);
    expect(await refusal(setDeleted(db, actor, id, true))).toContain(locked);
    expect(await refusal(updateEntry(db, actor, id, { ...entry, amount: 1 }))).toContain(locked);
    expect(await refusal(updateEntry(db, actor, id, { ...entry, date: '2026-12-18' }))).toContain(locked);
    expect(await refusal(updateEntry(db, actor, late, { ...entry, date: '2026-12-14' }))).toContain(locked);
    // What does not change the balance is fine, and so is everything after that day.
    await updateEntry(db, actor, id, { ...entry, category: 'Travel', description: 'Train' });
    await updateEntry(db, actor, id, { ...entry, date: '2026-12-02' });
    await spend(10_00, 'Fun', { date: '2026-12-16' });
    await setDeleted(db, actor, late, true);
    expect(await balance()).toBe(99_490_00);

    await unlockAccount(db, actor, bank);
    await setDeleted(db, actor, id, true);
  });

  it('holds for transfers and statements too, but lets older rows in that leave it alone', async () => {
    const { actor, bank, spaceId } = await person('jai');
    const cash = await createAccount(db, actor, {
      spaceId,
      name: 'Wallet',
      kind: 'cash',
      holder: null,
      openingBalance: 0,
      date: '2026-12-01',
    });
    await lockAccount(db, actor, bank, { date: '2026-12-15', balance: 1_00_000_00 });
    const move = { type: 'transfer' as const, amount: 1, date: DAY, description: 'ATM' };
    expect(await refusal(addEntry(db, actor, { ...move, accountId: cash, toAccountId: bank }))).toContain('checked');
    const text = 'Date,Description,Amount\n28/11/2026,OLD SHOP,-20.00\n';
    const preview = await previewImport(db, actor, { accountId: bank, text });
    const input = {
      accountId: bank,
      text,
      mapping: preview.mapping,
      fileName: 'a.csv',
      choices: [{ line: preview.rows[0]!.line, action: 'add' as const, target: preview.rows[0]!.suggestion }],
    };
    expect(await refusal(runImport(db, actor, { ...input, keepBalance: false }))).toContain('checked');
    const { batchId } = await runImport(db, actor, { ...input, keepBalance: true });
    await undoImport(db, actor, batchId);
  });

  it('is checked once for many rows, so large changes stay quick', async () => {
    const { actor, bank } = await person('kavi');
    const rows = Array.from({ length: 1500 }, (_, n) => `05/12/2026,SHOP ${n},-1.00`);
    const text = ['Date,Description,Amount', ...rows].join('\n');
    const preview = await previewImport(db, actor, { accountId: bank, text });
    const choices = preview.rows.map(row => ({ line: row.line, action: 'add' as const, target: row.suggestion }));
    const input = { accountId: bank, text, mapping: preview.mapping, fileName: 'a.csv', keepBalance: false, choices };
    await runImport(db, actor, input);
    await lockAccount(db, actor, bank, { date: '2026-12-15', balance: 98_500_00 });
    const started = performance.now();
    await confirmAll(db, actor, 'all');
    await db.transaction(async tx => {
      await tx
        .update(ledgerTransaction)
        .set({ date: '2026-12-06' })
        .where(eq(ledgerTransaction.createdBy, actor.userId));
    });
    expect(performance.now() - started).toBeLessThan(3000);
  });

  it('is only for people who may change the account', async () => {
    const { actor, bank } = await person('leela');
    const stranger = await person('mohan');
    expect(await refusal(balanceAt(db, stranger.actor, bank, DAY))).toContain('not found');
    expect(await refusal(unlockAccount(db, stranger.actor, bank))).toContain('not found');
    expect(await refusal(lockAccount(db, { ...actor, via: 'ai' }, bank, { date: DAY, balance: 0 }))).toContain('AI');
  });
});

describe('rules', () => {
  it('sort statements, and the more exact one wins', async () => {
    const { actor, bank, spaceId, list } = await person('nisha');
    const add = (text: string, category: string, rename: string | null = null) =>
      addRule(db, actor, { spaceId, kind: 'expense', text, category, rename });
    await add('blinkit', 'Home');
    await add('amazon', 'Shopping');
    await add('Amazon  Prime', 'Fun', 'Prime');
    const text = [
      'Date,Description,Amount',
      '02/12/2026,UPI/BLINKIT/1,-450.00',
      '03/12/2026,AMAZON PRIME VIDEO IN,-299.00',
      '04/12/2026,AMAZON RETAIL,-99.00',
      '05/12/2026,WHO KNOWS,-10.00',
      '06/12/2026,AMAZON REFUND,99.00',
    ].join('\n');
    const { rows, mapping } = await previewImport(db, actor, { accountId: bank, text });
    expect(rows.map(row => [row.suggestion, row.byRule, row.isSure])).toEqual([
      [{ category: 'Home' }, true, true],
      [{ category: 'Fun' }, true, true],
      [{ category: 'Shopping' }, true, true],
      [{ category: 'Other spending' }, false, false],
      // Money in is another matter.
      [{ category: 'Other income' }, false, false],
    ]);
    expect(rows[1]!.description).toBe('Prime');
    const choices = rows.map(row => ({
      line: row.line,
      action: 'add' as const,
      target: row.suggestion,
      unsure: !row.isSure,
    }));
    await runImport(db, actor, { accountId: bank, text, mapping, fileName: 'a.csv', keepBalance: false, choices });
    expect((await list({ search: 'prime' }))[0]).toMatchObject({ description: 'Prime', needsReview: false });
    expect((await list({ review: true })).map(row => row.bankText).sort()).toEqual(['AMAZON REFUND', 'WHO KNOWS']);
    expect(await countReview(db, actor)).toBe(2);
  });

  it('can sort what is already there, after saying how much that is', async () => {
    const { actor, spaceId, spend, totals, list } = await person('om');
    for (let i = 0; i < 3; i++) await spend(10_00, 'Other spending', { description: `Chai point ${i}` });
    await spend(20_00, 'Other spending', { description: 'Chai point big order' });
    await spend(30_00, '', {
      category: undefined,
      description: 'Chai point party',
      parts: [
        { category: 'Fun', amount: 10_00 },
        { category: 'Groceries', amount: 20_00 },
      ],
    });
    const { id } = await addRule(db, actor, {
      spaceId,
      kind: 'expense',
      text: 'chai point',
      category: 'Eating out',
      rename: null,
    });
    await addRule(db, actor, { spaceId, kind: 'expense', text: 'chai point big', category: 'Fun', rename: null });
    expect(await applyRule(db, actor, id, true)).toEqual({ count: 3 });
    expect((await totals())['Eating out']).toBeUndefined();
    expect(await applyRule(db, actor, id, false)).toEqual({ count: 3 });
    expect(await totals()).toEqual({ 'Eating out': 30_00, 'Other spending': 20_00, Groceries: 20_00, Fun: 10_00 });
    expect(await applyRule(db, actor, id, false)).toEqual({ count: 0 });
    expect(await list({ category: ['Eating out'] })).toHaveLength(3);
  });

  it('are replaced and removed, and belong to their space', async () => {
    const { actor, spaceId } = await person('pia');
    const input = { spaceId, kind: 'expense' as const, text: 'Uber', category: 'Travel', rename: null };
    const first = await addRule(db, actor, input);
    const second = await addRule(db, actor, { ...input, text: ' uber ', category: 'Fun' });
    expect(second.id).toBe(first.id);
    const rules = await listRules(db, actor, spaceId);
    expect(rules).toMatchObject([{ category: 'Fun', text: 'uber' }]);
    expect(matchRule(rules, 'expense', 'UPI-UBER INDIA')?.category).toBe('Fun');
    expect(matchRule(rules, 'income', 'UPI-UBER INDIA')).toBeNull();
    const stranger = await person('quasar');
    expect(await refusal(removeRule(db, stranger.actor, first.id))).toBe('Rule not found.');
    expect(await refusal(applyRule(db, stranger.actor, first.id, false))).toBe('Rule not found.');
    expect(await refusal(addRule(db, actor, { ...input, text: 'u' }))).toContain('two letters');
    const family = await createFamilySpace(db, actor, 'Home');
    await db.transaction(tx => addMember(tx, family.id, stranger.actor.userId, 'viewer'));
    expect(await refusal(addRule(db, stranger.actor, { ...input, spaceId: family.id }))).toContain('editors');
    await removeRule(db, actor, first.id);
    expect(await listRules(db, actor, spaceId)).toEqual([]);
  });
});

describe('the review list', () => {
  it('takes an answer, and can make a rule of it', async () => {
    const { actor, spaceId, spend, row } = await person('ravi');
    const id = await spend(10_00, 'Other spending', { description: 'Kumar Stores' });
    const other = await spend(20_00, 'Other spending', { description: 'Someone' });
    await db.update(ledgerTransaction).set({ needsReview: true }).where(eq(ledgerTransaction.createdBy, actor.userId));
    // The opening balance too, which nobody would have to look at.
    await confirmReview(db, actor, id, { category: 'Groceries', always: 'kumar' });
    expect(await row(id)).toMatchObject({ category: 'Groceries', needsReview: false });
    expect(await listRules(db, actor, spaceId)).toMatchObject([{ text: 'kumar', category: 'Groceries', rename: null }]);
    expect((await row(other)).needsReview).toBe(true);
    await confirmAll(db, actor, 'all');
    expect(await countReview(db, actor)).toBe(0);
  });
});

describe('expected income', () => {
  it('is received, not paid, and is nothing to set aside', async () => {
    const { actor, bank, balance, totals } = await person('sita');
    const id = await createBill(db, actor, {
      name: 'Salary',
      kind: 'income',
      amount: 50_000_00,
      accountId: bank,
      category: 'Salary',
      frequency: 'monthly',
      nextDue: '2026-12-31',
      endDate: null,
      remindDaysBefore: 3,
      responsibleId: null,
    });
    expect(await getToday(db, actor, 'all', '2026-12-28')).toMatchObject({ stillDue: 0, dues: [] });
    await payBill(db, actor, id, { dueDate: '2026-12-31', amount: 51_000_00, date: '2026-12-30', accountId: bank });
    expect(await balance()).toBe(1_51_000_00);
    expect(await totals('income')).toEqual({ Salary: 51_000_00 });
  });
});

describe('narrowing down the list', () => {
  it('takes several of a kind, and everything together', async () => {
    const { actor, spaceId, bank, spend, list } = await person('ira');
    const card = await openAccount(db, actor, spaceId, 'Card', 0);
    const names = async (more: object) => (await list({ type: 'expense', ...more })).map(row => row.description).sort();
    const tea = await spend(20_00, 'Eating out', { description: 'Tea', tags: ['Work'] });
    await spend(900_00, 'Groceries', { description: 'Shop', accountId: card });
    const shoes = await spend(4000_00, 'Shopping', { description: 'Shoes', tags: ['Trip'] });
    await addRefund(db, actor, shoes, { amount: 500_00, date: DAY, accountId: bank });
    await db.update(ledgerTransaction).set({ needsReview: true }).where(eq(ledgerTransaction.id, tea));

    expect(await names({ category: ['Eating out', 'Groceries'] })).toEqual(['Shop', 'Tea']);
    expect(await names({ account: [card] })).toEqual(['Shop']);
    expect(await names({ account: [card, bank] })).toHaveLength(4);
    expect(await names({ min: 20_00, max: 900_00 })).toHaveLength(3);
    expect(await names({ min: 900_01 })).toEqual(['Shoes']);
    expect(await names({ max: 0 })).toEqual([]);
    expect(await names({ tag: ['work', 'trip'] })).toEqual(['Shoes', 'Tea']);
    expect(await names({ only: ['refund'] })).toHaveLength(2);
    expect(await names({ only: ['refund', 'review'] })).toHaveLength(3);
    expect(await names({ only: ['split', 'files'] })).toEqual([]);
    expect(await names({ only: ['refund'], account: [card] })).toEqual([]);
    expect(await names({ category: [], account: [], only: [] })).toHaveLength(4);
  });

  it('finds what was paid for a family, and says who shares it', async () => {
    const { actor, bank, spend, list, row } = await person('jaya');
    const other = await createMember(db, admin, 'kabir');
    const family = await createFamilySpace(db, actor, 'Nest');
    await db.transaction(tx => addMember(tx, family.id, other.userId, 'viewer'));
    const own = await spend(50_00, 'Fun');
    const paid = { type: 'expense' as const, accountId: bank, amount: 10_00, category: 'Fun', date: DAY };
    await addForFamily(db, actor, family.id, { ...paid, description: 'Park' });
    const [mine] = await list({ only: ['family'] });
    expect(mine).toMatchObject({ description: 'Park', type: 'transfer', people: ['jaya', 'kabir'] });
    expect((await row(own)).people).toEqual(['jaya']);
    expect(await list({ space: 'all', only: ['family'] })).toHaveLength(2);
    // A program that only knows the private space.
    const key = { ...actor, spaces: [mine!.spaceId] };
    expect((await getTransaction(db, key, mine!.id)).people).toEqual(['jaya']);
    expect(await refusal(getTransaction(db, other, mine!.id))).toContain('not found');
  });
});
