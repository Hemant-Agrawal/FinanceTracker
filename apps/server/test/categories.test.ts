import { beforeAll, describe, expect, it } from 'vitest';
import type { Actor } from '@/core/actor';
import { createBill, setBillRemoved } from '@/core/bills';
import { removeBudget, setBudget } from '@/core/budgets';
import { addCategory, changeCategory, listAllCategories, removeCategory } from '@/core/categories';
import { csvText, decimal, exportEverything, exportTransactions } from '@/core/export';
import { previewImport } from '@/core/imports';
import { addEntry, eachTransaction, listCategories, listTransactions, setDeleted } from '@/core/ledger';
import { addForFamily } from '@/core/moves';
import { periodOf, report, spendingReport } from '@/core/report';
import { addMember, createFamilySpace } from '@/core/spaces';
import type { Database } from '@/db/client';
import { createAdmin, createDatabase, createMember, openAccount, privateSpace } from './helpers';

let db: Database;
let admin: Actor;

beforeAll(async () => {
  ({ db } = await createDatabase());
  admin = await createAdmin(db);
});

async function person(name: string) {
  const actor = await createMember(db, admin, name);
  const spaceId = await privateSpace(db, actor);
  const bank = await openAccount(db, actor, spaceId, 'Bank', 5_00_000_00);
  const idOf = async (category: string) =>
    (await listAllCategories(db, actor, spaceId)).find(item => item.name === category)!.id;
  const spend = (amount: number, category: string, date = '2026-12-10', description = category) =>
    addEntry(db, actor, { type: 'expense', accountId: bank, category, amount, date, description });
  return { actor, spaceId, bank, idOf, spend };
}

