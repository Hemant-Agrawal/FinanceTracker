import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import * as access from '@/core/access';
import type { Actor } from '@/core/actor';
import { getEntry } from '@/core/edit';
import { previewImport, runImport, undoImport, listImports } from '@/core/imports';
import { declineInvitation, listContacts, listInvitations } from '@/core/invitations';
import { addEntry, listBooks, listTransactions, setDeleted } from '@/core/ledger';
import { addForFamily, shareWithFamily, takeBackFromFamily } from '@/core/moves';
import { listNotifications } from '@/core/notifications';
import { createFamilySpace, listMembers, listSpaces } from '@/core/spaces';
import * as splitting from '@/core/splitting';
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
const all = { search: '', type: 'all', sort: 'date', direction: 'asc', page: 1, pageSize: 100 } as const;

/** Two people who share a family space. */
async function family(names: [string, string]) {
  const [one, two] = [await createMember(db, admin, names[0]), await createMember(db, admin, names[1])];
  const own = await privateSpace(db, one);
  const bank = await openAccount(db, one, own, 'Bank', 50_000_00);
  const home = (await createFamilySpace(db, one, 'Home')).id;
  const link = await access.createInvite(db, one, APP_URL, { spaceId: home, role: 'editor' });
  await access.acceptInvite(db, two, tokenOf(link.url));
  const spend = (amount = 2_000_00, description = 'Groceries') =>
    addEntry(db, one, {
      type: 'expense',
      accountId: bank,
      category: 'Groceries',
      amount,
      date: '2026-12-20',
      description,
    });
  const rows = async (actor: Actor, space = 'all') => (await listTransactions(db, actor, { ...all, space })).rows;
  const balances = async (actor = one) =>
    Object.fromEntries(
      (await listBooks(db, actor, 'all')).filter(item => item.kind !== 'cash').map(item => [item.name, item.balance])
    );
  const spent = async (actor: Actor, space = 'all') => (await getToday(db, actor, space, TODAY)).spent;
  return { one, two, own, bank, home, spend, rows, balances, spent };
}

describe('invitations in the app', () => {
  it('go only to people already known, who then decide', async () => {
    const { one, two } = await family(['asha', 'ravi']);
    const stranger = await createMember(db, admin, 'stranger');
    expect((await listContacts(db, one)).map(item => item.id)).toEqual([two.userId]);
    expect(await listContacts(db, stranger)).toEqual([]);

    const parents = await createFamilySpace(db, one, 'Parents', [{ userId: two.userId, role: 'viewer' }]);
    expect(await listMembers(db, one, parents.id)).toHaveLength(1);
    const [invitation] = await listInvitations(db, two);
    expect(invitation).toMatchObject({ spaceName: 'Parents', kind: 'family', role: 'viewer', invitedBy: 'asha' });
    const { rows } = await listNotifications(db, two, { unreadOnly: true, page: 1, pageSize: 5 });
    expect(rows[0]).toMatchObject({ title: 'asha invited you to Parents', link: '/people' });

    for (const other of [stranger, one, admin]) {
      await expect(access.acceptInvitation(db, other, invitation!.id)).rejects.toMatchObject({ kind: 'missing' });
    }
    await access.acceptInvitation(db, two, invitation!.id);
    expect((await listSpaces(db, two)).find(item => item.id === parents.id)!.role).toBe('viewer');
    await expect(access.acceptInvitation(db, two, invitation!.id)).rejects.toMatchObject({ kind: 'missing' });
    const again = { spaceId: parents.id, role: 'editor', userId: two.userId } as const;
    await expect(access.inviteContact(db, one, again)).rejects.toThrow(/already in it/);
  });

  it('refuse strangers without saying whether they exist, and need an owner', async () => {
    const { one, two, home } = await family(['bala', 'chitra']);
    const stranger = await createMember(db, admin, 'unknown');
    for (const userId of [stranger.userId, 'nobody']) {
      await expect(access.inviteContact(db, one, { spaceId: home, role: 'viewer', userId })).rejects.toThrow(
        'Person not found.'
      );
      await expect(createFamilySpace(db, one, 'X', [{ userId, role: 'owner' }])).rejects.toThrow('Person not found.');
      await expect(splitting.createGroup(db, one, 'X', [], [userId])).rejects.toThrow('Person not found.');
    }
    // Nothing was left behind by the failed ones.
    expect((await listSpaces(db, one)).filter(item => item.name === 'X')).toEqual([]);
    const ask = { spaceId: home, role: 'viewer', userId: one.userId } as const;
    await expect(access.inviteContact(db, two, ask)).rejects.toMatchObject({ kind: 'forbidden' });
    const assistant: Actor = { ...one, via: 'ai' };
    await expect(listContacts(db, assistant)).rejects.toMatchObject({ kind: 'forbidden' });
    await expect(listInvitations(db, assistant)).rejects.toMatchObject({ kind: 'forbidden' });
  });

  it('let a contact take part by name until they answer', async () => {
    const { one, two } = await family(['deepa', 'esha']);
    const { id } = await splitting.createGroup(db, one, 'Goa', ['Papa'], [two.userId]);
    const people = async () => {
      const found = (await splitting.getGroup(db, one, id)).people;
      return ['deepa', 'Papa', 'esha'].map(name => found.find(person => person.name === name)!);
    };
    expect(await people()).toMatchObject([
      { name: 'deepa', isMember: true, invited: false },
      { name: 'Papa', isMember: false, invited: false },
      { name: 'esha', isMember: false, invited: true },
    ]);
    const [invitation] = await listInvitations(db, two);
    await declineInvitation(db, two, invitation!.id);
    expect((await people())[2]).toMatchObject({ isMember: false, invited: false });
    expect(await listInvitations(db, two)).toEqual([]);

    const esha = (await people())[2]!;
    const ask = { spaceId: id, role: 'editor', userId: two.userId, personId: esha.id } as const;
    await access.inviteContact(db, one, ask);
    await access.inviteContact(db, one, ask);
    const open = await listInvitations(db, two);
    expect(open).toHaveLength(1);
    await access.acceptInvitation(db, two, open[0]!.id);
    expect((await people())[2]).toMatchObject({ id: esha.id, isMember: true, userId: two.userId });
  });
});

