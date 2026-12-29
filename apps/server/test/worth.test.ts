import type { AssetInput } from '@richebutler/contract';
import { beforeAll, describe, expect, it } from 'vitest';
import * as access from '@/core/access';
import type { Actor } from '@/core/actor';
import { monthsLeft } from '@/core/asset-kinds';
import * as assets from '@/core/assets';
import * as budgets from '@/core/budgets';
import { setFeature } from '@/core/features';
import { getPortfolio } from '@/core/holdings';
import { addEntry, createAccount, listAccounts } from '@/core/ledger';
import { addForFamily } from '@/core/moves';
import { getNetWorth } from '@/core/net-worth';
import { listNotifications } from '@/core/notifications';
import { createFamilySpace } from '@/core/spaces';
import type { Database } from '@/db/client';
import { sendReminders } from '@/reminders';
import { APP_URL, createAdmin, createDatabase, createMember, openAccount, privateSpace, tokenOf } from './helpers';

let db: Database;
let admin: Actor;

beforeAll(async () => {
  ({ db } = await createDatabase());
  admin = await createAdmin(db);
});

const TODAY = '2026-12-26';

async function person(name: string) {
  const actor = await createMember(db, admin, name);
  const spaceId = await privateSpace(db, actor);
  const bank = await openAccount(db, actor, spaceId, 'Bank', 5_00_000_00);
  const add = async (kind: AssetInput['kind'], value: number, change: Partial<AssetInput> = {}) =>
    (
      await assets.createAsset(db, actor, {
        target: { spaceId, name: `My ${kind}`, holder: null },
        kind,
        maturesOn: null,
        maturityValue: null,
        provider: null,
        rate: null,
        monthly: null,
        date: '2026-04-01',
        value,
        invested: null,
        ...change,
      })
    ).accountId;
  const get = async (id: string) => (await assets.listAssets(db, actor, 'all')).find(item => item.accountId === id)!;
  const balance = async (id: string) => (await listAccounts(db, actor, 'all')).find(item => item.id === id)!.balance;
  const spend = (amount: number, category: string, date = '2026-12-10') =>
    addEntry(db, actor, { type: 'expense', accountId: bank, category, amount, date, description: 'x' });
  return { actor, spaceId, bank, add, get, balance, spend };
}

describe('loans', () => {
  it('work out how many payments are left', () => {
    expect(monthsLeft(1200_00, 0, 100_00)).toBe(12);
    // ₹50 lakh at 8.5% with an EMI of ₹43,391 is the usual example for 20 years.
    expect(monthsLeft(50_00_000_00, 850, 43_391_16)).toBe(240);
    expect(monthsLeft(50_00_000_00, 850, 30_000_00)).toBeNull();
    expect(monthsLeft(100, null, 100)).toBeNull();
    expect(monthsLeft(0, 850, 100)).toBeNull();
  });

  it('count against net worth, get smaller with payments, and can be paid off and reopened', async () => {
    const { actor, bank, add, get, balance } = await person('asha');
    const id = await add('home_loan', 30_00_000_00, { rate: 850, monthly: 40_000_00, provider: 'SBI', invested: 5 });
    expect(await get(id)).toMatchObject({ value: -30_00_000_00, invested: null, gain: null, provider: 'SBI' });
    expect((await get(id)).monthsLeft).toBeGreaterThan(100);
    const pay = {
      type: 'transfer',
      accountId: bank,
      toAccountId: id,
      amount: 1_00_000_00,
      date: '2026-05-05',
    } as const;
    await addEntry(db, actor, { ...pay, description: 'Extra payment' });
    expect(await balance(id)).toBe(-29_00_000_00);
    await assets.setAssetValue(db, actor, id, { date: '2026-06-01', value: 28_50_000_00, invested: null });
    expect(await balance(id)).toBe(-28_50_000_00);
    // Loans are no investment.
    expect(await getPortfolio(db, actor, 'all')).toMatchObject({ value: 0, holdings: [] });

    await assets.closeAsset(db, actor, id, { date: '2026-07-01', payout: { toAccountId: bank, amount: 2_00_000_00 } });
    expect([await balance(id), await balance(bank)]).toEqual([0, 2_00_000_00]);
    await assets.reopenAsset(db, actor, id);
    expect([await balance(id), await balance(bank)]).toEqual([-28_50_000_00, 4_00_000_00]);
    const details = { maturesOn: null, maturityValue: null, provider: null, rate: null, monthly: null };
    await expect(assets.updateAsset(db, actor, id, { ...details, kind: 'gold' })).rejects.toThrow(/cannot become/);
    await expect(add('car_loan', 1, { target: { accountId: bank } })).rejects.toThrow(/account of its own/);
  });
});