describe('own categories', () => {
  it('can be added, renamed and used', async () => {
    const { actor, spaceId, idOf, spend } = await person('asha');
    await addCategory(db, actor, spaceId, { kind: 'expense', name: 'Pets' });
    await spend(500_00, 'Pets');
    await changeCategory(db, actor, spaceId, await idOf('Pets'), { name: 'Dog' });
    expect((await listCategories(db, actor, spaceId)).expense).toContain('Dog');
    const { rows } = await listTransactions(db, actor, {
      space: spaceId,
      search: '',
      type: 'all',
      sort: 'date',
      direction: 'desc',
      page: 1,
      pageSize: 10,
      category: ['Dog'],
    });
    expect(rows.map(row => row.category)).toEqual(['Dog']);
  });

  it('refuses a name that is taken, however it is written', async () => {
    const { actor, spaceId, idOf } = await person('bina');
    await expect(addCategory(db, actor, spaceId, { kind: 'expense', name: 'groceries' })).rejects.toThrow('already');
    await expect(changeCategory(db, actor, spaceId, await idOf('Fuel'), { name: 'TRAVEL' })).rejects.toThrow('already');
    await changeCategory(db, actor, spaceId, await idOf('Fuel'), { name: 'fuel' });
    await addCategory(db, actor, spaceId, { kind: 'income', name: 'Groceries' });
    await changeCategory(db, actor, spaceId, await idOf('Fun'), { hidden: true });
    await expect(addCategory(db, actor, spaceId, { kind: 'expense', name: 'Fun' })).rejects.toThrow('hidden');
  });

  it('is deleted only when nothing was ever in it, and hidden otherwise', async () => {
    const { actor, spaceId, idOf, spend } = await person('chitra');
    await removeCategory(db, actor, spaceId, await idOf('Travel'));
    const id = await spend(100_00, 'Fuel');
    // A deleted transaction can come back, so it still needs its category.
    await setDeleted(db, actor, id, true);
    await expect(removeCategory(db, actor, spaceId, await idOf('Fuel'))).rejects.toThrow('Hide it');
    await changeCategory(db, actor, spaceId, await idOf('Fuel'), { hidden: true });
    expect((await listCategories(db, actor, spaceId)).expense).not.toContain('Fuel');
    await setDeleted(db, actor, id, false);
    expect(
      (await report(db, actor, { space: spaceId, from: '2026-12-01', to: '2026-12-31', groupBy: 'category' }))[0]
    ).toMatchObject({ group: 'Fuel', total: 100_00 });
    await changeCategory(db, actor, spaceId, await idOf('Fuel'), { hidden: false });
    expect((await listCategories(db, actor, spaceId)).expense).toContain('Fuel');
  });

  it('stays while a bill or budget uses it, and the fallback always stays', async () => {
    const { actor, spaceId, bank, idOf } = await person('dev');
    const budget = await setBudget(db, actor, { spaceId, category: 'Fun', amount: 1000_00 });
    await expect(changeCategory(db, actor, spaceId, await idOf('Fun'), { hidden: true })).rejects.toThrow('budget');
    await expect(removeCategory(db, actor, spaceId, await idOf('Fun'))).rejects.toThrow('budget');
    await removeBudget(db, actor, budget.id);
    const billId = await createBill(db, actor, {
      name: 'Films',
      kind: 'subscription',
      amount: 199_00,
      accountId: bank,
      category: 'Fun',
      frequency: 'monthly',
      nextDue: '2027-01-05',
      endDate: null,
      remindDaysBefore: 3,
      responsibleId: null,
    });
    await expect(changeCategory(db, actor, spaceId, await idOf('Fun'), { hidden: true })).rejects.toThrow('bill');
    await setBillRemoved(db, actor, billId, true);
    await changeCategory(db, actor, spaceId, await idOf('Fun'), { hidden: true });

    const other = await idOf('Other spending');
    await expect(removeCategory(db, actor, spaceId, other)).rejects.toThrow('always stays');
    await expect(changeCategory(db, actor, spaceId, other, { hidden: true })).rejects.toThrow('always stays');
    await changeCategory(db, actor, spaceId, other, { name: 'Miscellaneous' });
  });

  it('belongs to its space: viewers, strangers and assistants cannot touch it', async () => {
    const { actor, spaceId, idOf } = await person('esha');
    const stranger = await createMember(db, admin, 'farah');
    const id = await idOf('Fuel');
    await expect(listAllCategories(db, stranger, spaceId)).rejects.toThrow('Space not found');
    await expect(changeCategory(db, stranger, spaceId, id, { name: 'Mine' })).rejects.toThrow('Space not found');
    await expect(addCategory(db, { ...actor, via: 'ai' }, spaceId, { kind: 'expense', name: 'X' })).rejects.toThrow(
      'AI'
    );
    // An id of another space does not work through a space the person may change.
    await expect(changeCategory(db, stranger, await privateSpace(db, stranger), id, { name: 'Mine' })).rejects.toThrow(
      'Category not found'
    );
    const family = await createFamilySpace(db, actor, 'Home');
    await db.transaction(tx => addMember(tx, family.id, stranger.userId, 'viewer'));
    await expect(addCategory(db, stranger, family.id, { kind: 'expense', name: 'X' })).rejects.toThrow('editors');
    // Bank accounts are kept in the same table and must not be reachable this way.
    const bank = await db.query.ledgerAccount.findFirst({
      where: (table, { and, eq: is }) => and(is(table.spaceId, spaceId), is(table.kind, 'bank')),
    });
    await expect(removeCategory(db, actor, spaceId, bank!.id)).rejects.toThrow('Category not found');
  });

  it('is still found under its new name by imports and shared expenses', async () => {
    const { actor, spaceId, bank, idOf } = await person('gita');
    await changeCategory(db, actor, spaceId, await idOf('Groceries'), { name: 'Kirana' });
    await changeCategory(db, actor, spaceId, await idOf('Other spending'), { name: 'Misc' });
    await changeCategory(db, actor, spaceId, await idOf('Fuel'), { hidden: true });
    const text = [
      'Date,Description,Amount',
      '02/12/2026,UPI/BLINKIT/1234,-450.00',
      '03/12/2026,INDIAN OIL PUMP,-900.00',
      '04/12/2026,SOMETHING ELSE,-10.00',
    ].join('\n');
    const { rows } = await previewImport(db, actor, { accountId: bank, text });
    expect(rows.map(row => row.suggestion)).toEqual([
      { category: 'Kirana' },
      { category: 'Misc' },
      { category: 'Misc' },
    ]);

    const family = await createFamilySpace(db, actor, 'Family');
    await addForFamily(db, actor, family.id, {
      type: 'expense',
      accountId: bank,
      category: 'Kirana',
      amount: 100_00,
      date: '2026-12-10',
      description: 'Rice',
    });
    const inFamily = await report(db, actor, {
      space: family.id,
      from: '2026-12-01',
      to: '2026-12-31',
      groupBy: 'category',
    });
    // The family never had a category of that name.
    expect(inFamily.map(row => row.group)).toEqual(['Other spending']);
  });
});

describe('spending report', () => {
  it('knows the financial year', () => {
    expect(periodOf('fy', '2026-03-31')).toEqual({ from: '2025-04-01', to: '2026-03-31' });
    expect(periodOf('fy', '2026-04-01')).toEqual({ from: '2026-04-01', to: '2027-03-31' });
    expect(periodOf('month', '2028-02-10')).toEqual({ from: '2028-02-01', to: '2028-02-29' });
    expect(periodOf('year', '2026-07-01')).toEqual({ from: '2026-01-01', to: '2026-12-31' });
  });

  it('compares a running month with the same days of the one before', async () => {
    const { actor, spaceId, bank, spend } = await person('hari');
    await spend(100_00, 'Fuel', '2026-11-05');
    await spend(900_00, 'Fuel', '2026-11-20');
    await spend(300_00, 'Fuel', '2026-12-05', 'Pump');
    await spend(50_00, 'Fun', '2026-12-06');
    await addEntry(db, actor, {
      type: 'income',
      accountId: bank,
      category: 'Salary',
      amount: 5000_00,
      date: '2026-12-01',
      description: 'Pay',
    });
    const running = await spendingReport(db, actor, {
      space: spaceId,
      period: 'month',
      day: '2026-12-10',
      today: '2026-12-10',
    });
    expect(running).toMatchObject({
      spent: 350_00,
      received: 5000_00,
      before: { from: '2026-11-01', to: '2026-11-10', spent: 100_00 },
      spending: [
        { name: 'Fuel', amount: 300_00, before: 100_00 },
        { name: 'Fun', amount: 50_00, before: 0 },
      ],
      income: [{ name: 'Salary', amount: 5000_00 }],
    });
    expect(running.payees[0]).toEqual({ name: 'Pump', amount: 300_00, count: 1 });
    expect(running.months.map(item => item.month)).toEqual([
      '2026-07',
      '2026-08',
      '2026-09',
      '2026-10',
      '2026-11',
      '2026-12',
    ]);
    expect(running.months.slice(-2).map(item => item.spent)).toEqual([1000_00, 350_00]);

    const past = await spendingReport(db, actor, {
      space: spaceId,
      period: 'month',
      day: '2026-11-10',
      today: '2026-12-10',
    });
    expect(past.before.to).toBe('2026-10-31');
    const year = await spendingReport(db, actor, {
      space: spaceId,
      period: 'fy',
      day: '2026-12-10',
      today: '2026-12-10',
    });
    expect(year.months).toHaveLength(12);
    expect(year.spent).toBe(1350_00);
  });
});

