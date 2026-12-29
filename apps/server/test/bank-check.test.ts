import { beforeAll, describe, expect, it } from 'vitest';
import type { Actor } from '@/core/actor';
import { closeAsset, createAsset, setAssetValue } from '@/core/assets';
import { checkBanks, setFindingDone, setSavingsRate } from '@/core/bank-check';
import { setFeature } from '@/core/features';
import { addEntry, createAccount, type NewEntry } from '@/core/ledger';
import { addRefund } from '@/core/refunds';
import { addDays } from '@/core/schedule';
import type { Database } from '@/db/client';
import { createAdmin, createDatabase, createMember, privateSpace } from './helpers';

const TODAY = '2026-12-28';
let db: Database;
let admin: Actor;

beforeAll(async () => {
  ({ db } = await createDatabase());
  admin = await createAdmin(db);
});

async function person(name: string, opening = 1_00_000_00) {
  const actor = await createMember(db, admin, name);
  const spaceId = await privateSpace(db, actor);
  const account = { spaceId, name: 'HDFC', kind: 'bank' as const, holder: null, date: '2026-01-01' };
  const bank = await createAccount(db, actor, { ...account, openingBalance: opening });
  const spend = (description: string, amount: number, date: string, change: Partial<NewEntry> = {}) =>
    addEntry(db, actor, {
      type: 'expense',
      accountId: bank,
      category: 'Other spending',
      amount,
      date,
      description,
      ...change,
    });
  const check = async () => checkBanks(db, actor, 'all', TODAY);
  const found = async () => (await check()).findings.map(item => [item.kind, item.name, item.amount]);
  return { actor, spaceId, bank, spend, check, found };
}

const asset = (spaceId: string, name: string) => ({
  target: { spaceId, name, holder: null },
  invested: null,
  maturesOn: null,
  maturityValue: null,
  provider: null,
  rate: null,
  monthly: null,
});

describe('payments', () => {
  it('finds fees of the bank, but not charges of shops', async () => {
    const { spend, found } = await person('asha');
    await spend('SMS CHRGS OCT-DEC 26', 17_70, '2026-12-20');
    await spend('NON MAINTENANCE CHGS', 590_00, '2026-11-05');
    await spend('Annual fee', 499_00, '2026-10-05');
    await spend('ATM charges', 23_60, '2026-09-05');
    await spend('Late fee', 100_00, '2025-10-01');
    for (const shop of ['Swiggy delivery charge', 'School fee', 'Charger for phone', 'EV charging', 'Coffee']) {
      await spend(shop, 300_00, '2026-12-01');
    }
    expect(await found()).toEqual([
      ['charge', 'SMS CHRGS OCT-DEC 26', 17_70],
      ['charge', 'NON MAINTENANCE CHGS', 590_00],
      ['charge', 'Annual fee', 499_00],
      ['charge', 'ATM charges', 23_60],
    ]);
  });

  it('finds the same payment twice, unless it is a habit, small, or was refunded', async () => {
    const { actor, bank, spend, found } = await person('bala');
    await spend('Croma', 4_999_00, '2026-12-10');
    await spend('CROMA 4411', 4_999_00, '2026-12-11');
    await spend('Metro', 40_00, '2026-12-10');
    await spend('Metro', 40_00, '2026-12-10');
    await spend('Hotel', 2_000_00, '2026-11-10');
    await spend('Hotel', 2_000_00, '2026-11-13');
    for (const day of ['2026-10-01', '2026-10-10', '2026-10-20']) {
      await spend('Fuel pump', 500_00, day);
      await spend('Fuel pump', 500_00, day);
    }
    await spend('Myntra', 1_500_00, '2026-12-01');
    const twice = await spend('Myntra', 1_500_00, '2026-12-01');
    await addRefund(db, actor, twice, { amount: 1_500_00, date: '2026-12-05', accountId: bank });
    expect(await found()).toEqual([['double', 'CROMA 4411', 4_999_00]]);
  });

  it('finds a monthly payment that went up', async () => {
    const { spend, check } = await person('chitra');
    const months = ['2026-08', '2026-09', '2026-10', '2026-11', '2026-12'];
    for (const [index, month] of months.entries()) {
      await spend('Netflix', index < 3 ? 499_00 : 649_00, `${month}-15`);
      await spend('Rent', 20_000_00, `${month}-02`);
      await spend('Electricity', 1_000_00 + index * 100_00, `${month}-10`);
      await spend('Gym', 1_500_00 - (index > 3 ? 500_00 : 0), `${month}-11`);
    }
    const { findings, looked } = await check();
    expect(looked).toBe(20);
    expect(findings).toMatchObject([
      { kind: 'dearer', name: 'Netflix', date: '2026-11-15', amount: 150_00, expected: 499_00, actual: 649_00 },
    ]);
  });
});

