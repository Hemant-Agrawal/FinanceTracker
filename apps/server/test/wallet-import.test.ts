import type { WalletChoices, WalletFile } from '@richebutler/contract';
import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Actor } from '@/core/actor';
import { setBudget } from '@/core/budgets';
import { listImports, previewImport, undoImport } from '@/core/imports';
import { addEntry, createAccount, listAccounts, listTransactions } from '@/core/ledger';
import { lockAccount } from '@/core/reconcile';
import { createFamilySpace } from '@/core/spaces';
import { parseWallet } from '@/core/wallet-file';
import { checkWallet, importWallet, readWallet } from '@/core/wallet-import';
import type { Database } from '@/db/client';
import { ledgerAccount } from '@/db/schema';
import { createAdmin, createDatabase, createMember, privateSpace } from './helpers';

let db: Database;
let admin: Actor;

beforeAll(async () => {
  ({ db } = await createDatabase());
  admin = await createAdmin(db);
});

const HEADER =
  'account;category;currency;amount;ref_currency_amount;type;payment_type;payment_type_local;note;date;gps_latitude;gps_longitude;gps_accuracy_in_meters;warranty_in_month;transfer;payee;labels;envelope_id;custom_category';
interface Record {
  account?: string;
  category?: string;
  currency?: string;
  amount: string;
  main?: string;
  note?: string;
  date?: string;
  moved?: boolean;
  payee?: string;
  labels?: string;
}
/** Made-up records, written the way the app writes them. */
const line = (item: Record) =>
  [
    item.account ?? 'Bank',
    item.category ?? 'Groceries',
    item.currency ?? 'INR',
    item.amount,
    item.main ?? item.amount,
    item.amount.startsWith('-') ? 'Expenses' : 'Income',
    'CASH',
    'Cash',
    item.note ?? '',
    item.date ?? '2026-11-05 10:00:00',
    ...['', '', '', '0'],
    item.moved ? 'true' : 'false',
    item.payee ?? '',
    item.labels ?? '',
    '1000',
    'false',
  ].join(';');
const fileOf = (...items: Record[]) => [HEADER, ...items.map(line)].join('\n');
const moved = { category: 'TRANSFER', moved: true };

const FILE = fileOf(
  { category: 'Wage, invoices', amount: '80000.00', payee: 'Acme', date: '2026-11-01 09:00:00' },
  { amount: '-1200.50', payee: 'Kumar Stores', note: '"rice; dal\nand oil"', labels: 'Home|Monthly' },
  { ...moved, amount: '-5000.00', date: '2026-11-06 12:00:00' },
  { ...moved, account: 'Cash', amount: '5000.00', date: '2026-11-06 12:00:00' },
  { account: 'Cash', category: 'Pets, animals', amount: '-300.00', note: 'Dog food', date: '2026-11-07 18:00:00' },
  { ...moved, account: 'Cash', amount: '-700.00', note: 'Given to a friend', date: '2026-11-08 18:00:00' }
);

async function person(name: string) {
  const actor = await createMember(db, admin, name);
  const spaceId = await privateSpace(db, actor);
  const open = (accountName: string, openingBalance: number, date = '2026-12-01') =>
    createAccount(db, actor, { spaceId, name: accountName, kind: 'bank', holder: null, openingBalance, date });
  const read = (text = FILE) => readWallet(db, actor, { spaceId, text });
  /** Takes every suggestion. New accounts hold what their rows add up to. */
  const choose = (file: WalletFile, text = FILE): WalletChoices => ({
    spaceId,
    text,
    accounts: file.accounts.map(item => ({
      key: item.key,
      to: item.suggestion
        ? { accountId: item.suggestion }
        : { create: { name: item.name, kind: 'bank', balance: item.total, rate: item.rate ?? undefined } },
    })),
    categories: file.categories.map(item => ({ key: item.key, name: item.suggestion ?? item.name })),
  });
  const run = async (text = FILE, change: Partial<WalletChoices> & { addAnyway?: number[] } = {}) =>
    importWallet(db, actor, {
      addAnyway: [],
      fileName: 'wallet.csv',
      ...choose(await read(text), text),
      ...change,
    });
  const balances = async () =>
    Object.fromEntries(
      (await listAccounts(db, actor, 'all')).map(item => [item.name, item.foreign?.amount ?? item.balance])
    );
  const list = async () =>
    (
      await listTransactions(db, actor, {
        space: 'all',
        search: '',
        type: 'all',
        sort: 'date',
        direction: 'asc',
        page: 1,
        pageSize: 100,
      })
    ).rows.filter(row => row.type !== 'opening');
  return { actor, spaceId, open, read, choose, run, balances, list };
}