describe('export', () => {
  it('writes amounts exactly and texts safely', () => {
    expect([decimal(5), decimal(-12550), decimal(500, 'JPY'), decimal(-1, 'KWD')]).toEqual([
      '0.05',
      '-125.50',
      '500',
      '-0.001',
    ]);
    expect(csvText('=HYPERLINK("http://x")')).toBe(`"'=HYPERLINK(""http://x"")"`);
    expect(csvText('Tea, two')).toBe('"Tea, two"');
    expect(csvText('चाय')).toBe('चाय');
  });

  it('holds only what the person can see', async () => {
    const one = await person('isha');
    const two = await person('jai');
    await one.spend(100_00, 'Fuel', '2026-12-05', '+91 pump, near home');
    await two.spend(200_00, 'Fuel', '2026-12-05', 'Not hers');
    const csv = await exportTransactions(db, one.actor);
    expect(csv).toContain(`2026-12-05,"'+91 pump, near home",expense,-100.00,-100.00,INR,Bank,Fuel,,,,`);
    expect(csv).not.toContain('Not hers');
    const everything = JSON.stringify(await exportEverything(db, one.actor, '2026-12-26'));
    expect(everything).toContain('+91 pump');
    expect(everything).not.toContain('Not hers');
    expect(everything).not.toContain(two.spaceId);
    await expect(exportTransactions(db, { ...one.actor, via: 'ai' })).rejects.toThrow('AI');
  });

  it('reads everything once and in order, wherever a part ends', async () => {
    const { actor, spaceId, spend } = await person('kavi');
    // Several on one day, so that parts also end in the middle of a day.
    for (let i = 0; i < 25; i++) await spend(100 + i, 'Fuel', `2026-12-${String(10 + Math.floor(i / 7))}`);
    const deleted = await spend(5, 'Fuel', '2026-12-11');
    await setDeleted(db, actor, deleted, true);
    const lines = (await exportTransactions(db, actor)).trim().split('\r\n');
    // With the headings and the opening balance.
    expect(lines).toHaveLength(27);
    for (const size of [1, 7, 13, 26, 100]) {
      const rows = [];
      for await (const part of eachTransaction(db, actor, [spaceId], size)) rows.push(...part);
      expect(new Set(rows.map(row => row.id)).size, `in parts of ${size}`).toBe(26);
      expect(rows.map(row => row.date)).toEqual(rows.map(row => row.date).sort());
      expect(rows.map(row => row.id)).not.toContain(deleted);
    }
    // The pages of the list agree with it, also with several spaces.
    const pages = [];
    for (let page = 1; page <= 4; page++) {
      const query = {
        space: 'all',
        search: '',
        type: 'all',
        sort: 'date',
        direction: 'asc',
        page,
        pageSize: 7,
      } as const;
      pages.push(...(await listTransactions(db, actor, query)).rows);
    }
    expect(new Set(pages.map(row => row.id)).size).toBe(26);
  });
});

it('keep the icon someone chose, and that of a starting category under a new name', async () => {
  const actor = await createMember(db, admin, 'iconic');
  const spaceId = await privateSpace(db, actor);
  const all = () => listAllCategories(db, actor, spaceId);
  const { id } = await addCategory(db, actor, spaceId, { kind: 'expense', name: 'Dog', icon: 'paw' });
  expect((await all()).find(item => item.id === id)).toMatchObject({ icon: 'paw', standardName: null });
  await changeCategory(db, actor, spaceId, id, { name: 'Bruno' });
  expect((await all()).find(item => item.id === id)).toMatchObject({ name: 'Bruno', icon: 'paw' });
  await changeCategory(db, actor, spaceId, id, { icon: null });
  expect((await all()).find(item => item.id === id)).toMatchObject({ name: 'Bruno', icon: null });
  const fuel = (await all()).find(item => item.name === 'Fuel')!;
  await changeCategory(db, actor, spaceId, fuel.id, { name: 'Petrol' });
  expect((await all()).find(item => item.id === fuel.id)).toMatchObject({ name: 'Petrol', standardName: 'Fuel' });
});
