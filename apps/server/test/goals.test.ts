import type { GoalInput } from '@richebutler/contract';
import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import * as access from '@/core/access';
import type { Actor } from '@/core/actor';
import { getEntry, updateEntry } from '@/core/edit';
import { setFeature } from '@/core/features';
import * as goals from '@/core/goals';
import { createAccount, listAccounts, listTransactions, setDeleted } from '@/core/ledger';
import { addTransaction, OTHER_SPACE } from '@/core/moves';
import { changeMember, createFamilySpace } from '@/core/spaces';
import { getToday } from '@/core/today';
import type { Database } from '@/db/client';
import { ledgerTransaction } from '@/db/schema';
import { APP_URL, createAdmin, createDatabase, createMember, openAccount, privateSpace, tokenOf } from './helpers';

let db: Database;
let admin: Actor;

beforeAll(async () => {
  ({ db } = await createDatabase());
  admin = await createAdmin(db);
});

const TODAY = '2026-12-26';

/** Two people with money of their own, and a family space they share. */
async function couple(names: [string, string], role: 'editor' | 'viewer' = 'editor') {
  const [one, two] = [await createMember(db, admin, names[0]), await createMember(db, admin, names[1])];
  const banks = [];
  for (const actor of [one, two]) {
    banks.push(await openAccount(db, actor, await privateSpace(db, actor), 'Own bank', 1_00_000_00));
  }
  const family = (await createFamilySpace(db, one, 'Home')).id;
  const invite = await access.createInvite(db, one, APP_URL, { spaceId: family, role });
  await access.acceptInvite(db, two, tokenOf(invite.url));
  const joint = await openAccount(db, one, family, 'Joint', 5_000_00);
  const move = (actor: Actor, accountId: string, toAccountId: string, amount: number) =>
    addTransaction(db, actor, {
      type: 'transfer',
      accountId,
      toAccountId,
      amount,
      date: '2026-12-20',
      description: 'For the trip',
    });
  const balances = async (actor: Actor) =>
    Object.fromEntries(
      (await listAccounts(db, actor, 'all')).filter(item => item.kind !== 'cash').map(item => [item.name, item.balance])
    );
  const rows = async (actor: Actor) =>
    (
      await listTransactions(db, actor, {
        space: 'all',
        search: 'trip',
        type: 'all',
        sort: 'date',
        direction: 'asc',
        page: 1,
        pageSize: 50,
      })
    ).rows;
  const list = (actor = one) => goals.listGoals(db, actor, 'all', TODAY);
  return { one, two, banks: banks as [string, string], family, joint, move, balances, rows, list };
}

