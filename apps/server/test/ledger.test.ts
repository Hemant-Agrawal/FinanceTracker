import type { TransactionQuery } from '@financetracker/contract';
import { sql } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import * as access from '@/core/access';
import type { Actor } from '@/core/actor';
import * as ledger from '@/core/ledger';
import { createFamilySpace } from '@/core/spaces';
import { getToday } from '@/core/today';
import { runMigrations, type Database } from '@/db/client';
import { ledgerTransaction, posting } from '@/db/schema';
import { APP_URL, createAdmin, createDatabase, createMember, openAccount, privateSpace, tokenOf } from './helpers';

const query: TransactionQuery = {
  space: 'all',
  search: '',
  type: 'all',
  sort: 'date',
  direction: 'desc',
  page: 1,
  pageSize: 25,
};
const DATE = '2026-12-20';

let url: string;
let db: Database;
let admin: Actor;

beforeAll(async () => {
  ({ url, db } = await createDatabase());
  admin = await createAdmin(db);
});

/** A fresh person with one account, so tests do not affect each other. */
async function person(name: string, openingBalance = 0) {
  const actor = await createMember(db, admin, name);
  const spaceId = await privateSpace(db, actor);
  const accountId = await openAccount(db, actor, spaceId, 'HDFC', openingBalance);
  const spend = (amount: number, description = 'Milk', date = DATE) =>
    ledger.addEntry(db, actor, { type: 'expense', accountId, category: 'Groceries', amount, date, description });
  const balance = async () =>
    (await ledger.listAccounts(db, actor, 'all')).find(item => item.id === accountId)!.balance;
  return { actor, spaceId, accountId, spend, balance };
}

describe('entries', () => {
  it('moves balances, and undoing a delete restores them exactly', async () => {
    const { actor, spend, balance } = await person('balances', 1_000_00);
    const id = await spend(250_50);
    expect(await balance()).toBe(749_50);
    await ledger.setDeleted(db, actor, id, true);
    expect(await balance()).toBe(1_000_00);
    expect((await ledger.listTransactions(db, actor, query)).rows.map(row => row.id)).not.toContain(id);
    await ledger.setDeleted(db, actor, id, false);
    expect(await balance()).toBe(749_50);
  });

  it('accepts only whole positive amounts and known categories', async () => {
    const { actor, accountId, spend } = await person('strict');
    for (const amount of [0, -5, 10.5, NaN]) await expect(spend(amount)).rejects.toMatchObject({ kind: 'invalid' });
    await expect(
      ledger.addEntry(db, actor, {
        type: 'income',
        accountId,
        category: 'Groceries',
        amount: 100,
        date: DATE,
        description: 'x',
      })
    ).rejects.toMatchObject({ kind: 'invalid' });
  });

  it('keeps every balance right when many entries arrive at once', async () => {
    const { spend, balance } = await person('busy', 1_000_00);
    await Promise.all(Array.from({ length: 20 }, () => spend(10_00)));
    expect(await balance()).toBe(800_00);
  });
});

describe('the database itself', () => {
  it('refuses a transaction that does not balance', async () => {
    const { actor, spaceId, accountId } = await person('unbalanced');
    const insert = (amounts: number[]) =>
      db.transaction(async tx => {
        const [created] = await tx
          .insert(ledgerTransaction)
          .values({
            spaceId,
            date: DATE,
            description: 'bad',
            type: 'expense',
            addedBy: 'user',
            createdBy: actor.userId,
          })
          .returning();
        for (const [position, amount] of amounts.entries()) {
          await tx.insert(posting).values({ transactionId: created!.id, position, spaceId, accountId, amount });
        }
      });
    await expect(insert([100, -99])).rejects.toThrow();
    await expect(insert([])).rejects.toThrow();
    await expect(insert([100, -100])).resolves.toBeUndefined();
  });

  it('refuses to change one side of a saved transaction', async () => {
    const { spend } = await person('tamper');
    const id = await spend(100);
    await expect(
      db
        .update(posting)
        .set({ amount: 5 })
        .where(sql`transaction_id = ${id} and position = 0`)
    ).rejects.toThrow();
  });

  it('refuses a posting to an account in another space', async () => {
    const a = await person('spacea');
    const b = await person('spaceb');
    const id = await a.spend(100);
    await expect(
      db
        .insert(posting)
        .values({ transactionId: id, position: 2, spaceId: a.spaceId, accountId: b.accountId, amount: 1 })
    ).rejects.toThrow();
  });

  it('can run migrations again, and at the same time', async () => {
    await Promise.all([runMigrations(url), runMigrations(url)]);
  });
});