describe('reading a Wallet file', () => {
  it('finds accounts, categories and both sides of moved money', async () => {
    const { actor, read, open } = await person('reader');
    const id = await open('bank', 0);
    const cash = (await listAccounts(db, actor, 'all')).find(item => item.kind === 'cash')!;
    const file = await read();
    expect(file).toMatchObject({
      from: '2026-11-01',
      to: '2026-11-08',
      rows: 6,
      transfers: 1,
      labelled: 1,
      leftOut: 0,
    });
    expect(file.accounts).toEqual([
      expect.objectContaining({ name: 'Bank', rows: 3, total: 73_799_50, suggestion: id, rate: null }),
      expect.objectContaining({ name: 'Cash', rows: 3, total: 4_000_00, suggestion: cash.id }),
    ]);
    expect(file.categories.map(item => [item.name, item.kind, item.suggestion, item.isMoved])).toEqual([
      ['Groceries', 'expense', 'Groceries', false],
      ['Pets, animals', 'expense', null, false],
      ['TRANSFER', 'expense', 'Other spending', true],
      ['Wage, invoices', 'income', 'Salary', false],
    ]);
  });

  it('reads old exports without a minus, and the UTC times of the web version', () => {
    const old = [HEADER, 'Bank;Groceries;INR;50;50;Gasto;;;;2026-11-05T20:00:00.000Z;;;;0;false;;;1;false'].join('\n');
    const { rows } = parseWallet(old, 'Asia/Kolkata');
    // Eight in the evening in London is already the next day in India.
    expect(rows[0]).toMatchObject({ amount: -50_00, date: '2026-11-06' });
    const unknown = old.replace('Gasto', 'Kiadás');
    expect(() => parseWallet(unknown, 'Asia/Kolkata')).toThrow('Set the language of Wallet to English');
  });

  it('refuses other files, and counts rows it cannot use', async () => {
    const { read, actor } = await person('refuser');
    await expect(read('Date,Narration,Amount\n01/11/2026,Tea,-10')).rejects.toThrow('not an export of Wallet');
    const file = await read(fileOf({ amount: '-10' }, { amount: '0' }, { amount: '-5', date: 'yesterday' }));
    expect(file).toMatchObject({ rows: 1, leftOut: 2 });
    const spaceId = await privateSpace(db, admin);
    await expect(readWallet(db, actor, { spaceId, text: FILE })).rejects.toThrow('Space not found');
  });
});