describe('splitting without making a group first', () => {
  it('finds the group with exactly these people, or makes one', async () => {
    const { one, two } = await family(['farah', 'gopal']);
    const first = await splitting.groupWith(db, one, ['Meera'], [two.userId]);
    expect((await splitting.getGroup(db, one, first.id)).name).toBe('gopal, Meera');
    expect(await splitting.groupWith(db, one, ['meera '], [two.userId])).toEqual(first);
    const [invitation] = await listInvitations(db, two);
    await access.acceptInvitation(db, two, invitation!.id);
    expect(await splitting.groupWith(db, one, ['Meera'], [two.userId])).toEqual(first);
    // Same name, but not the person with the login.
    expect(await splitting.groupWith(db, one, ['Meera', 'gopal'], [])).not.toEqual(first);
    expect(await splitting.groupWith(db, one, ['Meera'], [])).not.toEqual(first);
    await expect(splitting.groupWith(db, one, [], [])).rejects.toThrow(/Choose who/);
  });

  it('shows where two people stand over all their groups', async () => {
    const { one, two } = await family(['hari', 'indu']);
    for (const [name, amount] of [
      ['Goa', 600_00],
      ['Flat', 200_00],
    ] as const) {
      const { id } = await splitting.createGroup(db, one, name, ['Papa'], []);
      const { people, me } = await splitting.getGroup(db, one, id);
      const papa = people.find(person => person.name === 'Papa')!.id;
      await splitting.addShared(db, one, id, {
        date: TODAY,
        description: 'Food',
        amount,
        category: 'Eating out',
        paidById: name === 'Goa' ? me! : papa,
        split: { type: 'equal', personIds: [me!, papa] },
        accountId: null,
      });
    }
    const friends = await splitting.listFriends(db, one);
    expect(friends[0]).toMatchObject({
      name: 'Papa',
      balance: 200_00,
      groups: [
        { name: 'Flat', balance: -100_00 },
        { name: 'Goa', balance: 300_00 },
      ],
    });
    expect(friends.find(item => item.userId === two.userId)).toMatchObject({ name: 'indu', balance: 0 });
  });
});

async function splitIt(one: Actor, id: string, transactionId: string, change: object = {}) {
  const { people, me } = await splitting.getGroup(db, one, id);
  return splitting.addShared(db, one, id, {
    date: '2026-12-20',
    description: 'Groceries',
    amount: 2_000_00,
    category: 'Groceries',
    paidById: me!,
    split: { type: 'equal', personIds: people.map(person => person.id) },
    accountId: null,
    transactionId,
    ...change,
  });
}