describe('net worth', () => {
  it('sorts everything into classes of what is owned and owed', async () => {
    const { actor, spaceId, add } = await person('bala');
    await add('property', 80_00_000_00);
    await add('epf', 6_00_000_00);
    await add('ppf', 4_00_000_00);
    await add('rd', 50_000_00, { monthly: 5_000_00 });
    await add('gold', 2_00_000_00);
    await add('home_loan', 40_00_000_00);
    await createAccount(db, actor, {
      spaceId,
      name: 'Card',
      kind: 'card',
      holder: null,
      openingBalance: -20_000_00,
      date: TODAY,
    });
    const worth = await getNetWorth(db, actor, 'all');
    expect(worth.owned.map(group => [group.key, group.total / 100])).toEqual([
      ['property', 80_00_000],
      ['retirement', 10_00_000],
      ['cash', 5_00_000],
      ['gold', 2_00_000],
      ['fixed', 50_000],
    ]);
    expect(worth.owed.map(group => [group.key, group.total / 100])).toEqual([
      ['loans', 40_00_000],
      ['cards', 20_000],
    ]);
    expect(worth.net).toBe(worth.totalOwned - worth.totalOwed);
    const accounts = await listAccounts(db, actor, 'all');
    expect(worth.net).toBe(accounts.reduce((sum, account) => sum + account.balance, 0));
    expect(worth.owned[1]!.items.map(item => item.name)).toEqual(['My epf', 'My ppf']);
  });
});

describe('budgets', () => {
  it('show this month’s spending, by category and overall', async () => {
    const { actor, spaceId, spend, bank, add } = await person('chitra');
    await spend(3_000_00, 'Groceries');
    await spend(1_000_00, 'Fuel');
    await spend(9_000_00, 'Groceries', '2026-11-30');
    const gold = await add('gold', 100);
    await addEntry(db, actor, {
      type: 'transfer',
      accountId: bank,
      toAccountId: gold,
      amount: 5_000_00,
      date: '2026-12-11',
      description: 'x',
    });
    await budgets.setBudget(db, actor, { spaceId, category: 'Groceries', amount: 4_000_00 });
    await budgets.setBudget(db, actor, { spaceId, category: null, amount: 20_000_00 });
    const { id } = await budgets.setBudget(db, actor, { spaceId, category: null, amount: 10_000_00 });
    const list = () => budgets.listBudgets(db, actor, 'all', TODAY);
    expect(await list()).toMatchObject([
      { id, category: null, amount: 10_000_00, spent: 4_000_00, isShared: false },
      { category: 'Groceries', amount: 4_000_00, spent: 3_000_00 },
    ]);
    expect(await budgets.usualSpending(db, actor, spaceId, TODAY)).toEqual([
      { category: 'Groceries', amount: 3_000_00 },
    ]);
    await budgets.removeBudget(db, actor, id);
    expect(await list()).toHaveLength(1);
    await expect(budgets.setBudget(db, actor, { spaceId, category: 'Nope', amount: 1 })).rejects.toThrow(
      /from the list/
    );
  });

  it('can be a family’s, counting what each person paid for it', async () => {
    const [one, two] = [await person('deepa'), await person('esha')];
    const home = (await createFamilySpace(db, one.actor, 'Home')).id;
    const link = await access.createInvite(db, one.actor, APP_URL, { spaceId: home, role: 'editor' });
    await access.acceptInvite(db, two.actor, tokenOf(link.url));
    await budgets.setBudget(db, two.actor, { spaceId: home, category: 'Groceries', amount: 10_000_00 });
    for (const [who, amount] of [
      [one, 3_000_00],
      [two, 5_500_00],
    ] as const) {
      await addForFamily(db, who.actor, home, {
        type: 'expense',
        accountId: who.bank,
        category: 'Groceries',
        amount,
        date: '2026-12-12',
        description: 'x',
      });
    }
    const [found] = await budgets.listBudgets(db, one.actor, 'all', TODAY);
    expect(found).toMatchObject({ isShared: true, spaceName: 'Home', spent: 8_500_00, canEdit: true });

    // Warned once when close, and once when over. Never with an amount.
    const titles = async () =>
      (await listNotifications(db, one.actor, { unreadOnly: false, page: 1, pageSize: 50 })).rows
        .map(item => item.title)
        .filter(title => title.includes('budget'));
    const run = (time: string) => sendReminders(db, { appUrl: APP_URL, emailReady: false, now: new Date(time) });
    await run('2026-12-26T05:00:00Z');
    await run('2026-12-27T05:00:00Z');
    expect(await titles()).toEqual(['Groceries in Home is close to its budget']);
    await budgets.setBudget(db, one.actor, { spaceId: home, category: 'Groceries', amount: 8_000_00 });
    await run('2026-12-28T05:00:00Z');
    expect(await titles()).toEqual([
      'Groceries in Home is over budget this month',
      'Groceries in Home is close to its budget',
    ]);
  });

  it('are private to their space and only changed by editors', async () => {
    const [one, two] = [await person('farah'), await person('gopal')];
    const input = { spaceId: one.spaceId, category: null, amount: 100 };
    const { id } = await budgets.setBudget(db, one.actor, input);
    for (const who of [two.actor, admin]) {
      await expect(budgets.setBudget(db, who, input)).rejects.toMatchObject({ kind: 'missing' });
      await expect(budgets.removeBudget(db, who, id)).rejects.toMatchObject({ kind: 'missing' });
      expect(await budgets.listBudgets(db, who, 'all', TODAY)).toEqual([]);
      await expect(budgets.usualSpending(db, who, one.spaceId, TODAY)).rejects.toMatchObject({ kind: 'missing' });
    }
    await expect(budgets.setBudget(db, { ...one.actor, via: 'ai' }, input)).rejects.toMatchObject({
      kind: 'forbidden',
    });
    await setFeature(db, admin, 'budgets', false);
    await expect(budgets.setBudget(db, one.actor, input)).rejects.toMatchObject({ kind: 'forbidden' });
    await setFeature(db, admin, 'budgets', true);
  });
});

