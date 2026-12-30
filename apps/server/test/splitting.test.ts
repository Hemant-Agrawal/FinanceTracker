import type { SplitInput } from '@richebutler/contract';
import { beforeAll, describe, expect, it } from 'vitest';
import * as access from '@/core/access';
import type { Actor } from '@/core/actor';
import { getEntry } from '@/core/edit';
import { setFeature } from '@/core/features';
import { createGoal } from '@/core/goals';
import { addEntry, createAccount, listAccounts, listBooks, listTransactions, setDeleted } from '@/core/ledger';
import { getNetWorth } from '@/core/net-worth';
import { listNotifications } from '@/core/notifications';
import { changeMember, createFamilySpace, listSpaces } from '@/core/spaces';
import { settle, splitAmount } from '@/core/split-math';
import * as splitting from '@/core/splitting';
import { getToday } from '@/core/today';
import type { Database } from '@/db/client';
import {
  APP_URL,
  createAdmin,
  createDatabase,
  createMember,
  openAccount,
  privateSpace,
  tokenOf,
  textOf,
} from './helpers';

describe('dividing an amount', () => {
  const total = (shares: { amount: number }[]) => shares.reduce((sum, share) => sum + share.amount, 0);

  it('never loses or adds a paisa', () => {
    expect(splitAmount(100_00, { type: 'equal', personIds: ['a', 'b', 'c'] })).toEqual([
      { personId: 'a', amount: 33_34 },
      { personId: 'b', amount: 33_33 },
      { personId: 'c', amount: 33_33 },
    ]);
    for (let amount = 1; amount < 200; amount += 7) {
      for (const value of [1, 2, 3, 7]) {
        const parts = ['a', 'b', 'c', 'd'].map((personId, index) => ({ personId, value: value * index + 1 }));
        expect(total(splitAmount(amount, { type: 'parts', parts }))).toBe(amount);
      }
    }
    // Two paise cannot reach three people.
    expect(splitAmount(2, { type: 'equal', personIds: ['a', 'b', 'c'] })).toHaveLength(2);
  });

  it('takes parts and exact amounts, and refuses what does not fit', () => {
    const parts = (type: 'parts' | 'exact', ...values: number[]): SplitInput => ({
      type,
      parts: values.map((value, index) => ({ personId: String(index), value })),
    });
    expect(splitAmount(900, parts('parts', 2, 1, 0)).map(share => share.amount)).toEqual([600, 300]);
    expect(splitAmount(900, parts('exact', 850, 50, 0)).map(share => share.amount)).toEqual([850, 50]);
    expect(() => splitAmount(900, parts('exact', 850, 49))).toThrow(/do not add up/);
    expect(() => splitAmount(900, parts('exact', 1000, -100))).toThrow(/below zero/);
    expect(() => splitAmount(900, parts('parts', 0, 0))).toThrow(/at least one/);
    expect(() => splitAmount(900, { type: 'equal', personIds: [] })).toThrow(/Choose who/);
    expect(() => splitAmount(900, { type: 'equal', personIds: ['a', 'a'] })).toThrow(/twice/);
  });

  it('settles everything with few payments', () => {
    const debts = settle([
      { personId: 'a', balance: 300 },
      { personId: 'b', balance: -100 },
      { personId: 'c', balance: -250 },
      { personId: 'd', balance: 50 },
    ]);
    expect(debts).toEqual([
      { from: 'c', to: 'a', amount: 250 },
      { from: 'b', to: 'a', amount: 50 },
      { from: 'b', to: 'd', amount: 50 },
    ]);
    expect(settle([])).toEqual([]);
    expect(settle([{ personId: 'a', balance: 0 }])).toEqual([]);
  });
});

let db: Database;
let admin: Actor;

beforeAll(async () => {
  ({ db } = await createDatabase());
  admin = await createAdmin(db);
});

const TODAY = '2026-12-26';