describe('splitting an expense that is already there', () => {
  it('counts only the own share, and turns back when it is deleted', async () => {
    const { one, spend, balances, spent, rows } = await family(['jaya', 'kiran']);
    const id = await spend();
    const { id: group } = await splitting.createGroup(db, one, 'Flat', ['Papa']);
    await expect(splitIt(one, group, id, { amount: 1_000_00 })).rejects.toThrow(/must stay as they are/);
    await expect(splitIt(one, group, id, { date: TODAY })).rejects.toThrow(/must stay as they are/);
    const entry = await splitIt(one, group, id);
    expect(await balances()).toEqual({ Bank: 48_000_00, 'Splitting: Flat': 1_000_00 });
    expect(await spent(one)).toBe(1_000_00);
    const mine = await rows(one);
    expect(mine).toHaveLength(3);
    expect(mine.filter(row => row.split?.name === 'Flat' && row.split.groupId === group)).toHaveLength(2);
    await expect(splitIt(one, group, id)).rejects.toThrow(/under Splitting/);
    await expect(setDeleted(db, one, id, true)).rejects.toThrow(/under Splitting/);
    await expect(splitting.unrecordMoney(db, one, entry.id)).rejects.toThrow(/Delete the shared expense/);

    await splitting.setSharedDeleted(db, one, entry.id, true);
    expect(await balances()).toEqual({ Bank: 48_000_00, 'Splitting: Flat': 0 });
    expect(await spent(one)).toBe(2_000_00);
    expect(await getEntry(db, one, id)).toMatchObject({ type: 'expense', category: 'Groceries', amount: 2_000_00 });
    await splitting.setSharedDeleted(db, one, entry.id, false);
    expect(await spent(one)).toBe(1_000_00);

    // Deleted on its own while it was not shared: bringing the shared one back does not bring the money back.
    await splitting.setSharedDeleted(db, one, entry.id, true);
    await setDeleted(db, one, id, true);
    await splitting.setSharedDeleted(db, one, entry.id, false);
    expect(await balances()).toEqual({ Bank: 50_000_00, 'Splitting: Flat': -1_000_00 });
  });

  it('keeps amount, date and payer, but lets the rest change', async () => {
    const { one, spend, spent } = await family(['lata', 'mohan']);
    const id = await spend();
    const { id: group } = await splitting.createGroup(db, one, 'Flat', ['Papa']);
    const { people, me } = await splitting.getGroup(db, one, group);
    const papa = people.find(person => person.id !== me)!.id;
    const entry = await splitIt(one, group, id);
    const base = {
      date: '2026-12-20',
      description: 'Weekly shop',
      amount: 2_000_00,
      category: 'Home',
      paidById: me!,
      split: {
        type: 'exact' as const,
        parts: [
          { personId: me!, value: 500_00 },
          { personId: papa, value: 1_500_00 },
        ],
      },
      accountId: null,
    };
    await splitting.updateShared(db, one, entry.id, base);
    expect(await spent(one)).toBe(500_00);
    const equal = { type: 'equal' as const, personIds: [me!, papa] };
    for (const change of [{ amount: 1 }, { date: TODAY }, { paidById: papa }]) {
      const next = { ...base, split: equal, ...change };
      await expect(splitting.updateShared(db, one, entry.id, next)).rejects.toThrow(/already there/);
    }
    expect(await spent(one)).toBe(500_00);
  });

  it('is only for own private expenses', async () => {
    const { one, two, bank, home, spend } = await family(['nina', 'omar']);
    const { id: group } = await splitting.createGroup(db, one, 'Flat', ['Papa'], []);
    const income = await addEntry(db, one, {
      type: 'income',
      accountId: bank,
      category: 'Salary',
      amount: 2_000_00,
      date: '2026-12-20',
      description: 'x',
    });
    await expect(splitIt(one, group, income)).rejects.toThrow(/Only an expense/);
    const joint = await openAccount(db, one, home, 'Joint', 5_000_00);
    const shared = await addEntry(db, one, {
      type: 'expense',
      accountId: joint,
      category: 'Fuel',
      amount: 2_000_00,
      date: '2026-12-20',
      description: 'x',
    });
    await expect(splitIt(one, group, shared)).rejects.toThrow(/private space/);
    const other = await splitting.createGroup(db, two, 'Two', ['Papa']);
    await expect(splitIt(two, other.id, await spend())).rejects.toMatchObject({ kind: 'missing' });
  });
});

