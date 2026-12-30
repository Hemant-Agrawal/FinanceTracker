import { beforeAll, expect, it } from 'vitest';
import * as access from '@/core/access';
import type { Actor } from '@/core/actor';
import { createBill, listBills, payBill } from '@/core/bills';
import { getEntry, updateEntry } from '@/core/edit';
import { previewImport, runImport, undoImport } from '@/core/imports';
import { addEntry, createAccount, listAccounts, listTransactions, setDeleted, type NewEntry } from '@/core/ledger';
import { createFamilySpace } from '@/core/spaces';
import type { Database } from '@/db/client';
import { APP_URL, createAdmin, createDatabase, createMember, openAccount, privateSpace, tokenOf } from './helpers';

let db: Database;
let admin: Actor;
beforeAll(async () => {
  ({ db } = await createDatabase());
  admin = await createAdmin(db);
});

async function person(name: string) {
  const actor = await createMember(db, admin, name);
  const spaceId = await privateSpace(db, actor);
  const [bank, other] = [
    await openAccount(db, actor, spaceId, 'HDFC', 1_000_00),
    await openAccount(db, actor, spaceId, 'SBI', 500_00),
  ];
  const lunch: NewEntry = {
    type: 'expense',
    accountId: bank,
    category: 'Eating out',
    amount: 100_00,
    date: '2026-12-20',
    description: 'Lunch',
  };
  const id = await addEntry(db, actor, lunch);
  const balances = async () => {
    const accounts = await listAccounts(db, actor, 'all');
    return [bank, other].map(account => accounts.find(item => item.id === account)!.balance);
  };
  const edit = (change: Partial<NewEntry>) => updateEntry(db, actor, id, { ...lunch, ...change });
  return { actor, spaceId, bank, other, lunch, id, balances, edit };
}

it('changes any part, keeps balances right, and can be put back', async () => {
  const { actor, other, lunch, id, balances, edit } = await person('any');
  await edit({ amount: 250_50, date: '2026-12-21', description: 'Team lunch', category: 'Fun', accountId: other });
  expect(await balances()).toEqual([1_000_00, 249_50]);
  expect(await getEntry(db, actor, id)).toMatchObject({
    amount: 250_50,
    category: 'Fun',
    date: '2026-12-21',
    accountId: other,
  });
  await edit({});
  expect(await balances()).toEqual([900_00, 500_00]);
  expect(await getEntry(db, actor, id)).toMatchObject(lunch);
});

it('turns spending into moved money or income, and back', async () => {
  const { other, balances, edit } = await person('types');
  await edit({ type: 'transfer', category: undefined, toAccountId: other });
  expect(await balances()).toEqual([900_00, 600_00]);
  await edit({ type: 'income', category: 'Salary' });
  expect(await balances()).toEqual([1_100_00, 500_00]);
  await edit({});
  expect(await balances()).toEqual([900_00, 500_00]);
});

it('refuses wrong values and leaves everything as it was', async () => {
  const { actor, spaceId, id, lunch, balances, edit } = await person('wrong');
  await expect(edit({ amount: 0 })).rejects.toMatchObject({ kind: 'invalid' });
  await expect(edit({ category: 'Salary' })).rejects.toMatchObject({ kind: 'invalid' });
  const opening = (
    await listTransactions(db, actor, {
      space: spaceId,
      search: 'opening',
      type: 'all',
      sort: 'date',
      direction: 'asc',
      page: 1,
      pageSize: 5,
    })
  ).rows[0]!;
  await expect(updateEntry(db, actor, opening.id, lunch)).rejects.toMatchObject({ kind: 'invalid' });
  expect(await balances()).toEqual([900_00, 500_00]);
  await setDeleted(db, actor, id, true);
  await expect(edit({})).rejects.toMatchObject({ kind: 'missing' });
});

it('is closed to strangers, admins and viewers, and never crosses spaces', async () => {
  const { actor, id, lunch, edit } = await person('owner');
  const stranger = await person('stranger');
  for (const who of [stranger.actor, admin]) {
    await expect(updateEntry(db, who, id, { ...lunch, accountId: stranger.bank })).rejects.toMatchObject({
      kind: 'missing',
    });
    await expect(getEntry(db, who, id)).rejects.toMatchObject({ kind: 'missing' });
  }
  await expect(edit({ accountId: stranger.bank })).rejects.toMatchObject({ kind: 'missing' });
  const family = await createFamilySpace(db, actor, 'Home');
  const joint = await openAccount(db, actor, family.id, 'Joint');
  await expect(edit({ accountId: joint })).rejects.toMatchObject({ kind: 'invalid' });
  const shared = await addEntry(db, actor, { ...lunch, accountId: joint });
  const invite = await access.createInvite(db, actor, APP_URL, { spaceId: family.id, role: 'viewer' });
  await access.acceptInvite(db, stranger.actor, tokenOf(invite.url));
  await expect(updateEntry(db, stranger.actor, shared, { ...lunch, accountId: joint })).rejects.toMatchObject({
    kind: 'forbidden',
  });
});