/** Two friends with a login, and one without. */
async function trip(names: [string, string]) {
  const [one, two] = [await createMember(db, admin, names[0]), await createMember(db, admin, names[1])];
  const banks: string[] = [];
  for (const actor of [one, two]) {
    banks.push(await openAccount(db, actor, await privateSpace(db, actor), 'Bank', 1_00_000_00));
  }
  const { id } = await splitting.createGroup(db, one, 'Goa', ['Meera']);
  const invite = await access.createInvite(db, one, APP_URL, { spaceId: id, role: 'editor' });
  await access.acceptInvite(db, two, tokenOf(invite.url));
  const get = (actor = one) => splitting.getGroup(db, actor, id);
  const people = (await get()).people;
  const [p1, p2, p3] = [names[0], names[1], 'Meera'].map(name => people.find(person => person.name === name)!.id);
  const spend = (
    actor: Actor,
    paidById: string,
    amount: number,
    accountId: string | null = null,
    ids = [p1!, p2!, p3!]
  ) =>
    splitting.addShared(db, actor, id, {
      date: '2026-12-20',
      description: 'Dinner',
      amount,
      category: 'Eating out',
      paidById,
      split: { type: 'equal', personIds: ids },
      accountId,
    });
  const balances = async (actor = one) =>
    Object.fromEntries((await get(actor)).people.map(item => [item.name, item.balance]));
  const books = async (actor: Actor) =>
    Object.fromEntries(
      (await listBooks(db, actor, 'all')).filter(item => item.kind !== 'cash').map(item => [item.name, item.balance])
    );
  const rows = async (actor: Actor, search = '') =>
    (
      await listTransactions(db, actor, {
        space: 'all',
        search,
        type: 'all',
        sort: 'date',
        direction: 'asc',
        page: 1,
        pageSize: 100,
      })
    ).rows;
  const shared = async (actor: Actor) => (await splitting.listShared(db, actor, id, { page: 1, pageSize: 50 })).rows;
  return {
    one,
    two,
    banks: banks as [string, string],
    id,
    p1: p1!,
    p2: p2!,
    p3: p3!,
    get,
    spend,
    balances,
    books,
    rows,
    shared,
  };
}