describe('a budget that carries over', () => {
  const at = (day: string) => new Date(`${day}T06:00:00Z`);

  it('adds what was left, and takes off what was too much', async () => {
    const { actor, spaceId, bank } = await person('carry');
    const spend = (date: string, rupees: number, category = 'Fun') =>
      addEntry(db, actor, {
        type: 'expense',
        accountId: bank,
        category,
        amount: rupees * 100,
        date,
        description: 'x',
      });
    // Before it was turned on, so it does not count.
    await spend('2026-08-10', 900);
    await budgets.setBudget(db, actor, { spaceId, category: 'Fun', amount: 1000_00, carry: true }, at('2026-09-05'));
    await spend('2026-09-10', 400);
    await spend('2026-09-11', 5000, 'Travel');
    await spend('2026-10-10', 1900);
    const on = async (day: string) => (await budgets.listBudgets(db, actor, spaceId, day))[0]!;
    expect(await on('2026-09-20')).toMatchObject({ carry: true, carried: 0, spent: 400_00 });
    expect(await on('2026-10-20')).toMatchObject({ carried: 600_00, spent: 1900_00 });
    expect(await on('2026-11-20')).toMatchObject({ carried: -300_00, spent: 0 });
    expect(await on('2026-12-20')).toMatchObject({ carried: 700_00 });

    // Months that are over keep the amount they had.
    await budgets.setBudget(db, actor, { spaceId, category: 'Fun', amount: 5000_00 }, at('2026-12-05'));
    expect(await on('2026-12-20')).toMatchObject({ amount: 5000_00, carry: true, carried: 700_00 });
    expect(await on('2027-01-20')).toMatchObject({ carried: 5700_00 });
    // Something added late to an old month still counts in months since the last change.
    await spend('2026-12-30', 200);
    expect(await on('2027-01-20')).toMatchObject({ carried: 5500_00 });

    await budgets.setBudget(db, actor, { spaceId, category: 'Fun', amount: 5000_00, carry: false }, at('2027-01-05'));
    expect(await on('2027-01-20')).toMatchObject({ carry: false, carried: 0 });
    await budgets.setBudget(db, actor, { spaceId, category: 'Fun', amount: 5000_00, carry: true }, at('2027-02-05'));
    expect(await on('2027-02-20')).toMatchObject({ carry: true, carried: 0 });
  });
});