describe('importing a Wallet file', () => {
  it('makes accounts and categories, and keeps today’s balances', async () => {
    const { run, choose, read, balances, list, actor } = await person('mover');
    const choices = choose(await read());
    // The bank really holds more than the rows add up to, because Wallet leaves out the starting balance.
    (choices.accounts[0]!.to as { create: { balance: number } }).create.balance = 1_00_000_00;
    expect(await run(FILE, choices)).toMatchObject({ added: 5 });
    expect(await balances()).toEqual({ Bank: 1_00_000_00, Cash: 4_000_00 });
    expect((await list()).map(row => [row.date, row.type, row.description, row.category])).toEqual([
      ['2026-11-01', 'income', 'Acme', 'Salary'],
      ['2026-11-05', 'expense', 'Kumar Stores, rice; dal and oil', 'Groceries'],
      ['2026-11-06', 'transfer', 'Moved', 'Cash'],
      ['2026-11-07', 'expense', 'Dog food', 'Pets, animals'],
      ['2026-11-08', 'expense', 'Given to a friend', 'Other spending'],
    ]);
    expect(await listImports(db, actor)).toMatchObject([{ account: null, added: 5, canUndo: true }]);
  });

  it('adds nothing twice, also from a longer file', async () => {
    const { run, read, choose, actor, balances } = await person('again');
    await run();
    const before = await balances();
    await expect(run()).rejects.toThrow('nothing new');
    const longer = `${FILE}\n${line({ amount: '-99.00', payee: 'Tea stall', date: '2026-11-09 08:00:00' })}`;
    expect(await checkWallet(db, actor, choose(await read(longer), longer))).toMatchObject({
      ...{ added: 1, imported: 5, newCategories: [] },
      accounts: [
        { key: expect.stringContaining('Bank'), added: 1 },
        { key: expect.any(String), added: 0 },
      ],
    });
    expect(await run(longer)).toMatchObject({ added: 1 });
    expect(await balances()).toEqual(before);
  });

  it('leaves out what is already there, unless it is chosen', async () => {
    const { run, read, choose, open, actor, list } = await person('double');
    const accountId = await open('Bank', 0);
    await addEntry(db, actor, {
      type: 'expense',
      date: '2026-11-04',
      description: 'Kirana',
      amount: 1200_50,
      accountId,
      category: 'Groceries',
    });
    const check = await checkWallet(db, actor, choose(await read()));
    expect(check).toMatchObject({ added: 4, imported: 0 });
    expect(check.similar).toEqual([
      expect.objectContaining({
        line: 3,
        account: 'Bank',
        amount: -1200_50,
        like: expect.objectContaining({ description: 'Kirana' }),
      }),
    ]);
    expect(await run()).toMatchObject({ added: 4 });
    expect(await run(FILE, { addAnyway: [3] })).toMatchObject({ added: 1 });
    expect((await list()).filter(row => row.amount === -1200_50)).toHaveLength(2);
  });

  it('recognises the same payment in a later bank statement, a day or two apart', async () => {
    const { run, open, actor } = await person('statement');
    const accountId = await open('Bank', 0);
    await run();
    const text = 'Date,Narration,Withdrawal,Deposit\n06/11/2026,UPI-KUMAR STORES,1200.50,\n';
    const { rows } = await previewImport(db, actor, { accountId, text });
    expect(rows).toMatchObject([{ status: 'similar', similar: { date: '2026-11-05' } }]);
  });

  it('can leave out an account, and then keeps the other side of moved money', async () => {
    const { run, read, choose, list, balances } = await person('chooser');
    const choices = choose(await read());
    choices.accounts[1]!.to = null;
    expect(await run(FILE, choices)).toMatchObject({ added: 3 });
    expect(await balances()).toEqual({ Bank: 73_799_50, Cash: 0 });
    const [, , third] = await list();
    expect(third).toMatchObject({ type: 'expense', category: 'Other spending', amount: -5000_00 });
  });

  it('drops money moved between two accounts that become one', async () => {
    const { run, read, choose, open, list } = await person('merger');
    const accountId = await open('Everything', 0);
    const choices = choose(await read());
    for (const item of choices.accounts) item.to = { accountId };
    expect(await run(FILE, choices)).toMatchObject({ added: 4 });
    expect((await list()).some(row => row.type === 'transfer')).toBe(false);
  });

  it('keeps other currencies at what Wallet noted for that day', async () => {
    const text = fileOf(
      { amount: '-10.00' },
      {
        account: 'Travel card',
        currency: 'USD',
        category: 'Holiday, trips, hotels',
        amount: '-20.00',
        main: '-1800.00',
      },
      { ...moved, amount: '-9000.00', date: '2026-11-20 10:00:00' },
      {
        ...moved,
        account: 'Travel card',
        currency: 'USD',
        amount: '100.00',
        main: '9010.00',
        date: '2026-11-20 10:00:00',
      }
    );
    const { run, read, balances, list } = await person('traveller');
    const file = await read(text);
    expect(file.transfers).toBe(1);
    expect(file.accounts[1]).toMatchObject({ currency: 'USD', total: 80_00, rate: 90_100_000 });
    await run(text);
    expect(await balances()).toMatchObject({ 'Travel card': 80_00 });
    const rows = await list();
    expect(rows.find(row => row.category === 'Travel')).toMatchObject({ amount: -1800_00 });
    expect(rows.find(row => row.type === 'transfer')).toMatchObject({ amount: 9000_00 });
  });

  it('names the account whose checked balance would change', async () => {
    const { run, open, actor } = await person('locker');
    const accountId = await open('Bank', 100_00, '2026-10-01');
    await lockAccount(db, actor, accountId, { date: '2026-11-30', balance: 100_00 });
    await expect(run()).rejects.toThrow('Bank was checked against the bank');
  });

  it('refuses an account in another currency, of someone else, and viewers', async () => {
    const { run, read, choose, open, actor } = await person('strict');
    const other = await person('stranger');
    const foreignId = await other.open('Bank', 0);
    const usd = fileOf({ currency: 'USD', amount: '-5' });
    const accountId = await open('Rupees', 0);
    const choices = choose(await read(usd), usd);
    choices.accounts[0]!.to = { accountId };
    await expect(run(usd, choices)).rejects.toThrow('not in US Dollar');
    choices.accounts[0]!.to = { accountId: foreignId };
    await expect(run(usd, choices)).rejects.toThrow('from the list');
    const family = await createFamilySpace(db, actor, 'Family');
    await expect(readWallet(db, other.actor, { spaceId: family.id, text: FILE })).rejects.toThrow('Space not found');
    await expect(readWallet(db, { ...actor, via: 'ai' }, { spaceId: family.id, text: FILE })).rejects.toThrow(
      'assistant'
    );
  });
});

