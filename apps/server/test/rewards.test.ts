import type { RewardPlan } from '@financetracker/contract';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Actor } from '@/core/actor';
import { cycleOf, earnedIn, pointsLeft, previousCycle, ruleFor, worthOf, type Spend } from '@/core/reward-math';
import { addEntry, createAccount, setDeleted } from '@/core/ledger';
import { addForFamily } from '@/core/moves';
import { listNotifications } from '@/core/notifications';
import { addRefund } from '@/core/refunds';
import * as rewards from '@/core/rewards';
import { createFamilySpace } from '@/core/spaces';
import { addShared, createGroup, getGroup } from '@/core/splitting';
import type { Database } from '@/db/client';
import { sendReminders } from '@/reminders';
import { createAdmin, createDatabase, createMember, privateSpace } from './helpers';

const TODAY = '2026-12-28';
const cashback = (change: Partial<RewardPlan> = {}): RewardPlan => ({
  kind: 'cashback',
  earn: 100,
  per: 100_00,
  statementDay: null,
  cap: null,
  pointValue: null,
  validMonths: null,
  rules: [],
  ...change,
});
const rule = (change: Partial<RewardPlan['rules'][number]> = {}) => ({
  label: 'Eating out',
  categories: ['Eating out'],
  texts: [],
  earn: 500,
  per: 100_00,
  cap: null,
  baseAfterCap: false,
  ...change,
});
const spend = (amount: number, change: Partial<Spend> = {}): Spend => ({
  date: '2026-12-05',
  text: 'Somewhere',
  category: 'Shopping',
  amount,
  ...change,
});

describe('statements', () => {
  it('run from the day after one until the day of the next', () => {
    expect(cycleOf('2026-12-28', null)).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(cycleOf('2026-12-15', 15)).toEqual({ from: '2026-11-16', to: '2026-12-15' });
    expect(cycleOf('2026-12-16', 15)).toEqual({ from: '2026-12-16', to: '2027-01-15' });
    // February has no 30th.
    expect(cycleOf('2027-02-10', 30)).toEqual({ from: '2027-01-31', to: '2027-02-28' });
    expect(cycleOf('2027-03-01', 30)).toEqual({ from: '2027-03-01', to: '2027-03-30' });
    expect(previousCycle({ from: '2027-03-01' }, 30)).toEqual({ from: '2027-01-31', to: '2027-02-28' });
  });
});

describe('working out rewards', () => {
  it('takes the longest shop, then the category, then everything else', () => {
    const rules = [
      rule(),
      rule({ label: 'Swiggy', categories: [], texts: ['swiggy'] }),
      rule({ label: 'Instamart', categories: [], texts: ['swiggy instamart'] }),
    ];
    const label = (text: string, category = 'Shopping') => ruleFor(rules, { text, category })?.label ?? null;
    expect(label('SWIGGY INSTAMART BLR', 'Eating out')).toBe('Instamart');
    expect(label('Swiggy order', 'Eating out')).toBe('Swiggy');
    expect(label('Dosa place', 'eating out')).toBe('Eating out');
    expect(label('Dosa place')).toBeNull();
  });

  it('cuts cashback to whole paise, and gives points for whole steps only', () => {
    expect(earnedIn(cashback({ earn: 150 }), [spend(99_99)]).earned).toBe(149);
    const points = cashback({ kind: 'points', earn: 4, per: 150_00, pointValue: 2500 });
    expect(earnedIn(points, [spend(449_00), spend(149_99)]).earned).toBe(8);
    expect(worthOf(1000, points)).toBe(250_00);
    // Exact for amounts beyond what a plain number could multiply.
    expect(earnedIn(cashback({ earn: 333_333 }), [spend(9_00_00_00_000_01)]).earned).toBe(29_999_970_000_033);
  });

  it('stops at caps, with or without the usual rate for the rest', () => {
    const paid = [spend(6000_00, { category: 'Eating out' }), spend(1000_00)];
    const plan = (change: object) => cashback({ rules: [rule({ cap: 200_00, ...change })] });
    // 5% of 6,000 is 300, of which 200 count.
    expect(earnedIn(plan({}), paid)).toMatchObject({ spent: 7000_00, earned: 210_00, lost: 100_00 });
    // 200 are used up after 4,000. The other 2,000 earn 1%.
    expect(earnedIn(plan({ baseAfterCap: true }), paid)).toMatchObject({ earned: 230_00, lost: 80_00 });
    expect(earnedIn({ ...plan({}), cap: 150_00 }, paid)).toMatchObject({ earned: 150_00, lost: 160_00 });
    expect(earnedIn(plan({ earn: 0 }), paid).earned).toBe(10_00);
  });

  it('takes rewards back with a refund', () => {
    expect(earnedIn(cashback(), [spend(1000_00), spend(-400_00)])).toMatchObject({ spent: 600_00, earned: 6_00 });
  });

  it('uses points that expire first, and forgets expired ones', () => {
    const got = (date: string, amount: number, expiresOn: string | null) =>
      ({ date, kind: 'received', amount, expiresOn }) as const;
    const used = (date: string, amount: number) => ({ date, kind: 'used', amount, expiresOn: null }) as const;
    const entries = [got('2026-01-01', 100, null), got('2026-02-01', 50, '2026-12-31'), used('2026-03-01', 70)];
    expect(pointsLeft(entries, TODAY)).toEqual({ left: [{ amount: 80, on: null }], short: false });
    const late = [got('2026-01-01', 100, '2026-06-30'), used('2026-07-01', 10)];
    expect(pointsLeft(late, TODAY)).toEqual({ left: [], short: true });
  });
});

