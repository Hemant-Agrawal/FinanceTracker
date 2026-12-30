import { readFileSync } from 'node:fs';
import type { EntryType, SortKey, Transaction } from '@richebutler/contract';
import { sql } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Actor } from '@/core/actor';
import { addEntry, createAccount, listTransactions, setDeleted } from '@/core/ledger';
import { createFamilySpace } from '@/core/spaces';
import type { Database } from '@/db/client';
import { createAdmin, createDatabase, createMember, openAccount, privateSpace } from './helpers';

let db: Database;
let actor: Actor;
let all: Transaction[];

const read = async (query: {
  search?: string;
  category?: string[];
  type?: EntryType;
  sort?: SortKey;
  direction?: 'asc' | 'desc';
  page?: number;
  pageSize?: number;
  who?: Actor;
}) => {
  const { who = actor, ...rest } = query;
  const usual = {
    space: 'all',
    search: '',
    type: 'all',
    sort: 'date',
    direction: 'desc',
    page: 1,
    pageSize: 500,
  } as const;
  return listTransactions(db, who, { ...usual, ...rest });
};

const TEXTS = [
  'Swiggy',
  'SWIGGY Instamart',
  'Milk 100%',
  'Milk 1000',
  'under_score',
  'underXscore',
  'back\\slash',
  'चाय और नाश्ता',
  'पेट्रोल पंप',
  'Café Zoë',
  '42',
  'Bus 42',
  "Kumar's shop",
  'HDFC charges',
];

beforeAll(async () => {
  ({ db } = await createDatabase());
  const admin = await createAdmin(db);
  actor = await createMember(db, admin, 'asha');
  const stranger = await createMember(db, admin, 'ravi');
  const own = await privateSpace(db, actor);
  const family = (await createFamilySpace(db, actor, 'Home')).id;
  const bank = await openAccount(db, actor, own, 'HDFC Savings', 100_00);
  const cash = await createAccount(db, actor, {
    spaceId: own,
    name: 'Wallet 100%',
    kind: 'cash',
    holder: null,
    openingBalance: 0,
    date: '2026-12-01',
  });
  const joint = await openAccount(db, actor, family, 'Joint', 0);
  const theirs = await openAccount(db, stranger, await privateSpace(db, stranger), 'HDFC Savings', 0);
  const categories = ['Groceries', 'Fuel', 'Eating out'];
  for (const [index, description] of TEXTS.entries()) {
    const entry = {
      type: 'expense' as const,
      amount: 100 + ((index * 37) % 50),
      date: `2026-12-${String(2 + (index % 5)).padStart(2, '0')}`,
      category: categories[index % 3]!,
      description,
    };
    await addEntry(db, actor, { ...entry, accountId: index % 2 ? bank : cash });
    await addEntry(db, actor, { ...entry, accountId: joint });
    await addEntry(db, stranger, { ...entry, accountId: theirs });
    const gone = await addEntry(db, actor, { ...entry, accountId: bank });
    await setDeleted(db, actor, gone, true);
  }
  const move = { type: 'transfer' as const, accountId: bank, toAccountId: cash, amount: 500, date: '2026-12-08' };
  await addEntry(db, actor, { ...move, description: 'ATM' });
  // A category and an account with the same name must not be mixed up.
  const same = await openAccount(db, actor, own, 'Groceries', 0);
  await addEntry(db, actor, { ...move, toAccountId: same, description: 'Set aside' });
  all = (await read({})).rows;
});

/** What a search should find, worked out in the simplest way there is. */
const expected = (text: string) =>
  all
    .filter(row =>
      [row.description, row.account, row.category].some(value => value.toLowerCase().includes(text.toLowerCase()))
    )
    .map(row => row.id);

describe('search', () => {
  it('starts from the right list', () => {
    // Two for each text, two moves and one opening balance.
    expect(all).toHaveLength(TEXTS.length * 2 + 3);
  });

  it.each([
    ...['swiggy', 'SWIG', 'wigg', 'milk', '100%', '%', '_', 'under_', '\\', "'s", '42', '4', 'चाय', 'ट्रोल', 'zoë'],
    ...['hdfc', 'wallet', 'joint', 'groceries', 'fuel', 'eating', 'opening', 'zebra', '  swiggy  ', 'a', ' '],
  ])('finds exactly what holds “%s”', async text => {
    const found = await read({ search: text });
    const wanted = text.trim() ? expected(text.trim()) : all.map(row => row.id);
    expect(found.rows.map(row => row.id)).toEqual(wanted);
    expect(found.total).toBe(wanted.length);
  });

  it('keeps every order and every page', async () => {
    for (const sort of ['date', 'description', 'category', 'account', 'amount'] as const) {
      for (const direction of ['asc', 'desc'] as const) {
        const whole = await read({ search: 'milk', sort, direction });
        const pages = [];
        for (let page = 1; page <= whole.total; page++) {
          pages.push(...(await read({ search: 'milk', sort, direction, page, pageSize: 1 })).rows);
        }
        expect(pages.map(row => row.id)).toEqual(whole.rows.map(row => row.id));
        expect(whole.total).toBe(expected('milk').length);
      }
    }
  });

  it('shows a category without the account of the same name', async () => {
    const found = await read({ category: ['Groceries'] });
    expect(found.rows.map(row => row.id)).toEqual(
      all.filter(row => row.type === 'expense' && row.category === 'Groceries').map(row => row.id)
    );
    expect(
      (await read({ category: ['Groceries'], search: 'milk' })).rows.every(row => /milk/i.test(row.description))
    ).toBe(true);
    expect(await read({ category: ['Nothing'] })).toMatchObject({ total: 0, rows: [] });
    // Only the exact name.
    expect((await read({ category: ['groceries'] })).total).toBe(0);
  });
});

describe('the search index', () => {
  const index = async () =>
    (await db.execute(sql`SELECT 1 FROM pg_indexes WHERE indexname = 'ledger_transaction_search'`)).rowCount;

  it('is there and can answer a search', async () => {
    expect(await index()).toBe(1);
    let plan = '';
    const undo = new Error('undo');
    await db
      .transaction(async tx => {
        // In a table this small, Postgres would rather use any other index. None of this is kept.
        await tx.execute(sql`DROP INDEX ledger_transaction_list`);
        await tx.execute(sql`SET LOCAL enable_seqscan = off`);
        await tx.execute(sql`SET LOCAL enable_indexscan = off`);
        const { rows } = await tx.execute(
          sql`EXPLAIN SELECT id FROM ledger_transaction WHERE voided_at IS NULL AND description ILIKE '%swiggy%'`
        );
        plan = JSON.stringify(rows);
        throw undo;
      })
      .catch(error => {
        if (error !== undo) throw error;
      });
    expect(plan).toContain('ledger_transaction_search');
  });

  it('is left out without an error where the server does not allow it, and search still works', async () => {
    const migration = readFileSync(new URL('../drizzle/0018_search_index.sql', import.meta.url), 'utf8');
    await db.execute(sql`DROP EXTENSION pg_trgm CASCADE`);
    await db.execute(sql`DROP EXTENSION btree_gin CASCADE`);
    expect(await index()).toBe(0);
    await db.transaction(async tx => {
      await tx.execute(sql`CREATE ROLE limited`);
      await tx.execute(sql`SET LOCAL ROLE limited`);
      await tx.execute(sql.raw(migration));
    });
    expect(await index()).toBe(0);
    expect((await read({ search: 'swiggy' })).total).toBe(expected('swiggy').length);
    await db.execute(sql.raw(migration));
    expect(await index()).toBe(1);
  });
});