describe('paying for the family with own money', () => {
  it('counts as the family’s spending, and can be taken back', async () => {
    const { one, two, own, home, spend, rows, balances, spent } = await family(['pia', 'qadir']);
    const id = await spend();
    await shareWithFamily(db, one, id, home);
    expect(await balances()).toEqual({ Bank: 48_000_00 });
    expect([await spent(one, own), await spent(one, home), await spent(one)]).toEqual([0, 2_000_00, 2_000_00]);
    const seen = await rows(two);
    expect(seen).toMatchObject([{ type: 'expense', category: 'Groceries', amount: -2_000_00, addedByName: 'pia' }]);
    expect(JSON.stringify(seen)).not.toMatch(/Bank/);
    expect((await rows(one, own)).find(row => row.id === id)).toMatchObject({ family: 'Home', type: 'transfer' });
    await expect(shareWithFamily(db, one, id, home)).rejects.toMatchObject({ kind: 'conflict' });

    await takeBackFromFamily(db, one, id);
    expect(await rows(two)).toEqual([]);
    expect(await getEntry(db, one, id)).toMatchObject({ type: 'expense', category: 'Groceries' });
    expect([await spent(one, own), await spent(one, home)]).toEqual([2_000_00, 0]);
    await expect(takeBackFromFamily(db, one, id)).rejects.toThrow(/not shared/);
    // Every transaction still has its two sides, and nothing is left linked.
    const left = await db.select().from(ledgerTransaction).where(eq(ledgerTransaction.spaceId, home));
    expect(left.every(row => row.voidedAt && !row.moveId)).toBe(true);
  });

  it('can be added directly, and needs the right to change the family', async () => {
    const { one, two, bank, home, spent, spend, own } = await family(['rosa', 'sam']);
    const input = {
      type: 'expense',
      accountId: bank,
      category: 'Fun',
      amount: 300_00,
      date: TODAY,
      description: 'Cinema',
    } as const;
    const id = await addForFamily(db, one, home, input);
    expect(await spent(two)).toBe(300_00);
    await setDeleted(db, one, id, true);
    expect(await spent(two)).toBe(0);
    await setDeleted(db, one, id, false);
    expect(await spent(two)).toBe(300_00);
    const mine = await spend();
    await expect(shareWithFamily(db, one, mine, own)).rejects.toThrow(/family space/);
    await expect(shareWithFamily(db, two, mine, home)).rejects.toMatchObject({ kind: 'missing' });
    await expect(shareWithFamily(db, { ...one, via: 'ai' }, mine, home)).rejects.toMatchObject({ kind: 'forbidden' });
    const elsewhere = await createFamilySpace(db, two, 'Other');
    await expect(addForFamily(db, one, elsewhere.id, input)).rejects.toMatchObject({ kind: 'missing' });
    expect(await spent(one, own)).toBe(2_000_00);
  });
});

describe('expenses from a bank statement', () => {
  it('stay matched to the statement when split or shared, and hold back undoing the import', async () => {
    const { one, bank, home, balances } = await family(['tara', 'uma']);
    const text = 'Date,Narration,Withdrawal,Deposit,Balance\n27/12/2026,DMART,"2,000.00",,"48,000.00"\n';
    const { mapping, rows } = await previewImport(db, one, { accountId: bank, text });
    await runImport(db, one, {
      accountId: bank,
      text,
      mapping,
      fileName: 'x.csv',
      keepBalance: true,
      choices: [{ line: rows[0]!.line, action: 'add', target: { category: 'Groceries' } }],
    });
    const [batch] = await listImports(db, one);
    const row = (await listTransactions(db, one, { ...all, space: 'all' })).rows.find(item => item.bankText)!;
    const imported = async () => (await previewImport(db, one, { accountId: bank, text })).rows[0]!.status;

    await shareWithFamily(db, one, row.id, home);
    expect([await imported(), (await balances()).Bank]).toEqual(['imported', 48_000_00]);
    await expect(undoImport(db, one, batch!.id)).rejects.toThrow(/split or shared/);
    await takeBackFromFamily(db, one, row.id);

    const { id: group } = await splitting.createGroup(db, one, 'Flat', ['Papa']);
    const entry = await splitIt(one, group, row.id, { date: '2026-12-27' });
    expect([await imported(), (await balances()).Bank]).toEqual(['imported', 48_000_00]);
    await expect(undoImport(db, one, batch!.id)).rejects.toThrow(/split or shared/);
    await splitting.setSharedDeleted(db, one, entry.id, true);
    await undoImport(db, one, batch!.id);
    expect((await balances()).Bank).toBe(50_000_00);
  });
});
