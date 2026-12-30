import { beforeAll, describe, expect, it } from 'vitest';
import type { Actor } from '@/core/actor';
import { createConnection, openConnection, requestAction } from '@/core/ai';
import { createBill } from '@/core/bills';
import { convert, setRate } from '@/core/currency';
import { getEntry, updateEntry } from '@/core/edit';
import { exportTransactions } from '@/core/export';
import { setFeature } from '@/core/features';
import { createGoal } from '@/core/goals';
import { previewImport, runImport, undoImport } from '@/core/imports';
import { addEntry, createAccount, listAccounts, listTransactions, setDeleted } from '@/core/ledger';
import { addForFamily, addTransaction, takeBackFromFamily } from '@/core/moves';
import { getNetWorth } from '@/core/net-worth';
import { spendingReport } from '@/core/report';
import { createFamilySpace } from '@/core/spaces';
import { addShared, getGroup, groupWith } from '@/core/splitting';
import type { Database } from '@/db/client';
import { parseRates, updateRates } from '@/exchange-rates';
import { createAdmin, createDatabase, createMember, openAccount, privateSpace } from './helpers';

let db: Database;
let admin: Actor;

beforeAll(async () => {
  ({ db } = await createDatabase());
  admin = await createAdmin(db);
});

const DAY = '2026-12-10';
const NINETY = 90_000_000;

async function person(name: string) {
  const actor = await createMember(db, admin, name);
  const spaceId = await privateSpace(db, actor);
  const bank = await openAccount(db, actor, spaceId, 'Bank', 1_00_000_00);
  const open = (currency: string, rate: number, openingBalance: number) =>
    createAccount(db, actor, {
      spaceId,
      name: currency,
      kind: 'bank',
      holder: null,
      currency,
      rate,
      openingBalance,
      date: '2026-12-01',
    });
  const dollars = await open('USD', NINETY, 1000_00);
  const account = async (id: string) => (await listAccounts(db, actor, spaceId)).find(item => item.id === id)!;
  const latest = async () =>
    (
      await listTransactions(db, actor, {
        space: spaceId,
        search: '',
        type: 'all',
        sort: 'date',
        direction: 'desc',
        page: 1,
        pageSize: 5,
      })
    ).rows[0]!;
  return { actor, spaceId, bank, dollars, open, account, latest };
}

describe('converting', () => {
  it('knows how many decimals a currency has, and rounds to the paisa', () => {
    expect(convert(1_00, 'USD', 92_895_100)).toBe(92_90);
    expect(convert(1000, 'JPY', 573_600)).toBe(573_60);
    expect(convert(1_000, 'KWD', 302_500_000)).toBe(302_50);
    expect(convert(-1_00, 'USD', NINETY)).toBe(-90_00);
    // Far past the point where floating point stops being exact.
    expect(convert(9_999_999_999_99, 'IDR', 5_041)).toBe(5_041_000_000);
  });

  it('turns the euro list around into rupees', () => {
    const list = `<Cube time='2026-12-24'><Cube currency='USD' rate='1.0695'/><Cube currency='INR' rate='99.3505'/></Cube>`;
    expect(parseRates(list)).toEqual([
      { currency: 'USD', date: '2026-12-24', rate: 92_894_343 },
      { currency: 'EUR', date: '2026-12-24', rate: 99_350_500 },
    ]);
    expect(() => parseRates('<html>')).toThrow('layout');
  });
});