describe('privacy between people', () => {
  it('hides other people’s money from reads, writes and guesses', async () => {
    const owner = await person('owner', 500_00);
    const stranger = await person('stranger');
    const id = await owner.spend(100_00, 'Secret gift');

    for (const actor of [stranger.actor, admin]) {
      expect((await ledger.listTransactions(db, actor, { ...query, search: 'Secret' })).total).toBe(0);
      const missing = { kind: 'missing' };
      await expect(ledger.listTransactions(db, actor, { ...query, space: owner.spaceId })).rejects.toMatchObject(
        missing
      );
      await expect(ledger.listAccounts(db, actor, owner.spaceId)).rejects.toMatchObject(missing);
      await expect(getToday(db, actor, owner.spaceId, DATE)).rejects.toMatchObject(missing);
      await expect(ledger.listCategories(db, actor, owner.spaceId)).rejects.toMatchObject(missing);
      await expect(ledger.setDeleted(db, actor, id, true)).rejects.toMatchObject(missing);
      await expect(openAccount(db, actor, owner.spaceId, 'Sneaky')).rejects.toMatchObject(missing);
      await expect(
        ledger.addEntry(db, actor, {
          type: 'expense',
          accountId: owner.accountId,
          category: 'Groceries',
          amount: 1,
          date: DATE,
          description: 'x',
        })
      ).rejects.toMatchObject(missing);
    }
    expect(await owner.balance()).toBe(400_00);
  });

  it('lets viewers look but not touch', async () => {
    const owner = await person('sharer');
    const viewer = await person('watcher');
    const family = await createFamilySpace(db, owner.actor, 'Family');
    const accountId = await openAccount(db, owner.actor, family.id, 'Joint', 100_00);
    const invite = await access.createInvite(db, owner.actor, APP_URL, { spaceId: family.id, role: 'viewer' });
    await access.acceptInvite(db, viewer.actor, tokenOf(invite.url));

    const seen = (await ledger.listAccounts(db, viewer.actor, family.id))[0]!;
    expect(seen).toMatchObject({ balance: 100_00, canEdit: false });
    await expect(
      ledger.addEntry(db, viewer.actor, {
        type: 'expense',
        accountId,
        category: 'Fuel',
        amount: 1,
        date: DATE,
        description: 'x',
      })
    ).rejects.toMatchObject({ kind: 'forbidden' });
    await expect(
      ledger.addEntry(db, owner.actor, {
        type: 'transfer',
        accountId,
        toAccountId: owner.accountId,
        amount: 1,
        date: DATE,
        description: 'x',
      })
    ).rejects.toMatchObject({ kind: 'invalid' });
  });
});

describe('lists', () => {
  it('shows every row exactly once across pages, and clamps the page', async () => {
    const { actor, spend } = await person('pages');
    await Promise.all(Array.from({ length: 23 }, (_, i) => spend(100 + (i % 3))));
    const pages = await Promise.all(
      [1, 2, 3].map(page => ledger.listTransactions(db, actor, { ...query, sort: 'amount', page, pageSize: 10 }))
    );
    const ids = pages.flatMap(page => page.rows.map(row => row.id));
    expect(new Set(ids).size).toBe(23);
    expect(pages[0]).toMatchObject({ total: 23, pageCount: 3 });
    expect((await ledger.listTransactions(db, actor, { ...query, page: 99 })).page).toBe(1);
  });

  it('sorts by size and treats % as text', async () => {
    const { actor, accountId, spend } = await person('sorts');
    await spend(50_00, '100% juice');
    await spend(900_00, 'Rent');
    await ledger.addEntry(db, actor, {
      type: 'income',
      accountId,
      category: 'Salary',
      amount: 500_00,
      date: DATE,
      description: 'Pay',
    });
    const names = async (change: Partial<TransactionQuery>) =>
      (await ledger.listTransactions(db, actor, { ...query, ...change })).rows.map(row => row.description);
    expect(await names({ sort: 'amount' })).toEqual(['Rent', 'Pay', '100% juice']);
    expect(await names({ search: '%' })).toEqual(['100% juice']);
    expect(await names({ search: 'groc' })).toHaveLength(2);
    expect(await names({ type: 'income' })).toEqual(['Pay']);
  });
});

describe('today', () => {
  it('adds up this month only: income less spent and saved is left', async () => {
    const { actor, spaceId, accountId, spend } = await person('month', 1_000_00);
    const funds = await ledger.createAccount(db, actor, {
      spaceId,
      name: 'Funds',
      kind: 'investment',
      holder: 'Self',
      openingBalance: 2_000_00,
      date: '2026-12-01',
    });
    const entry = { accountId, date: DATE, description: 'x' };
    await ledger.addEntry(db, actor, { ...entry, type: 'income', category: 'Salary', amount: 500_00 });
    await ledger.addEntry(db, actor, { ...entry, type: 'transfer', toAccountId: funds, amount: 150_00 });
    await spend(100_00);
    await spend(70_00, 'Last month', '2026-11-30');
    await spend(30_00, 'Later this month', '2026-12-28');

    const today = await getToday(db, actor, 'all', '2026-12-25');
    expect(today).toMatchObject({ income: 500_00, spent: 100_00, saved: 150_00, left: 250_00, accountCount: 2 });
    // Opening balances count towards net worth, but are not income.
    expect(today.netWorth).toBe(1_000_00 + 2_000_00 + 500_00 - 100_00 - 70_00 - 30_00);
  });
});