describe('moving money between spaces', () => {
  it('changes both spaces, and shows each only its own side', async () => {
    const { one, two, banks, joint, move, balances, rows } = await couple(['asha', 'ravi']);
    const before = (await getToday(db, one, 'all', TODAY)).netWorth;
    await move(one, banks[0], joint, 20_000_00);
    expect(await balances(one)).toEqual({ 'Own bank': 80_000_00, Joint: 25_000_00 });
    expect(await getToday(db, one, 'all', TODAY)).toMatchObject({ netWorth: before, income: 0, spent: 0 });
    expect(await rows(one)).toHaveLength(2);
    const seen = await rows(two);
    expect(seen).toMatchObject([
      { account: OTHER_SPACE, category: 'Joint', amount: 20_000_00, acrossSpaces: true, type: 'transfer' },
    ]);
    expect(JSON.stringify(seen)).not.toMatch(/Own bank/);
    expect(JSON.stringify(seen)).not.toContain(banks[0]);
  });

  it('is deleted and restored as one, only by someone who may change both spaces', async () => {
    const { one, two, banks, joint, move, balances, rows } = await couple(['bala', 'chitra']);
    const sent = await move(one, banks[0], joint, 20_000_00);
    const [received] = await rows(two);
    await expect(setDeleted(db, two, received!.id, true)).rejects.toThrow(/person who moved it/);
    await expect(setDeleted(db, { ...one, via: 'ai' }, sent, true)).rejects.toMatchObject({ kind: 'forbidden' });
    expect((await balances(one)).Joint).toBe(25_000_00);
    // From either side.
    await setDeleted(db, one, received!.id, true);
    expect(await balances(one)).toEqual({ 'Own bank': 1_00_000_00, Joint: 5_000_00 });
    await setDeleted(db, one, sent, false);
    expect(await balances(one)).toEqual({ 'Own bank': 80_000_00, Joint: 25_000_00 });
  });

  it('cannot be edited, or made without the right to change both spaces', async () => {
    const { one, two, banks, joint, move, balances } = await couple(['deepa', 'esha'], 'viewer');
    const id = await move(one, banks[0], joint, 1_000_00);
    await expect(getEntry(db, one, id)).rejects.toThrow(/Delete it and add it again/);
    const entry = {
      type: 'expense',
      accountId: banks[0],
      category: 'Fuel',
      amount: 1,
      date: TODAY,
      description: 'x',
    } as const;
    await expect(updateEntry(db, one, id, entry)).rejects.toThrow(/Delete it and add it again/);
    await expect(move(two, banks[1], joint, 1_00)).rejects.toMatchObject({ kind: 'forbidden' });
    await expect(move(two, banks[1], banks[0], 1_00)).rejects.toMatchObject({ kind: 'missing' });
    await expect(move({ ...one, via: 'ai' }, banks[0], joint, 1_00)).rejects.toMatchObject({ kind: 'forbidden' });
    await expect(move(one, banks[0], joint, -5)).rejects.toThrow(/above zero/);
    expect(await balances(one)).toEqual({ 'Own bank': 99_000_00, Joint: 6_000_00 });
    // Every half has its other half.
    const halves = await db.select().from(ledgerTransaction).where(eq(ledgerTransaction.description, 'For the trip'));
    expect(halves.filter(row => row.moveId).length % 2).toBe(0);
  });
});