describe('an account in another currency', () => {
  it('keeps its own balance and shows what it is worth', async () => {
    const { actor, spaceId, dollars, account } = await person('asha');
    await addEntry(db, actor, {
      type: 'expense',
      accountId: dollars,
      category: 'Shopping',
      amount: 25_50,
      date: DAY,
      description: 'Shoes',
    });
    expect(await account(dollars)).toMatchObject({
      balance: 87_705_00,
      foreign: { currency: 'USD', amount: 974_50, rate: NINETY, byHand: true },
    });
    // The rate moves on. What was spent stays what it was worth on its day.
    await setRate(db, actor, dollars, { rate: 100_000_000, date: '2026-12-20' });
    expect((await account(dollars)).balance).toBe(97_450_00);
    const report = await spendingReport(db, actor, { space: spaceId, period: 'month', day: DAY, today: '2026-12-26' });
    expect(report.spent).toBe(2295_00);
    expect((await getNetWorth(db, actor, spaceId)).net).toBe(1_97_450_00);
  });

  it('needs a rate, and is never an investment or a loan', async () => {
    const { actor, spaceId } = await person('bina');
    const base = { spaceId, name: 'Euro', holder: null, openingBalance: 0, date: DAY, currency: 'EUR' };
    await expect(createAccount(db, actor, { ...base, kind: 'bank' })).rejects.toThrow('how many rupees one');
    await expect(createAccount(db, actor, { ...base, kind: 'investment', rate: NINETY })).rejects.toThrow('in rupees');
  });

  it('books what the bank really charged when that is typed', async () => {
    const { actor, dollars, latest } = await person('chitra');
    const entry = { type: 'expense' as const, accountId: dollars, category: 'Fun', amount: 10_00, date: DAY };
    await addEntry(db, actor, { ...entry, description: 'Film', worth: 935_00 });
    expect(await latest()).toMatchObject({ amount: -935_00, foreign: { currency: 'USD', amount: -10_00 } });
  });

  it('moves money between currencies with both amounts', async () => {
    const { actor, bank, dollars, open, account, latest } = await person('dev');
    const move = { type: 'transfer' as const, date: DAY, description: 'Moved' };
    await expect(
      addEntry(db, actor, { ...move, accountId: bank, toAccountId: dollars, amount: 9_100_00 })
    ).rejects.toThrow('how much arrived');
    await addEntry(db, actor, { ...move, accountId: bank, toAccountId: dollars, amount: 9_100_00, toAmount: 100_00 });
    expect(await latest()).toMatchObject({
      amount: 9_100_00,
      foreign: null,
      received: { currency: 'USD', amount: 100_00 },
    });
    expect((await account(dollars)).foreign!.amount).toBe(1100_00);
    expect(await exportTransactions(db, actor)).toContain('9100.00,INR,Bank,,USD,100.00,USD,');
    expect((await account(bank)).balance).toBe(90_900_00);

    await addEntry(db, actor, { ...move, accountId: dollars, toAccountId: bank, amount: 100_00, toAmount: 8_800_00 });
    expect((await account(bank)).balance).toBe(99_700_00);

    const yen = await open('JPY', 600_000, 0);
    await addEntry(db, actor, { ...move, accountId: dollars, toAccountId: yen, amount: 10_00, toAmount: 1500 });
    expect((await account(yen)).foreign).toMatchObject({ currency: 'JPY', amount: 1500 });
    expect((await account(dollars)).foreign!.amount).toBe(990_00);

    const more = await createAccount(db, actor, {
      spaceId: (await account(bank)).spaceId,
      name: 'Travel card',
      kind: 'card',
      holder: null,
      currency: 'USD',
      rate: NINETY,
      openingBalance: 0,
      date: DAY,
    });
    await addEntry(db, actor, { ...move, accountId: dollars, toAccountId: more, amount: 5_00 });
    expect((await account(more)).foreign!.amount).toBe(5_00);
  });

  it('can be changed, deleted and put back', async () => {
    const { actor, bank, dollars, account, latest } = await person('esha');
    const id = await addEntry(db, actor, {
      type: 'expense',
      accountId: dollars,
      category: 'Fun',
      amount: 10_00,
      worth: 950_00,
      date: DAY,
      description: 'Film',
    });
    const entry = await getEntry(db, actor, id);
    expect(entry).toMatchObject({ amount: 10_00, worth: 950_00 });
    await updateEntry(db, actor, id, { ...entry, category: 'Travel' });
    expect(await latest()).toMatchObject({ category: 'Travel', amount: -950_00 });
    await updateEntry(db, actor, id, { ...entry, accountId: bank, amount: 700_00, worth: undefined });
    expect(await latest()).toMatchObject({ amount: -700_00, foreign: null });
    expect((await account(dollars)).foreign!.amount).toBe(1000_00);
    await setDeleted(db, actor, id, true);
    expect((await account(bank)).balance).toBe(1_00_000_00);
  });

  it('reaches a family and a split in rupees', async () => {
    const { actor, spaceId, dollars, account, latest } = await person('farah');
    const family = await createFamilySpace(db, actor, 'Home');
    const entry = { type: 'expense' as const, accountId: dollars, category: 'Fun', amount: 10_00, date: DAY };
    const id = await addForFamily(db, actor, family.id, { ...entry, description: 'Park' });
    const inFamily = await spendingReport(db, actor, { space: family.id, period: 'month', day: DAY, today: DAY });
    expect(inFamily.spent).toBe(900_00);
    await takeBackFromFamily(db, actor, id);
    expect(await latest()).toMatchObject({ type: 'expense', amount: -900_00, foreign: { amount: -10_00 } });
    expect((await account(dollars)).foreign!.amount).toBe(990_00);

    const group = await groupWith(db, actor, ['Ravi'], []);
    const { people, me } = await getGroup(db, actor, group.id);
    const shared = {
      date: DAY,
      description: 'Park',
      amount: 900_00,
      category: 'Fun',
      paidById: me!,
      split: { type: 'equal' as const, personIds: people.map(item => item.id) },
    };
    await addShared(db, actor, group.id, { ...shared, accountId: null, transactionId: id });
    const mine = await spendingReport(db, actor, { space: spaceId, period: 'month', day: DAY, today: DAY });
    expect(mine.spent).toBe(450_00);
    expect((await account(dollars)).foreign!.amount).toBe(990_00);
    await expect(addShared(db, actor, group.id, { ...shared, accountId: dollars })).rejects.toThrow('in rupees');
  });

  it('moves to another space', async () => {
    const { actor, bank, dollars, account } = await person('gita');
    const family = await createFamilySpace(db, actor, 'Trip');
    const euros = await createAccount(db, actor, {
      spaceId: family.id,
      name: 'Euro cash',
      kind: 'cash',
      holder: null,
      currency: 'EUR',
      rate: 100_000_000,
      openingBalance: 0,
      date: DAY,
    });
    const move = { type: 'transfer' as const, date: DAY, description: 'Cash' };
    await addTransaction(db, actor, {
      ...move,
      accountId: dollars,
      toAccountId: euros,
      amount: 100_00,
      toAmount: 90_00,
    });
    await addTransaction(db, actor, { ...move, accountId: bank, toAccountId: euros, amount: 1000_00, toAmount: 10_00 });
    const [arrived] = await listAccounts(db, actor, family.id);
    expect(arrived!.foreign!.amount).toBe(100_00);
    expect((await account(dollars)).foreign!.amount).toBe(900_00);
  });

  it('is refused where only rupees make sense', async () => {
    const { actor, spaceId, dollars } = await person('hari');
    await expect(
      createBill(db, actor, {
        name: 'Hosting',
        kind: 'subscription',
        amount: 5_00,
        accountId: dollars,
        category: 'Bills',
        frequency: 'monthly',
        nextDue: '2027-01-05',
        endDate: null,
        remindDaysBefore: 3,
        responsibleId: null,
      })
    ).rejects.toThrow('in rupees');
    await expect(
      createGoal(db, actor, { spaceId, name: 'Trip', target: 100_00, targetDate: null, accountIds: [dollars] })
    ).rejects.toThrow('in rupees');
    const { token } = await createConnection(db, actor, 'http://x', {
      name: 'Claude',
      access: 'mixed',
      spaceIds: [spaceId],
    });
    const connection = (await openConnection(db, token))!;
    const entry = {
      type: 'expense' as const,
      accountId: dollars,
      category: 'Fun',
      amount: 5_00,
      date: DAY,
      description: 'x',
    };
    await expect(requestAction(db, connection, { kind: 'add', entries: [entry] }, null)).rejects.toThrow('in the app');
  });

  it('imports a statement in its own currency', async () => {
    const { actor, bank, dollars, account, latest } = await person('isha');
    const text = [
      'Date,Description,Amount,Balance',
      '28/11/2026,OLD BOOKS,-20.00,1000.00',
      '05/12/2026,CORNER CAFE,-12.50,987.50',
    ].join('\n');
    const file = { accountId: dollars, text };
    const preview = await previewImport(db, actor, file);
    expect(preview).toMatchObject({
      currency: { currency: 'USD', decimals: 2 },
      check: { bank: 987_50, app: 1000_00 },
    });
    const choices = preview.rows.map(row => ({ line: row.line, action: 'add' as const, target: row.suggestion }));
    const input = { ...file, mapping: preview.mapping, fileName: 'a.csv', keepBalance: true };
    await expect(
      runImport(db, actor, { ...input, choices: [{ ...choices[0]!, target: { accountId: bank } }] })
    ).rejects.toThrow('another currency');
    const { batchId } = await runImport(db, actor, { ...input, choices });
    expect((await account(dollars)).foreign!.amount).toBe(987_50);
    expect(await latest()).toMatchObject({ amount: -1125_00, foreign: { amount: -12_50 } });
    expect((await previewImport(db, actor, file)).rows.every(row => row.status === 'imported')).toBe(true);
    expect(await exportTransactions(db, actor)).toContain('expense,-1125.00,-12.50,USD,USD,');
    await undoImport(db, actor, batchId);
    expect((await account(dollars)).foreign!.amount).toBe(1000_00);
  });

  it('uses the daily rate once it is newer, only when turned on', async () => {
    const { actor, dollars, account, latest } = await person('jai');
    const list = async () =>
      `<Cube time='2026-12-24'><Cube currency='USD' rate='1'/><Cube currency='INR' rate='95'/></Cube>`;
    await setFeature(db, admin, 'exchange_rates', false);
    await updateRates(db, async () => {
      throw new Error('must not load');
    });
    await setFeature(db, admin, 'exchange_rates', true);
    await updateRates(db, list);
    expect((await account(dollars)).foreign).toMatchObject({ rate: 95_000_000, rateDate: '2026-12-24', byHand: false });
    const spend = (date: string) =>
      addEntry(db, actor, {
        type: 'expense',
        accountId: dollars,
        category: 'Fun',
        amount: 1_00,
        date,
        description: date,
      });
    await spend('2026-12-26');
    expect((await latest()).amount).toBe(-95_00);
    await spend('2026-12-27');
    await setRate(db, actor, dollars, { rate: 97_000_000, date: '2026-12-27' });
    expect((await account(dollars)).foreign).toMatchObject({ rate: 97_000_000, byHand: true });
    // A second check on the same day does not download again.
    await updateRates(db, async () => {
      throw new Error('must not load');
    });
  });
});