describe('cards', () => {
  let db: Database;
  let admin: Actor;
  beforeAll(async () => {
    ({ db } = await createDatabase());
    admin = await createAdmin(db);
  });

  async function person(name: string) {
    const actor = await createMember(db, admin, name);
    const spaceId = await privateSpace(db, actor);
    const open = (title: string, kind: 'card' | 'bank' = 'card') =>
      createAccount(db, actor, { spaceId, name: title, kind, holder: null, openingBalance: 0, date: '2026-01-01' });
    const card = await open('Blue');
    const pay = (accountId: string, amount: number, category: string, description = 'x', date = '2026-12-05') =>
      addEntry(db, actor, { type: 'expense', accountId, category, amount, date, description });
    const list = async () => rewards.listRewards(db, actor, 'all', TODAY);
    return { actor, spaceId, open, card, pay, list };
  }

  it('show what was earned in this statement and the one before', async () => {
    const { actor, open, card, pay, list } = await person('asha');
    await open('Bank', 'bank');
    expect(await list()).toMatchObject([{ account: 'Blue', plan: null, now: null }]);
    const plan = cashback({ rules: [rule({ cap: 100_00 })] });
    await rewards.saveRewardPlan(db, actor, card, plan);
    const id = await pay(card, 1000_00, 'Eating out');
    await pay(card, 500_00, 'Fuel');
    await pay(card, 2000_00, 'Shopping', 'x', '2026-11-20');
    const [found] = await list();
    expect(found!.plan).toEqual(plan);
    expect(found!.now).toMatchObject({ spent: 1500_00, earned: 55_00, worth: 55_00, received: null });
    expect(found!.last).toMatchObject({ to: '2026-11-30', earned: 20_00 });

    // What the bank gave stands beside it.
    await rewards.addRewardEntry(db, actor, card, {
      date: '2026-12-10',
      kind: 'received',
      amount: 15_00,
      cycle: '2026-11-30',
      expiresOn: null,
    });
    expect((await list())[0]!.last).toMatchObject({ earned: 20_00, received: 15_00 });
    const cycles = await rewards.listRewardCycles(db, actor, card, TODAY);
    expect(cycles.map(cycle => [cycle.to, cycle.earned])).toEqual([
      ['2026-12-31', 55_00],
      ['2026-11-30', 20_00],
    ]);

    // Refunds and deleted payments count at once.
    await addRefund(db, actor, id, { amount: 400_00, date: '2026-12-08', accountId: card });
    expect((await list())[0]!.now!.earned).toBe(35_00);
  });

  it('counts all of a payment for friends or a family, with its category there', async () => {
    const { actor, card, list } = await person('bala');
    await rewards.saveRewardPlan(db, actor, card, cashback({ rules: [rule()] }));
    const group = await createGroup(db, actor, 'Goa', ['Meera']);
    const { people } = await getGroup(db, actor, group.id);
    await addShared(db, actor, group.id, {
      date: '2026-12-05',
      description: 'Dinner',
      category: 'Eating out',
      amount: 1000_00,
      paidById: people.find(item => item.name === 'bala')!.id,
      split: { type: 'equal', personIds: people.map(item => item.id) },
      accountId: card,
    });
    expect((await list())[0]!.now).toMatchObject({ spent: 1000_00, earned: 50_00 });
    const { id: familyId } = await createFamilySpace(db, actor, 'Home');
    await addForFamily(db, actor, familyId, {
      type: 'expense',
      accountId: card,
      category: 'Fuel',
      amount: 500_00,
      date: '2026-12-06',
      description: 'Petrol',
    });
    expect((await list())[0]!.now).toMatchObject({ spent: 1500_00, earned: 55_00 });
  });

  it('offers the best card, with what its caps still allow', async () => {
    const { actor, open, card, pay } = await person('dev');
    const green = await open('Green');
    await open('Without rates');
    await rewards.saveRewardPlan(db, actor, card, cashback({ rules: [rule({ cap: 100_00 })] }));
    await rewards.saveRewardPlan(
      db,
      actor,
      green,
      cashback({ kind: 'points', earn: 4, per: 100_00, pointValue: 5000 })
    );
    const best = (amount: number, category = 'Eating out') =>
      rewards.bestCards(db, actor, { space: 'all', today: TODAY, category, text: '', amount });
    expect(await best(1000_00)).toMatchObject([
      { account: 'Blue', worth: 50_00, label: 'Eating out', left: 100_00 },
      { account: 'Green', earned: 40, worth: 20_00, label: 'Everything else', left: null },
    ]);
    const paid = await pay(card, 1800_00, 'Eating out');
    // Only ₹10 are left below the cap.
    expect((await best(1000_00)).map(offer => [offer.account, offer.worth])).toEqual([
      ['Green', 20_00],
      ['Blue', 10_00],
    ]);
    await setDeleted(db, actor, paid, true);
    expect((await best(1000_00))[0]!.account).toBe('Blue');
  });

  it('keep a balance of points, and tell once before they expire', async () => {
    const { actor, card, list } = await person('esha');
    const plan = cashback({ kind: 'points', earn: 1, pointValue: 2500, validMonths: 1 });
    await rewards.saveRewardPlan(db, actor, card, plan);
    const add = (kind: 'received' | 'used', amount: number, date = '2026-12-10', expiresOn: string | null = null) =>
      rewards.addRewardEntry(db, actor, card, { date, kind, amount, cycle: null, expiresOn });
    await expect(add('used', 10)).rejects.toThrow('more than this card had');
    const { id } = await add('received', 1000);
    await add('received', 500, '2026-12-11', '2027-12-31');
    await add('used', 300, '2026-12-12');
    expect((await list())[0]!.points).toEqual({
      balance: 1200,
      worth: 300_00,
      next: { amount: 700, on: '2027-01-10' },
    });
    await expect(rewards.removeRewardEntry(db, actor, id).then(() => add('used', 201, '2026-12-13'))).rejects.toThrow();
    await add('received', 700, '2026-12-13');

    const now = new Date('2026-12-28T06:00:00Z');
    await sendReminders(db, { appUrl: 'http://localhost', emailReady: false, now });
    await sendReminders(db, { appUrl: 'http://localhost', emailReady: false, now: new Date('2026-12-29T06:00:00Z') });
    const { rows } = await listNotifications(db, actor, { unreadOnly: false, page: 1, pageSize: 50 });
    expect(rows.filter(row => /Points of Blue expire on 2027-01-13/.test(row.title))).toHaveLength(1);
    await expect(rewards.saveRewardPlan(db, actor, card, cashback())).rejects.toThrow('received or used first');
  });

  it('refuse what makes no sense, strangers and AI assistants', async () => {
    const { actor, open, card } = await person('farah');
    const stranger = await createMember(db, admin, 'gita');
    const bank = await open('Bank', 'bank');
    const save = (plan: RewardPlan, who = actor, id = card) => rewards.saveRewardPlan(db, who, id, plan);
    await expect(save(cashback(), stranger)).rejects.toMatchObject({ kind: 'missing' });
    await expect(save(cashback(), actor, bank)).rejects.toMatchObject({ kind: 'missing' });
    await expect(save(cashback(), { ...actor, via: 'ai' })).rejects.toMatchObject({ kind: 'forbidden' });
    await expect(save(cashback({ kind: 'points' }))).rejects.toThrow('worth');
    await expect(save(cashback({ rules: [rule(), rule()] }))).rejects.toThrow('its own name');
    await expect(save(cashback({ rules: [rule({ categories: [] })] }))).rejects.toThrow('category or enter a shop');
    await expect(save(cashback({ rules: [rule({ categories: ['Nope'] })] }))).rejects.toThrow('from the list');
    await save(cashback());
    await expect(rewards.listRewardCycles(db, stranger, card, TODAY)).rejects.toMatchObject({ kind: 'missing' });
    const entry = { date: '2026-12-10', kind: 'received', amount: 1, cycle: '2026-11-29', expiresOn: null } as const;
    await expect(rewards.addRewardEntry(db, actor, card, entry)).rejects.toThrow('Choose a statement');
    await expect(rewards.addRewardEntry(db, actor, card, { ...entry, kind: 'used' })).rejects.toThrow('is money');
  });
});