describe('undoing a Wallet import', () => {
  it('puts everything back as it was, and the file can come in again', async () => {
    const { run, open, balances, list, actor, spaceId } = await person('undoer');
    await open('Bank', 500_00);
    const names = async () =>
      (await db.select().from(ledgerAccount).where(eq(ledgerAccount.spaceId, spaceId))).map(item => item.name).sort();
    const before = await names();
    const { batchId } = await run();
    expect(await balances()).toEqual({ Bank: 500_00, Cash: 4_000_00 });
    await undoImport(db, actor, batchId);
    expect(await names()).toEqual(before);
    expect(await balances()).toEqual({ Bank: 500_00, Cash: 0 });
    expect(await list()).toEqual([]);
    expect(await run()).toMatchObject({ added: 5 });
  });

  it('keeps new accounts and categories that are used by now', async () => {
    const { run, balances, list, actor, spaceId } = await person('keeper');
    const { batchId } = await run();
    const cash = (await listAccounts(db, actor, 'all')).find(item => item.name === 'Cash')!;
    await addEntry(db, actor, {
      type: 'expense',
      date: '2026-12-01',
      description: 'Newspaper',
      amount: 10_00,
      accountId: cash.id,
      category: 'Fun',
    });
    await setBudget(db, actor, { spaceId, category: 'Pets, animals', amount: 500_00 });
    await undoImport(db, actor, batchId);
    expect(Object.keys(await balances())).toEqual(['Cash']);
    expect((await list()).map(row => row.description)).toEqual(['Newspaper']);
    const categories = await db.select().from(ledgerAccount).where(eq(ledgerAccount.spaceId, spaceId));
    expect(categories.some(item => item.name === 'Pets, animals')).toBe(true);
  });
});