describe('shared expenses', () => {
  it('land in each person’s own books, with the payer owed the rest', async () => {
    const { one, two, banks, p1, spend, balances, books, get, shared, rows } = await trip(['asha', 'ravi']);
    await spend(one, p1, 3_000_00, banks[0]);
    expect(await balances()).toEqual({ asha: 2_000_00, Meera: -1_000_00, ravi: -1_000_00 });
    expect((await get()).debts.map(debt => debt.amount)).toEqual([1_000_00, 1_000_00]);
    // The person who looks comes first, also in their own books.
    expect(new Set((await rows(one, 'Dinner')).map(row => row.people[0]))).toEqual(new Set(['asha']));
    expect((await rows(two, 'Dinner'))[0]!.people.toSorted()).toEqual(['Meera', 'asha', 'ravi']);
    // Asha really spent 1,000: her bank lost 3,000, and the group owes her 2,000.
    expect(await books(one)).toEqual({ Bank: 97_000_00, 'Splitting: Goa': 2_000_00 });
    expect(await books(two)).toEqual({ Bank: 1_00_000_00, 'Splitting: Goa': -1_000_00 });
    for (const actor of [one, two]) {
      expect(await getToday(db, actor, 'all', TODAY)).toMatchObject({
        spent: 1_000_00,
        income: 0,
        netWorth: 99_000_00,
      });
    }
    expect((await shared(one))[0]).toMatchObject({ money: 'done', amount: 3_000_00, addedBy: 'asha' });
    expect((await shared(two))[0]).toMatchObject({ money: 'none' });
    expect((await splitting.listGroups(db, two))[0]).toMatchObject({ name: 'Goa', people: 3, balance: -1_000_00 });
  });

  it('are settled by payments, where each side says which account it was', async () => {
    const { one, two, banks, id, p1, p2, spend, balances, books, shared } = await trip(['bala', 'chitra']);
    await spend(one, p1, 3_000_00, banks[0]);
    await splitting.addShared(db, two, id, {
      date: TODAY,
      amount: 1_000_00,
      fromId: p2,
      toId: p1,
      accountId: banks[1],
    });
    expect(await balances()).toMatchObject({ bala: 1_000_00, chitra: 0 });
    expect(await books(two)).toEqual({ Bank: 99_000_00, 'Splitting: Goa': 0 });
    // Bala has not said where it arrived yet, so the group still seems to owe 2,000.
    expect(await books(one)).toEqual({ Bank: 97_000_00, 'Splitting: Goa': 2_000_00 });
    const payment = (await shared(one)).find(item => item.kind === 'payment')!;
    expect(payment.money).toBe('todo');
    await splitting.recordMoney(db, one, payment.id, banks[0]);
    expect(await books(one)).toEqual({ Bank: 98_000_00, 'Splitting: Goa': 1_000_00 });
    await splitting.unrecordMoney(db, one, payment.id);
    expect(await books(one)).toEqual({ Bank: 97_000_00, 'Splitting: Goa': 2_000_00 });
    // Settling up is not income or spending.
    expect(await getToday(db, two, 'all', TODAY)).toMatchObject({ spent: 1_000_00, income: 0 });
    // Already imported from the bank: nothing is added, and it is not asked again.
    await splitting.recordMoney(db, one, payment.id, null);
    expect((await books(one)).Bank).toBe(97_000_00);
    expect((await shared(one)).find(item => item.kind === 'payment')!.money).toBe('done');
  });

  it('are never listed as an account, only in what someone has altogether', async () => {
    const { one, banks, id, p1, spend } = await trip(['uma', 'varun']);
    await spend(one, p1, 3_000_00, banks[0]);
    const names = (await listAccounts(db, one, 'all')).map(item => item.name);
    expect(names).toEqual(['Bank', 'Cash']);
    const { owned, net } = await getNetWorth(db, one, 'all');
    expect(net).toBe(99_000_00);
    expect(owned.find(group => group.key === 'lent')?.items).toMatchObject([{ name: 'Goa', groupId: id }]);
  });

  it('are paid back by a transaction that came with a bank statement', async () => {
    const { one, two, banks, id, p1, p2, spend, books, shared, rows } = await trip(['wasim', 'xena']);
    await spend(one, p1, 3_000_00, banks[0]);
    await splitting.addShared(db, two, id, { date: TODAY, amount: 1_000_00, fromId: p2, toId: p1, accountId: null });
    const add = (type: 'income' | 'expense', amount: number, date: string) =>
      addEntry(db, one, {
        type,
        accountId: banks[0]!,
        category: 'Other income',
        amount,
        date,
        description: 'UPI XENA',
      });
    const paidBack = await add('income', 1_000_00, '2026-12-27');
    await add('income', 1_000_00, '2026-11-01');
    await add('income', 999_00, TODAY);
    const payment = (await shared(one)).find(item => item.kind === 'payment')!;
    expect(await splitting.moneyMatches(db, one, payment.id)).toMatchObject([
      { id: paidBack, account: 'Bank', amount: 1_000_00 },
    ]);
    // It is about their own books, so nobody else gets there.
    expect(await splitting.moneyMatches(db, two, payment.id)).toEqual([]);
    await expect(splitting.recordMatch(db, two, payment.id, paidBack)).rejects.toMatchObject({ kind: 'missing' });
    await expect(splitting.moneyMatches(db, admin, payment.id)).rejects.toMatchObject({ kind: 'missing' });

    const income = async () => (await getToday(db, one, 'all', '2026-12-31')).income;
    const before = [await books(one), await income()];
    await splitting.recordMatch(db, one, payment.id, paidBack);
    expect(await books(one)).toEqual({ Bank: (before[0] as Record<string, number>).Bank, 'Splitting: Goa': 1_000_00 });
    // Money that came back is no income.
    expect(await income()).toBe((before[1] as number) - 1_000_00);
    expect((await rows(one, 'xena')).find(row => row.id === paidBack)).toMatchObject({
      type: 'transfer',
      category: 'Bank',
      amount: 1_000_00,
      date: '2026-12-27',
      split: { groupId: id },
    });
    expect(await splitting.moneyMatches(db, one, payment.id)).toEqual([]);
    await expect(setDeleted(db, one, paidBack, true)).rejects.toThrow(/under Splitting/);

    // Deleted and brought back with the payment, and free again when it was the wrong one.
    await splitting.setSharedDeleted(db, two, payment.id, true);
    expect((await rows(one, 'xena')).find(row => row.id === paidBack)).toMatchObject({ type: 'income' });
    await splitting.setSharedDeleted(db, two, payment.id, false);
    expect((await books(one))['Splitting: Goa']).toBe(1_000_00);
    const change = { date: TODAY, amount: 900_00, fromId: p2!, toId: p1!, accountId: null };
    await expect(splitting.updateShared(db, two, payment.id, change)).rejects.toThrow(/already there/);
    await splitting.unrecordMoney(db, one, payment.id);
    expect([await books(one), await income()]).toEqual(before);
    expect((await shared(one)).find(item => item.kind === 'payment')!.money).toBe('todo');
  });

  it('follow every change, delete and undo in everyone’s books', async () => {
    const { one, two, banks, p1, p2, spend, books, balances, rows } = await trip(['deepa', 'esha']);
    const { id } = await spend(one, p1, 3_000_00, banks[0]);
    await splitting.updateShared(db, two, id, {
      date: '2026-12-21',
      description: 'Dinner and drinks',
      amount: 4_000_00,
      category: 'Fun',
      paidById: p1,
      split: {
        type: 'exact',
        parts: [
          { personId: p1, value: 1_000_00 },
          { personId: p2, value: 3_000_00 },
        ],
      },
      accountId: null,
    });
    expect(await balances()).toEqual({ deepa: 3_000_00, Meera: 0, esha: -3_000_00 });
    expect(await books(one)).toEqual({ Bank: 96_000_00, 'Splitting: Goa': 3_000_00 });
    expect(await books(two)).toEqual({ Bank: 1_00_000_00, 'Splitting: Goa': -3_000_00 });
    expect(await rows(two, 'dinner')).toMatchObject([
      { description: 'Dinner and drinks', category: 'Fun', amount: -3_000_00, date: '2026-12-21' },
    ]);
    await splitting.setSharedDeleted(db, one, id, true);
    expect(await books(one)).toEqual({ Bank: 1_00_000_00, 'Splitting: Goa': 0 });
    expect(await rows(two, 'dinner')).toEqual([]);
    await splitting.setSharedDeleted(db, one, id, false);
    // The bank account is still known.
    expect(await books(one)).toEqual({ Bank: 96_000_00, 'Splitting: Goa': 3_000_00 });
    expect(await books(two)).toEqual({ Bank: 1_00_000_00, 'Splitting: Goa': -3_000_00 });
    // Someone else paid after all, so no money left Deepa's bank.
    await splitting.updateShared(db, one, id, {
      date: '2026-12-21',
      description: 'Dinner',
      amount: 4_000_00,
      category: 'Fun',
      paidById: p2,
      split: { type: 'equal', personIds: [p1, p2] },
      accountId: null,
    });
    expect(await books(one)).toEqual({ Bank: 1_00_000_00, 'Splitting: Goa': -2_000_00 });
  });

  it('cannot be changed from the transactions they made', async () => {
    const { one, p1, banks, spend, rows } = await trip(['farah', 'gopal']);
    await spend(one, p1, 300_00, banks[0]);
    const made = await rows(one, 'dinner');
    expect(made).toHaveLength(2);
    for (const { id } of made) {
      await expect(setDeleted(db, one, id, true)).rejects.toThrow(/under Splitting/);
      await expect(getEntry(db, one, id)).rejects.toThrow(/under Splitting/);
    }
  });

  it('refuse accounts and people that are not theirs', async () => {
    const { one, two, banks, id, p1, p2, spend } = await trip(['hari', 'indu']);
    await expect(spend(one, p1, 300_00, banks[1])).rejects.toThrow(/private space/);
    await expect(spend(one, p2, 300_00, banks[0])).rejects.toThrow(/did not pay/);
    await expect(spend(one, p1, 0)).rejects.toThrow(/above zero/);
    const other = await trip(['jaya', 'kiran']);
    await expect(spend(one, other.p1, 300_00)).rejects.toThrow(/people of this group/);
    await expect(spend(one, p1, 300_00, null, [p1, other.p1])).rejects.toThrow(/people of this group/);
    const same = { date: TODAY, amount: 1, fromId: p1, toId: p1, accountId: null };
    await expect(splitting.addShared(db, one, id, same)).rejects.toThrow(/two different/);
    // Nothing was half saved.
    expect((await splitting.listShared(db, two, id, { page: 1, pageSize: 5 })).total).toBe(0);
  });
});