describe('goals', () => {
  it('work out what is needed each month', () => {
    expect(goals.monthlyNeed(1_20_000_00, '2026-12-26', '2027-12-26')).toBe(10_000_00);
    expect(goals.monthlyNeed(1_20_000_00, '2026-12-26', '2027-12-27')).toBe(9_231_00);
    expect(goals.monthlyNeed(500_00, '2026-12-26', '2026-12-30')).toBe(500_00);
    expect(goals.monthlyNeed(500_00, '2026-12-26', '2026-12-25')).toBeNull();
    expect(goals.monthlyNeed(500_00, '2026-12-26', null)).toBeNull();
    expect(goals.monthlyNeed(0, '2026-12-26', '2027-12-26')).toBeNull();
  });

  it('show who put in how much, from moves and by hand', async () => {
    const { one, two, banks, family, move, list } = await couple(['farah', 'gopal']);
    const pot = await openAccount(db, one, family, 'Trip pot', 2_000_00);
    const input: GoalInput = {
      name: 'Goa',
      target: 1_00_000_00,
      targetDate: '2027-04-26',
      accountIds: [pot],
    };
    const { id } = await goals.createGoal(db, one, { ...input, spaceId: family });
    await move(one, banks[0], pot, 30_000_00);
    await move(two, banks[1], pot, 10_000_00);
    await goals.addGoalEntry(db, two, id, { date: TODAY, person: 'GOPAL ', amount: 5_000_00 });
    await goals.addGoalEntry(db, two, id, { date: TODAY, person: 'Papa', amount: 3_000_00 });
    const [found] = await list(two);
    expect(found).toMatchObject({ saved: 50_000_00, monthly: 12_500_00, canEdit: true, finished: false });
    expect(found!.shares).toEqual([
      { person: 'farah', amount: 30_000_00 },
      { person: 'GOPAL ', amount: 15_000_00 },
      { person: 'Papa', amount: 3_000_00 },
      { person: 'Shared money', amount: 2_000_00 },
    ]);
    // Taking money back lowers that person's share.
    await move(one, pot, banks[0], 5_000_00);
    expect((await list())[0]!.shares[0]).toEqual({ person: 'farah', amount: 25_000_00 });
    // Someone who left still has a share in what is there.
    await changeMember(db, one, family, two.userId, null);
    expect((await list())[0]!.saved).toBe(45_000_00);
    expect(await list(two)).toEqual([]);
  });

  it('use an account only once, unless the other goal is finished', async () => {
    const { one, family, banks, joint, list } = await couple(['hari', 'indu']);
    const make = (name: string, accountIds: string[], spaceId = family) =>
      goals.createGoal(db, one, { spaceId, name, target: 100, targetDate: null, accountIds });
    const { id } = await make('First', [joint]);
    await expect(make('Second', [joint])).rejects.toThrow(/another goal/);
    await expect(make('Second', [banks[0]])).rejects.toThrow(/same space/);
    const card = await createAccount(db, one, {
      spaceId: family,
      name: 'Card',
      kind: 'card',
      holder: null,
      openingBalance: 0,
      date: TODAY,
    });
    await expect(make('Second', [card])).rejects.toThrow(/card cannot/);
    expect(await list()).toHaveLength(1);
    await goals.finishGoal(db, one, id, true);
    await expect(goals.addGoalEntry(db, one, id, { date: TODAY, person: 'x', amount: 1 })).rejects.toThrow(/finished/);
    await make('Second', [joint]);
    await goals.finishGoal(db, one, id, false);
    const found = await list();
    expect(found.find(item => item.name === 'First')!.accounts).toEqual([]);
    expect(found.find(item => item.name === 'Second')!.saved).toBe(5_000_00);
  });

  it('never go below zero by hand, and leave accounts alone when deleted', async () => {
    const { one, family, joint, list, balances } = await couple(['jaya', 'kiran']);
    const input = { name: 'Bike', target: 1_000_00, targetDate: null, accountIds: [joint] };
    const { id } = await goals.createGoal(db, one, { ...input, spaceId: family });
    const add = (amount: number) => goals.addGoalEntry(db, one, id, { date: TODAY, person: 'Jaya', amount });
    await expect(add(-1)).rejects.toThrow(/More would be taken out/);
    await add(500_00);
    await add(-200_00);
    const entries = await goals.listGoalEntries(db, one, id);
    const first = entries.find(item => item.amount > 0)!;
    await expect(goals.removeGoalEntry(db, one, id, first.id)).rejects.toThrow(/More would be taken out/);
    await goals.updateGoal(db, one, id, { ...input, name: 'Scooter', accountIds: [] });
    expect((await list())[0]).toMatchObject({ name: 'Scooter', saved: 300_00, accounts: [] });
    await goals.deleteGoal(db, one, id);
    expect(await list()).toEqual([]);
    expect((await balances(one)).Joint).toBe(5_000_00);
  });

  it('are private to their space, and only changed by editors while turned on', async () => {
    const { one, two, family } = await couple(['lata', 'mohan'], 'viewer');
    const input = { name: 'House', target: 100, targetDate: null, accountIds: [] };
    const { id } = await goals.createGoal(db, one, { ...input, spaceId: family });
    await goals.addGoalEntry(db, one, id, { date: TODAY, person: 'Lata', amount: 1 });
    const [entry] = await goals.listGoalEntries(db, one, id);
    const changes = (who: Actor) => [
      () => goals.updateGoal(db, who, id, input),
      () => goals.finishGoal(db, who, id, true),
      () => goals.deleteGoal(db, who, id),
      () => goals.addGoalEntry(db, who, id, { date: TODAY, person: 'x', amount: 1 }),
      () => goals.removeGoalEntry(db, who, id, entry!.id),
    ];
    const refused = async (who: Actor, kind: string) => {
      for (const change of changes(who)) await expect(change()).rejects.toMatchObject({ kind });
      await expect(goals.createGoal(db, who, { ...input, spaceId: family })).rejects.toMatchObject({ kind });
    };
    await refused(two, 'forbidden');
    await refused(admin, 'missing');
    await refused({ ...one, via: 'ai' }, 'forbidden');
    expect(await goals.listGoalEntries(db, two, id)).toHaveLength(1);
    await expect(goals.listGoalEntries(db, admin, id)).rejects.toMatchObject({ kind: 'missing' });
    await setFeature(db, admin, 'goals', false);
    await refused(one, 'forbidden');
    await setFeature(db, admin, 'goals', true);
  });
});
