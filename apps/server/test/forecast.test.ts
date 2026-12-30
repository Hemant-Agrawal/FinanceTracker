import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Actor } from '@/core/actor';
import * as assets from '@/core/assets';
import { createBill, type BillInput } from '@/core/bills';
import { importCas } from '@/core/cas-import';
import { getCalendar } from '@/core/forecast';
import { addEntry, createAccount } from '@/core/ledger';
import { getNetWorth } from '@/core/net-worth';
import { daysOf, netWorthHistory } from '@/core/net-worth-history';
import type { Database } from '@/db/client';
import { fundPrice, holding } from '@/db/schema';
import { createAdmin, createDatabase, createMember, openAccount, privateSpace } from './helpers';

let db: Database;
let admin: Actor;

beforeAll(async () => {
  ({ db } = await createDatabase());
  admin = await createAdmin(db);
});

const TODAY = '2026-12-28';

async function person(name: string, opening = 20_000_00) {
  const actor = await createMember(db, admin, name);
  const spaceId = await privateSpace(db, actor);
  const bank = await openAccount(db, actor, spaceId, 'HDFC', opening);
  const bill = (change: Partial<BillInput>) =>
    createBill(db, actor, {
      name: 'Rent',
      kind: 'bill',
      amount: 15_000_00,
      accountId: bank,
      category: 'Home',
      frequency: 'monthly',
      nextDue: '2027-01-01',
      endDate: null,
      remindDaysBefore: 3,
      responsibleId: null,
      ...change,
    });
  const calendar = (month = '2027-01', everyday = false) =>
    getCalendar(db, actor, { space: spaceId, month, today: TODAY, everyday });
  return { actor, spaceId, bank, bill, calendar };
}

describe('the calendar', () => {
  it('follows bills, SIPs and salary day by day, and says who runs dry', async () => {
    const { actor, spaceId, bank, bill, calendar } = await person('asha');
    const funds = await createAccount(db, actor, {
      spaceId,
      name: 'Funds',
      kind: 'investment',
      holder: null,
      openingBalance: 0,
      date: '2026-12-01',
    });
    await bill({});
    await bill({
      name: 'Index SIP',
      kind: 'sip',
      amount: 9_000_00,
      category: undefined,
      toAccountId: funds,
      nextDue: '2027-01-05',
    });
    await bill({ name: 'Salary', kind: 'income', amount: 50_000_00, category: 'Salary', nextDue: '2027-01-07' });
    await bill({ name: 'Wifi', amount: 500_00, category: 'Bills', nextDue: '2026-12-20' });
    const january = await calendar();
    const on = (date: string) => january.days.find(day => day.date === date)!.balance;
    // The late one is expected today, so it is already gone.
    expect(on('2027-01-01')).toBe(4_500_00);
    expect(on('2027-01-04')).toBe(4_500_00);
    expect(on('2027-01-05')).toBe(-4_500_00);
    expect(on('2027-01-07')).toBe(45_500_00);
    expect(on('2027-01-31')).toBe(45_000_00);
    expect(january.short).toEqual([
      { accountId: bank, name: 'HDFC', date: '2027-01-05', by: 4_500_00, because: 'Index SIP' },
    ]);
    expect(january.lowest).toEqual({ date: '2027-01-05', balance: -4_500_00 });
    expect(january.items.map(item => [item.date.slice(8), item.name, item.amount])).toEqual([
      ['01', 'Rent', -15_000_00],
      ['05', 'Index SIP', -9_000_00],
      ['07', 'Salary', 50_000_00],
      ['20', 'Wifi', -500_00],
    ]);
    const december = await calendar('2026-12');
    expect(december.items).toMatchObject([{ date: TODAY, spaceId, name: 'Wifi', isLate: true }]);
    expect(december.days.find(day => day.date === '2026-12-27')!.balance).toBeNull();
    // Far ahead is still worked out from today.
    expect((await calendar('2027-06')).days.at(-1)!.balance).toBeTypeOf('number');
  });

  it('counts everyday spending, but not what bills already cover', async () => {
    const { actor, bank, calendar } = await person('bina');
    for (const date of ['2026-10-05', '2026-11-05', '2026-12-05']) {
      await addEntry(db, actor, {
        type: 'expense',
        accountId: bank,
        amount: 840_00,
        category: 'Groceries',
        date,
        description: 'Food',
      });
    }
    // 84 days since the first one.
    const january = await calendar('2027-01', true);
    expect(january.everyday).toBe(30_00);
    expect(january.ahead[0]!.balance).toBe(17_480_00);
    expect(january.ahead[1]!.balance).toBe(17_450_00);
    expect((await calendar()).everyday).toBe(0);
  });

  it('shows what happened before today, and deposits without counting them', async () => {
    const { actor, spaceId, bank, calendar } = await person('chitra');
    const spend = { type: 'expense' as const, accountId: bank, amount: 100_00, category: 'Fun', description: 'Film' };
    await addEntry(db, actor, { ...spend, date: '2026-12-24' });
    await addEntry(db, actor, { ...spend, date: '2026-12-24' });
    await assets.createAsset(db, actor, {
      target: { spaceId, name: 'SBI deposit', holder: null },
      kind: 'fd',
      maturesOn: '2027-01-15',
      maturityValue: 1_07_000_00,
      provider: null,
      rate: null,
      monthly: null,
      date: '2026-04-01',
      value: 1_00_000_00,
      invested: null,
    });
    expect((await calendar('2026-12')).days.find(day => day.date === '2026-12-24')).toMatchObject({ spent: 200_00 });
    const january = await calendar();
    expect(january.items).toMatchObject([{ kind: 'deposit', amount: 1_07_000_00, isCounted: false }]);
    expect(january.days.at(-1)!.balance).toBe(19_800_00);
  });

  it('pays a card from the bank, and leaves strangers out', async () => {
    const { actor, spaceId, bill, calendar } = await person('dev');
    const card = await createAccount(db, actor, {
      spaceId,
      name: 'Card',
      kind: 'card',
      holder: null,
      openingBalance: -5_000_00,
      date: '2026-12-01',
    });
    await bill({ name: 'Card bill', kind: 'card', amount: 5_000_00, category: undefined, toAccountId: card });
    expect((await calendar()).ahead.at(-1)!.balance).toBeLessThan(20_000_00);
    const stranger = await person('esha', 7_00);
    expect((await stranger.calendar()).items).toEqual([]);
    expect((await stranger.calendar()).lowest!.balance).toBe(7_00);
    await expect(
      getCalendar(db, stranger.actor, { space: spaceId, month: '2027-01', today: TODAY, everyday: false })
    ).rejects.toThrow('Space not found');
  });
});

