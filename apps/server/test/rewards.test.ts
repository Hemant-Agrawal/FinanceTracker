import type { RewardPlan } from '@richebutler/contract';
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

describe('what one payment gave', () => {
  it('adds up to the statement, also with limits and refunds', () => {
    const plan = cashback({ rules: [rule({ cap: 60_00, baseAfterCap: true })], cap: 70_00 });
    const meals = [1, 2, 3].map(day =>
      spend(1000_00, { date: `2026-12-0${day}`, category: 'Eating out', id: String(day) })
    );
    const { each, earned } = earnedIn(plan, [...meals, spend(2000_00, { date: '2026-12-09', id: 'x' })]);
    // 50, then 10 up to the limit and 8 for the rest, then 2 until the limit of the card, then nothing.
    expect(each.map(item => item.earned)).toEqual([50_00, 18_00, 2_00, 0]);
    expect(earned).toBe(70_00);
    const back = earnedIn(cashback(), [spend(500_00), spend(-200_00, { date: '2026-12-08' })]);
    expect(back.each.map(item => item.earned)).toEqual([5_00, -2_00]);
  });
});

describe('fees and goals', () => {
  let db: Database;
  let admin: Actor;
  beforeAll(async () => {
    ({ db } = await createDatabase());
    admin = await createAdmin(db);
  });
  const goal = {
    kind: 'lounge' as const,
    label: '2 visits',
    spend: 1000_00,
    period: 'quarter' as const,
    worth: 800_00,
  };
  const terms = { statementDay: 15, annualFee: 500_00, feeDate: '2020-10-10', skipsUnrewarded: true, goals: [] };

  async function owner(name: string) {
    const actor = await createMember(db, admin, name);
    const spaceId = await privateSpace(db, actor);
    const common = { spaceId, holder: null, openingBalance: 0, date: '2026-01-01' };
    const card = await createAccount(db, actor, { ...common, name: 'Card', kind: 'card' });
    const bank = await createAccount(db, actor, { ...common, name: 'Bank', kind: 'bank', openingBalance: 90_000_00 });
    const pay = (amount: number, date: string, category = 'Shopping') =>
      addEntry(db, actor, { type: 'expense', accountId: card, category, amount, date, description: category });
    const overview = () => rewards.cardOverview(db, actor, card, TODAY);
    return { actor, card, bank, pay, overview };
  }

  it('says how far each goal is, and whether the card pays for itself', async () => {
    const { actor, card, pay, overview } = await owner('goals');
    const zero = rule({ label: 'Fuel', categories: ['Fuel'], earn: 0 });
    await rewards.saveRewardPlan(db, actor, card, cashback({ rules: [zero] }));
    await pay(900_00, '2026-09-30');
    await pay(700_00, '2026-10-09');
    await pay(600_00, '2026-10-10');
    await pay(5000_00, '2026-12-01', 'Fuel');
    const fee = { kind: 'fee' as const, label: '', spend: 2000_00, period: 'year' as const, worth: null };
    await rewards.saveCardTerms(db, actor, card, { ...terms, goals: [fee, goal] });

    const found = await overview();
    expect(found.year).toEqual({ from: '2026-10-10', to: '2027-10-09', spent: 5600_00 });
    expect(found.financialYear).toEqual({ from: '2026-04-01', to: '2027-03-31', spent: 7200_00 });
    expect(found.quarter).toEqual({ from: '2026-10-01', to: '2026-12-31', spent: 6300_00 });
    expect(found.month.spent).toBe(5000_00);
    expect(found.statement).toEqual({ from: '2026-12-16', to: '2027-01-15', spent: 0 });
    // Fuel earns nothing, so it does not count.
    expect(found.goals).toMatchObject([
      { kind: 'fee', spent: 600_00, left: 1400_00, isReached: false },
      { kind: 'lounge', spent: 1300_00, left: 0, isReached: true },
    ]);
    // 1% of 600 since the fee, and the lounge, less the fee.
    expect(found.value).toEqual({ earned: 6_00, goals: 800_00, fee: 500_00, isFeeWaived: false, net: 306_00 });

    await rewards.saveCardTerms(db, actor, card, { ...terms, skipsUnrewarded: false, goals: [fee] });
    expect((await overview()).value).toMatchObject({ isFeeWaived: true, net: 6_00 });
    // The day of the bill stays when the rates go, and the other way round.
    await rewards.removeRewardPlan(db, actor, card);
    expect(await overview()).toMatchObject({ terms: { statementDay: 15 }, value: { earned: null, net: 0 } });
  });

  it('knows the last bill, and what of it is paid', async () => {
    const { actor, card, bank, pay, overview } = await owner('billed');
    await rewards.saveCardTerms(db, actor, card, terms);
    await pay(3000_00, '2026-12-10');
    await pay(400_00, '2026-12-16');
    expect((await overview()).billed).toEqual({ on: '2026-12-15', amount: 3000_00, open: 3000_00 });
    const move = { type: 'transfer' as const, accountId: bank, toAccountId: card, description: 'Bill' };
    await addEntry(db, actor, { ...move, amount: 1000_00, date: '2026-12-20' });
    expect((await overview()).billed.open).toBe(2000_00);
    await addEntry(db, actor, { ...move, amount: 2400_00, date: '2026-12-21' });
    expect((await overview()).billed.open).toBe(0);
  });

  it('tell on each transaction what it gave', async () => {
    const { actor, card, bank, pay } = await owner('each');
    await rewards.saveRewardPlan(
      db,
      actor,
      card,
      cashback({ kind: 'points', earn: 4, per: 150_00, pointValue: 2500, statementDay: 5 })
    );
    const ids = [await pay(450_00, '2026-12-05'), await pay(100_00, '2026-12-06')];
    const cash = await addEntry(db, actor, {
      type: 'expense',
      accountId: bank,
      category: 'Fun',
      amount: 900_00,
      date: '2026-12-05',
      description: 'Not by card',
    });
    const rows = [...ids, cash].map((id, index) => ({
      id,
      accountId: index < 2 ? card : bank,
      date: index === 1 ? '2026-12-06' : '2026-12-05',
    }));
    expect((await rewards.withRewards(db, rows)).map(row => row.reward)).toEqual([
      { kind: 'points', amount: 12, worth: 3_00 },
      { kind: 'points', amount: 0, worth: 0 },
      undefined,
    ]);
    expect(await rewards.withRewards(db, [])).toEqual([]);
  });

  it('refuse a goal for a fee there is not, and strangers', async () => {
    const { actor, card } = await owner('strict');
    const stranger = await owner('other');
    const fee = { kind: 'fee' as const, label: '', spend: 1, period: 'year' as const, worth: null };
    const save = (more: object, who = actor) => rewards.saveCardTerms(db, who, card, { ...terms, ...more });
    await expect(save({ annualFee: 0, goals: [fee] })).rejects.toThrow('Enter the yearly fee first');
    await expect(save({ goals: [fee, fee] })).rejects.toThrow('only have one goal');
    await expect(save({}, stranger.actor)).rejects.toThrow('not found');
    await expect(rewards.cardOverview(db, stranger.actor, card, TODAY)).rejects.toThrow('not found');
    await expect(save({}, { ...actor, via: 'ai' })).rejects.toThrow('assistant');
  });
});