describe('interest, loans and deposits', () => {
  it('works out what a savings account really pays, and compares it with its rate', async () => {
    const { actor, bank, spend, check } = await person('deepa');
    const interest = (amount: number, date: string) =>
      spend('Interest paid', amount, date, { type: 'income', category: 'Interest' });
    await interest(750_00, '2026-06-30');
    // 1,00,750 for 92 days at 3% is 761.84.
    await interest(761_84, '2026-09-30');
    await interest(400_00, '2026-12-27');
    await spend('FD interest', 9_000_00, '2026-09-30', { type: 'income', category: 'Interest' });
    const before = await check();
    expect(before.findings).toEqual([]);
    expect(before.savings).toMatchObject([{ account: 'HDFC', rate: null, paid: { from: '2026-09-30' } }]);
    await setSavingsRate(db, actor, bank, 300);
    const [finding, ...others] = (await check()).findings;
    expect(others).toEqual([]);
    expect(finding).toMatchObject({ kind: 'interest', from: '2026-09-30', date: '2026-12-27', actual: 400_00 });
    // 1,10,511.84 for 88 days at 3%.
    expect(finding!.expected! / 100).toBeCloseTo(799.3, 0);
    await setSavingsRate(db, actor, bank, null);
    expect((await check()).findings).toEqual([]);
  });

  it('notices when more is owed than the EMIs explain, and a deposit that paid too little', async () => {
    const { actor, spaceId, bank, check } = await person('esha', 10_00_000_00);
    const { accountId: loan } = await createAsset(db, actor, {
      ...asset(spaceId, 'Car loan'),
      kind: 'car_loan',
      date: '2026-01-01',
      value: 5_00_000_00,
      rate: 900,
      monthly: 20_000_00,
    });
    for (let month = 1; month <= 6; month++) {
      const date = `2026-0${month}-28`;
      const pay = { type: 'transfer' as const, accountId: bank, toAccountId: loan, amount: 20_000_00 };
      await addEntry(db, actor, { ...pay, date, description: 'EMI' });
    }
    // About 4,00,700 is right.
    await setAssetValue(db, actor, loan, { date: '2026-06-30', value: 4_00_900_00, invested: null });
    expect((await check()).findings).toEqual([]);
    await setAssetValue(db, actor, loan, { date: '2026-06-30', value: 4_12_000_00, invested: null });
    const [first] = (await check()).findings;
    expect(first).toMatchObject({ kind: 'loan', account: 'Car loan', actual: 4_12_000_00, from: '2026-01-01' });
    expect(first!.amount).toBeGreaterThan(10_500_00);

    const deposit = async (name: string, amount: number, on: string) => {
      const input = { ...asset(spaceId, name), kind: 'fd' as const, date: '2025-12-01', value: 1_00_000_00 };
      const { accountId } = await createAsset(db, actor, { ...input, rate: 700, maturesOn: '2026-12-01' });
      await closeAsset(db, actor, accountId, { date: on, payout: { toAccountId: bank, amount } });
    };
    await deposit('Right', 1_07_186_00, '2026-12-01');
    await deposit('Too little', 1_06_000_00, '2026-12-02');
    await deposit('Broken early', 1_03_000_00, '2026-06-01');
    const maturity = (await check()).findings.filter(item => item.kind === 'maturity');
    expect(maturity).toMatchObject([{ name: 'Too little', actual: 1_06_000_00 }]);
    expect(maturity[0]!.amount / 100).toBeCloseTo(1_186, -1);
  });
});

describe('putting findings away', () => {
  it('works for editors of the space, and for nobody else', async () => {
    const { actor, bank, spend, check } = await person('farah');
    const other = await person('gita');
    await spend('SMS charges', 17_70, addDays(TODAY, -3));
    const [finding] = (await check()).findings;
    const { spaceId, key } = finding!;
    await setFindingDone(db, actor, { spaceId, key, done: true });
    await setFindingDone(db, actor, { spaceId, key, done: true });
    expect((await check()).findings[0]).toMatchObject({ done: true });
    await setFindingDone(db, actor, { spaceId, key, done: false });
    expect((await check()).findings[0]).toMatchObject({ done: false });
    for (const who of [other.actor, admin]) {
      const run = setFindingDone(db, who, { spaceId, key, done: true });
      await expect(run).rejects.toMatchObject({ kind: 'missing' });
      await expect(setSavingsRate(db, who, bank, 300)).rejects.toMatchObject({ kind: 'missing' });
    }
    expect((await other.check()).findings).toEqual([]);
    const ai: Actor = { ...actor, via: 'ai' };
    // An assistant may look, but not put anything away.
    expect((await checkBanks(db, ai, 'all', TODAY)).findings).toHaveLength(1);
    await expect(setFindingDone(db, ai, { spaceId, key, done: true })).rejects.toMatchObject({ kind: 'forbidden' });
    await setFeature(db, admin, 'checks', false);
    await expect(check()).rejects.toMatchObject({ kind: 'forbidden' });
    await setFeature(db, admin, 'checks', true);
  });
});