describe('net worth over time', () => {
  it('is worked out for each month, and ends with what it is today', async () => {
    const { actor, spaceId, bank } = await person('farah', 0);
    const entry = { accountId: bank, description: 'x' };
    await addEntry(db, actor, { ...entry, type: 'income', category: 'Salary', amount: 10_000_00, date: '2026-09-10' });
    await addEntry(db, actor, { ...entry, type: 'expense', category: 'Fun', amount: 1_000_00, date: '2026-10-10' });
    const base = { maturesOn: null, maturityValue: null, provider: null, rate: null, monthly: null, invested: null };
    const { accountId: flat } = await assets.createAsset(db, actor, {
      ...base,
      target: { spaceId, name: 'Flat', holder: null },
      kind: 'property',
      date: '2026-10-15',
      value: 50_00_000_00,
    });
    await assets.setAssetValue(db, actor, flat, { date: '2026-12-15', value: 52_00_000_00, invested: null });
    await assets.createAsset(db, actor, {
      ...base,
      target: { spaceId, name: 'Loan', holder: null },
      kind: 'home_loan',
      date: '2026-11-15',
      value: 40_00_000_00,
    });
    const funds = await createAccount(db, actor, {
      spaceId,
      name: 'Funds',
      kind: 'investment',
      holder: null,
      openingBalance: 0,
      date: '2026-04-01',
    });
    const rows = [
      '01-Oct-2026 To 31-Oct-2026',
      'Folio No: 5550001',
      'EX01-Example Fund - ISIN: INF000X01AA1',
      'Opening Unit Balance: 0.000',
      '05-Oct-2026 Purchase 1,000.00 100.000 10.0000 100.000',
      'Closing Unit Balance: 100.000 NAV on 31-Oct-2026: INR 11.0000',
    ];
    await importCas(db, actor, 'test-secret', { accountId: funds, rows, indexes: [0] });
    await db.insert(fundPrice).values({ isin: 'INF000X01AA1', date: '2026-11-30', price: 12_0000 });

    const points = await netWorthHistory(db, actor, { space: spaceId, months: 12, today: TODAY });
    expect(points).toEqual([
      { date: '2026-09-30', owned: 10_000_00, owed: 0 },
      { date: '2026-10-31', owned: 9_000_00 + 50_00_000_00 + 1_100_00, owed: 0 },
      { date: '2026-11-30', owned: 9_000_00 + 50_00_000_00 + 1_200_00, owed: 40_00_000_00 },
      { date: TODAY, owned: 9_000_00 + 52_00_000_00 + 1_200_00, owed: 40_00_000_00 },
    ]);
    const now = await getNetWorth(db, actor, spaceId);
    expect(points.at(-1)).toMatchObject({ owned: now.totalOwned, owed: now.totalOwed });

    const week = await netWorthHistory(db, actor, { space: spaceId, range: '1w', today: TODAY });
    expect(week.map(point => point.date)).toEqual([21, 22, 23, 24, 25, 26, 27, 28].map(number => `2026-12-${number}`));
    expect(week.at(-1)).toEqual(points.at(-1));
    const one = (more: object) => netWorthHistory(db, actor, { space: 'all', range: 'all', today: TODAY, ...more });
    const account = await one({ account: funds });
    expect(account.at(-1)!.owned).toBe(1_200_00);
    const [fund] = await db.select().from(holding).where(eq(holding.accountId, funds));
    const held = await one({ holding: fund!.id });
    expect(held[0]).toEqual({ date: '2026-10-05', owned: 1_000_00, owed: 0 });
    expect(held.at(-1)).toEqual({ date: TODAY, owned: 1_200_00, owed: 0 });
    await expect(
      netWorthHistory(db, admin, { space: 'all', range: 'all', today: TODAY, holding: fund!.id })
    ).rejects.toMatchObject({ kind: 'missing' });
  });

  it('spreads days evenly, and never starts before anything was known', () => {
    expect(daysOf('1d', TODAY, '2020-01-01')).toEqual(['2026-12-27']);
    const long = daysOf('5y', TODAY, '2020-01-01');
    expect([long.length, long[0]]).toEqual([60, '2021-12-28']);
    expect(daysOf('all', TODAY, '2026-12-26')).toEqual(['2026-12-26', '2026-12-27']);
    expect(daysOf('1y', TODAY, TODAY)).toEqual([]);
    expect(daysOf('1y', TODAY, null)).toEqual([]);
  });

  it('has nothing to show without accounts', async () => {
    const actor = await createMember(db, admin, 'gita');
    expect(await netWorthHistory(db, actor, { space: 'all', months: 12, today: TODAY })).toEqual([]);
  });
});