it('keeps a bill payment tied to its bill', async () => {
  const { actor, spaceId, bank, other } = await person('biller');
  const funds = await createAccount(db, actor, {
    spaceId,
    name: 'Funds',
    kind: 'investment',
    holder: null,
    openingBalance: 0,
    date: '2026-12-01',
  });
  const bill = await createBill(db, actor, {
    name: 'SIP',
    kind: 'sip',
    amount: 50_00,
    accountId: bank,
    toAccountId: funds,
    frequency: 'monthly',
    nextDue: '2026-12-22',
    endDate: null,
    remindDaysBefore: 0,
    responsibleId: null,
  });
  await payBill(db, actor, bill, { dueDate: '2026-12-22', amount: 50_00, date: '2026-12-22', accountId: bank });
  const { rows } = await listTransactions(db, actor, {
    space: 'all',
    search: 'SIP',
    type: 'transfer',
    sort: 'date',
    direction: 'asc',
    page: 1,
    pageSize: 5,
  });
  const current = await getEntry(db, actor, rows[0]!.id);
  await updateEntry(db, actor, current.id, { ...current, amount: 60_00 });
  await expect(updateEntry(db, actor, current.id, { ...current, toAccountId: other })).rejects.toMatchObject({
    kind: 'conflict',
  });
  expect((await listBills(db, actor, 'all'))[0]!.last).toMatchObject({ status: 'paid' });
});

it('keeps what the bank reported, and undoing the import still restores every balance', async () => {
  const actor = await createMember(db, admin, 'importer');
  const spaceId = await privateSpace(db, actor);
  const bank = await openAccount(db, actor, spaceId, 'HDFC', 1_000_00);
  const other = await createAccount(db, actor, {
    spaceId,
    name: 'SBI',
    kind: 'bank',
    holder: null,
    openingBalance: 500_00,
    date: '2026-12-31',
  });
  const text = 'Date,Narration,Debit,Credit\n10/12/2026,TO SELF,200,\n11/12/2026,FROM SELF,,300\n';
  const { mapping, rows } = await previewImport(db, actor, { accountId: bank, text });
  const { batchId } = await runImport(db, actor, {
    accountId: bank,
    text,
    mapping,
    fileName: 'x.csv',
    keepBalance: true,
    choices: rows.map(row => ({ line: row.line, action: 'add', target: row.suggestion })),
  });
  const balances = async () =>
    (await listAccounts(db, actor, 'all')).filter(item => item.kind !== 'cash').map(item => [item.name, item.balance]);
  const list = async () =>
    (
      await listTransactions(db, actor, {
        space: 'all',
        search: 'self',
        type: 'all',
        sort: 'date',
        direction: 'asc',
        page: 1,
        pageSize: 5,
      })
    ).rows;
  const [out, back] = await list();
  const spent = await getEntry(db, actor, out!.id);
  for (const change of [{ amount: 1 }, { date: '2026-12-12' }, { accountId: other }]) {
    await expect(updateEntry(db, actor, spent.id, { ...spent, ...change })).rejects.toMatchObject({ kind: 'conflict' });
  }
  await updateEntry(db, actor, spent.id, { ...spent, description: 'To myself', category: 'Home' });

  // SBI's 500 was entered on 31 December, so it already contains both of these.
  await updateEntry(db, actor, spent.id, { ...spent, type: 'transfer', toAccountId: other });
  const received = await getEntry(db, actor, back!.id);
  await updateEntry(db, actor, received.id, { ...received, type: 'transfer', accountId: other, toAccountId: bank });
  expect(await balances()).toEqual([
    ['HDFC', 1_100_00],
    ['SBI', 500_00],
  ]);
  await updateEntry(db, actor, spent.id, spent);
  expect(await balances()).toEqual([
    ['HDFC', 1_100_00],
    ['SBI', 500_00],
  ]);
  await undoImport(db, actor, batchId);
  expect(await balances()).toEqual([
    ['HDFC', 1_000_00],
    ['SBI', 500_00],
  ]);
});