describe('groups', () => {
  it('stay closed to outsiders, viewers and assistants, and hold no accounts', async () => {
    const { one, two, id, p1, p3, spend } = await trip(['lata', 'mohan']);
    const { id: entryId } = await spend(one, p1, 300_00);
    const input = { date: TODAY, amount: 1, fromId: p1, toId: p3, accountId: null };
    const reads = (who: Actor) => [
      () => splitting.getGroup(db, who, id),
      () => splitting.listShared(db, who, id, { page: 1, pageSize: 5 }),
    ];
    const writes = (who: Actor) => [
      () => splitting.addShared(db, who, id, input),
      () => splitting.updateShared(db, who, entryId, input),
      () => splitting.setSharedDeleted(db, who, entryId, true),
      () => splitting.addPerson(db, who, id, 'New'),
      () => splitting.removePerson(db, who, id, p3),
      () => splitting.deleteGroup(db, who, id),
    ];
    for (const run of [...reads(admin), ...writes(admin), () => splitting.recordMoney(db, admin, entryId, null)]) {
      await expect(run()).rejects.toMatchObject({ kind: 'missing' });
    }
    expect(await splitting.listGroups(db, admin)).toEqual([]);
    const assistant: Actor = { ...one, via: 'ai' };
    for (const run of [...reads(assistant), ...writes(assistant), () => splitting.listGroups(db, assistant)]) {
      await expect(run()).rejects.toMatchObject({ kind: 'forbidden' });
    }
    await changeMember(db, one, id, two.userId, 'viewer');
    for (const run of reads(two)) await expect(run()).resolves.toBeDefined();
    for (const run of writes(two)) await expect(run()).rejects.toMatchObject({ kind: 'forbidden' });

    // Groups never show up among spaces with money.
    expect((await listSpaces(db, one)).map(item => item.kind)).toEqual(['private']);
    const account = { spaceId: id, name: 'x', kind: 'bank', holder: null, openingBalance: 0, date: TODAY } as const;
    await expect(createAccount(db, one, account)).rejects.toThrow(/never accounts/);
    const goal = { spaceId: id, name: 'x', target: 1, targetDate: null, accountIds: [] };
    await expect(createGoal(db, one, goal)).rejects.toThrow(/cannot have goals/);
    await setFeature(db, admin, 'splitting', false);
    for (const run of [...reads(one), ...writes(one)]) await expect(run()).rejects.toMatchObject({ kind: 'forbidden' });
    await setFeature(db, admin, 'splitting', true);
  });

  it('hand a friend’s name and history over by invite', async () => {
    const { one, two, id, p1, p2, p3, spend, get, books } = await trip(['nina', 'omar']);
    await spend(one, p1, 3_000_00);
    const invite = () => access.createInvite(db, one, APP_URL, { spaceId: id, role: 'editor', personId: p3 });
    const [first, second] = [await invite(), await invite()];
    const meera = await createMember(db, admin, 'meera-login');
    await access.acceptInvite(db, meera, tokenOf(first.url));
    const detail = await get(meera);
    expect(detail.me).toBe(p3);
    expect(detail.people).toHaveLength(3);
    expect(await books(meera)).toEqual({ 'Splitting: Goa': -1_000_00 });
    await expect(invite()).rejects.toThrow(/already has a login/);
    await expect(access.createInvite(db, one, APP_URL, { spaceId: id, role: 'editor', personId: p2 })).rejects.toThrow(
      /already has a login/
    );
    // An older invite for the same name cannot take it over.
    const late = await createMember(db, admin, 'late');
    await access.acceptInvite(db, late, tokenOf(second.url));
    expect((await get(late)).me).not.toBe(p3);
    expect((await get()).people).toHaveLength(4);

    // Someone who leaves keeps their books, and gets their place back later.
    await changeMember(db, two, id, two.userId, null);
    await spend(one, p1, 300_00, null, [p1, p2]);
    expect((await get()).people.find(person => person.id === p2)).toMatchObject({
      isMember: false,
      balance: -1_150_00,
    });
    expect(await books(two)).toMatchObject({ 'Splitting: Goa': -1_000_00 });
    const back = await access.createInvite(db, one, APP_URL, { spaceId: id, role: 'viewer' });
    await access.acceptInvite(db, two, tokenOf(back.url));
    expect((await get(two)).me).toBe(p2);
    expect(await books(two)).toMatchObject({ 'Splitting: Goa': -1_150_00 });
  });

  it('list what two people paid for each other, over all groups', async () => {
    const { one, two, id, p1, p2, p3, spend } = await trip(['nila', 'omar']);
    const between = async (actor: Actor, key: string) =>
      (await splitting.listBetween(db, actor, key, { page: 1, pageSize: 10 })).rows;
    await spend(one, p1, 300_00);
    await spend(two, p2, 600_00);
    await spend(one, p1, 90_00, null, [p1, p3]);
    const other = await splitting.createGroup(db, one, 'Flat', ['meera']);
    const flat = await splitting.getGroup(db, one, other.id);
    const [me, friend] = [flat.me!, flat.people.find(person => person.id !== flat.me)!.id];
    await splitting.addShared(db, one, other.id, {
      date: '2026-12-22',
      amount: 40_00,
      fromId: friend,
      toId: me,
      accountId: null,
    });

    // The dinner Omar paid for Meera is between those two.
    const withMeera = await between(one, 'meera');
    expect(withMeera.map(item => [item.kind, item.effect, item.paidByMe, item.group.name])).toEqual([
      ['payment', -40_00, false, 'Flat'],
      ['expense', 45_00, true, 'Goa'],
      ['expense', 100_00, true, 'Goa'],
    ]);
    expect((await between(one, two.userId)).map(item => item.effect)).toEqual([-200_00, 100_00]);
    expect((await between(two, one.userId)).map(item => item.effect)).toEqual([200_00, -100_00]);
    // Omar is not in the flat, so he sees nothing of it.
    expect((await between(two, 'meera')).map(item => item.group.id)).toEqual([id]);
    await expect(between(two, 'nobody')).rejects.toThrow(/not found/);
    expect(await splitting.listBetween(db, one, 'meera', { page: 2, pageSize: 2 })).toMatchObject({
      total: 3,
      pageCount: 2,
      rows: [{ effect: 100_00 }],
    });
  });

  it('let friends be added and removed, and are deleted only when settled', async () => {
    const { one, id, p1, p3, spend, get, books, balances, rows } = await trip(['pia', 'qadir']);
    await expect(splitting.addPerson(db, one, id, 'MEERA')).rejects.toThrow(/already someone/);
    const extra = await splitting.addPerson(db, one, id, 'Papa');
    await splitting.removePerson(db, one, id, extra.id);
    const { id: entryId } = await spend(one, p1, 300_00, null, [p1, p3]);
    await expect(splitting.removePerson(db, one, id, p3)).rejects.toThrow(/part of an expense/);
    await expect(splitting.removePerson(db, one, id, p1)).rejects.toThrow(/has a login/);
    await expect(splitting.deleteGroup(db, one, id)).rejects.toThrow(/Settle up first/);
    await splitting.addShared(db, one, id, { date: TODAY, amount: 150_00, fromId: p3, toId: p1, accountId: null });
    expect(await balances()).toMatchObject({ pia: 0, Meera: 0 });
    expect((await get()).debts).toEqual([]);
    await splitting.deleteGroup(db, one, id);
    await expect(splitting.recordMoney(db, one, entryId, null)).rejects.toMatchObject({ kind: 'missing' });
    // Everyone was settled, so nobody owes anything any more. Own transactions stay.
    expect(await books(one)).toEqual({ Bank: 1_00_000_00 });
    expect(await rows(one, 'dinner')).toHaveLength(1);
  });

  it('tell the others without naming an amount, and also work in a family', async () => {
    const { one, two, p1, spend } = await trip(['rosa', 'sam']);
    await spend(one, p1, 1_234_00);
    const { rows: seen } = await listNotifications(db, two, { unreadOnly: false, page: 1, pageSize: 5 });
    expect(seen[0]!.title).toBe('rosa added Dinner to Goa');
    expect(textOf(seen)).not.toMatch(/1234|1,234/);

    const family = await createFamilySpace(db, one, 'Home');
    const { people, me } = await splitting.getGroup(db, one, family.id);
    expect(people).toMatchObject([{ id: me, name: 'rosa', isMember: true, balance: 0 }]);
    await expect(splitting.deleteGroup(db, one, family.id)).rejects.toThrow(/Only a group/);
    await expect(splitting.getGroup(db, one, await privateSpace(db, one))).rejects.toMatchObject({ kind: 'missing' });
  });
});
