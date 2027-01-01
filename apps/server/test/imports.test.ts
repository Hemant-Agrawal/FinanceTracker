import type { ImportChoice, ImportPreview, ImportRow } from '@richebutler/contract';
import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import * as access from '@/core/access';
import type { Actor } from '@/core/actor';
import { createBill, findMatches, payBill } from '@/core/bills';
import { listImports, previewImport, runImport, undoImport } from '@/core/imports';
import { addEntry, createAccount, listAccounts, listTransactions, setDeleted } from '@/core/ledger';
import { createFamilySpace } from '@/core/spaces';
import type { Database } from '@/db/client';
import { ledgerAccount, ledgerTransaction } from '@/db/schema';
import { APP_URL, createAdmin, createDatabase, createMember, privateSpace, tokenOf } from './helpers';

let db: Database;
let admin: Actor;

beforeAll(async () => {
  ({ db } = await createDatabase());
  admin = await createAdmin(db);
});

const HEADER = 'Date,Narration,Withdrawal,Deposit,Balance\n';
/** Made-up rows. The balance starts at 50,000. */
const DECEMBER = `${HEADER}01/12/2026,SALARY ACME,,"1,00,000.00","1,50,000.00"
02/12/2026,UPI-ASHOK KUMAR-ashok@okaxis-DEC,"30,000.00",,"1,20,000.00"
05/12/2026,UPI-NAMMA METRO-metro@ybl-RIDE,45.00,,"1,19,955.00"
05/12/2026,UPI-NAMMA METRO-metro@ybl-RIDE,45.00,,"1,19,910.00"
10/12/2026,UPI-SWIGGY-swiggy@axis-PAY,500.50,,"1,19,409.50"
`;

async function person(name: string, balance: number, balanceDate: string) {
  const actor = await createMember(db, admin, name);
  const spaceId = await privateSpace(db, actor);
  const open = (
    accountName: string,
    openingBalance = 0,
    kind: 'bank' | 'card' | 'investment' = 'bank',
    date = balanceDate
  ) => createAccount(db, actor, { spaceId, name: accountName, kind, holder: null, openingBalance, date });
  const accountId = await open('HDFC', balance);
  const preview = (text: string, id = accountId) => previewImport(db, actor, { accountId: id, text });
  const suggested = (rows: ImportRow[]): ImportChoice[] =>
    rows.flatMap((row): ImportChoice[] => {
      if (row.status === 'imported') return [];
      if (row.status === 'similar')
        return [{ line: row.line, action: 'same', transactionId: row.similar!.transactionId }];
      return [{ line: row.line, action: 'add', target: row.suggestion }];
    });
  const run = async (text: string, change: { choices?: ImportChoice[]; keepBalance?: boolean; id?: string } = {}) => {
    const seen = await preview(text, change.id);
    return runImport(db, actor, {
      accountId: change.id ?? accountId,
      text,
      mapping: seen.mapping,
      fileName: 'december.csv',
      keepBalance: change.keepBalance ?? true,
      choices: change.choices ?? suggested(seen.rows),
    });
  };
  const balanceOf = async (id = accountId) =>
    (await listAccounts(db, actor, 'all')).find(item => item.id === id)!.balance;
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
    ).rows;
  return { actor, spaceId, accountId, open, preview, run, balanceOf, list };
}

const statuses = (preview: ImportPreview) => preview.rows.map(row => row.status);

describe('importing', () => {
  it('adds every row once, with the names and categories people expect', async () => {
    const { run, preview, balanceOf, list } = await person('first', 50_000_00, '2026-11-30');
    const seen = await preview(DECEMBER);
    expect(seen.check).toEqual({ date: '2026-12-10', bank: 1_19_409_50, app: 50_000_00 });
    expect(await run(DECEMBER)).toMatchObject({ added: 5, linked: 0 });
    // The two equal metro rides on one day are both real.
    expect(await balanceOf()).toBe(1_19_409_50);
    const rows = (await list()).filter(row => row.type !== 'opening');
    expect(rows.map(row => [row.description, row.category, row.addedBy]).sort()).toEqual([
      ['Ashok Kumar', 'Other spending', 'import'],
      ['Namma Metro', 'Travel', 'import'],
      ['Namma Metro', 'Travel', 'import'],
      ['Salary Acme', 'Salary', 'import'],
      ['Swiggy', 'Eating out', 'import'],
    ]);
    expect(rows.find(row => row.description === 'Swiggy')!.bankText).toBe('UPI-SWIGGY-swiggy@axis-PAY');
  });

  it('skips what came before when files overlap, in any order and layout', async () => {
    const { run, preview, balanceOf } = await person('overlap', 50_000_00, '2026-11-30');
    await run(DECEMBER);
    expect(new Set(statuses(await preview(DECEMBER)))).toEqual(new Set(['imported']));
    const newestFirst = `Txn Date;Description;Debit;Credit
12-Dec-2026;UPI-DMART-dmart@ybl;1000.00;
10-Dec-2026;UPI-SWIGGY-swiggy@axis-PAY;500.50;
05-Dec-2026;UPI-NAMMA METRO-metro@ybl-RIDE;45.00;
05-Dec-2026;UPI-NAMMA METRO-metro@ybl-RIDE;45.00;
`;
    expect(statuses(await preview(newestFirst))).toEqual(['new', 'imported', 'imported', 'imported']);
    await run(newestFirst);
    expect(await balanceOf()).toBe(1_18_409_50);
  });

  it('stops two imports of the same file at the same moment from both counting', async () => {
    const { run, balanceOf } = await person('twice', 50_000_00, '2026-11-30');
    const results = await Promise.allSettled([run(DECEMBER), run(DECEMBER), run(DECEMBER)]);
    expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1);
    expect(await balanceOf()).toBe(1_19_409_50);
  });

  it('does not bring back something the person deleted', async () => {
    const { actor, run, preview, list } = await person('deleter', 0, '2026-11-30');
    await run(DECEMBER);
    await setDeleted(db, actor, (await list()).find(row => row.description === 'Swiggy')!.id, true);
    expect(new Set(statuses(await preview(DECEMBER)))).toEqual(new Set(['imported']));
  });

  it('learns a category from the last time', async () => {
    const { run, preview } = await person('learner', 0, '2026-11-30');
    const seen = await preview(DECEMBER);
    const rent = seen.rows[1]!;
    expect(rent).toMatchObject({ suggestion: { category: 'Other spending' }, isSure: false });
    await run(DECEMBER, { choices: [{ line: rent.line, action: 'add', target: { category: 'Home' } }] });
    const january = `${HEADER}02/01/2027,UPI-ASHOK KUMAR-ashok@okaxis-JAN,"30,000.00",,0\n`;
    expect((await preview(january)).rows[0]).toMatchObject({ suggestion: { category: 'Home' }, isSure: true });
    expect(statuses(await preview(DECEMBER)).filter(status => status === 'imported')).toHaveLength(1);
  });

  it('remembers corrected columns for the same layout', async () => {
    const { run, preview, actor, accountId } = await person('mapper', 0, '2026-11-30');
    const text = 'Date,Remarks,Info,Amount\n03/04/2026,X1,SWIGGY,-100\n';
    const { mapping, rows } = await preview(text);
    expect(rows[0]).toMatchObject({ date: '2026-04-03', bankText: 'X1' });
    const corrected = { ...mapping, description: 2, dateOrder: 'mdy' as const };
    const again = await previewImport(db, actor, { accountId, text, mapping: corrected });
    expect(again.rows[0]).toMatchObject({ date: '2026-03-04', bankText: 'SWIGGY' });
    await runImport(db, actor, {
      accountId,
      text,
      mapping: corrected,
      fileName: 'x.csv',
      keepBalance: false,
      choices: [{ line: 2, action: 'add', target: { category: 'Fun' } }],
    });
    expect((await preview(text.replace('-100', '-200'))).mapping).toEqual(corrected);
    expect((await preview(DECEMBER)).rows).toHaveLength(5);
    await expect(run('nothing here')).rejects.toMatchObject({ kind: 'invalid' });
  });
});

describe('balances', () => {
  it('keep today’s balance when older rows come in, and undo puts everything back', async () => {
    // The account was added on 15 December with the balance of that day.
    const { actor, run, balanceOf, list } = await person('late', 1_19_409_50, '2026-12-15');
    const { batchId } = await run(DECEMBER);
    expect(await balanceOf()).toBe(1_19_409_50);
    const opening = (await list()).find(row => row.type === 'opening')!;
    expect(opening).toMatchObject({ amount: 50_000_00, date: '2026-12-01' });
    // Even older rows, which are now before the moved opening balance.
    await run(`${HEADER}20/11/2026,OLD SHOP,100.00,,0\n16/12/2026,AFTER,10.00,,0\n`);
    expect(await balanceOf()).toBe(1_19_399_50);
    await undoImport(db, actor, batchId);
    expect(await balanceOf()).toBe(1_19_399_50);
    expect((await list()).filter(row => row.type !== 'opening')).toHaveLength(2);
    expect(await run(DECEMBER)).toMatchObject({ added: 5 });
    expect(await balanceOf()).toBe(1_19_399_50);
  });

  it('count older rows when the person says so', async () => {
    const { run, balanceOf } = await person('counts', 0, '2026-12-15');
    await run(DECEMBER, { keepBalance: false });
    expect(await balanceOf()).toBe(69_409_50);
  });

  it('work for accounts that started at zero, or end up there', async () => {
    const zero = await person('zero', 0, '2026-12-15');
    await zero.run(DECEMBER);
    expect(await zero.balanceOf()).toBe(0);
    const ends = await person('ends', 69_409_50, '2026-12-15');
    const { batchId } = await ends.run(DECEMBER);
    expect(await ends.balanceOf()).toBe(69_409_50);
    expect((await ends.list()).some(row => row.type === 'opening')).toBe(false);
    await undoImport(db, ends.actor, batchId);
    expect(await ends.balanceOf()).toBe(69_409_50);
  });
});

describe('a statement of an account that is not here yet', () => {
  const importInto = async (
    { actor, spaceId }: Awaited<ReturnType<typeof person>>,
    text: string,
    newAccount: { name: string; kind: 'bank' | 'card'; balance?: number },
    leaveOut: number[] = []
  ) => {
    const place = { newAccount: { spaceId, ...newAccount } };
    const seen = await previewImport(db, actor, { ...place, text });
    const done = await runImport(db, actor, {
      ...place,
      text,
      mapping: seen.mapping,
      fileName: 'december.csv',
      keepBalance: true,
      choices: seen.rows
        .filter(row => !leaveOut.includes(row.line))
        .map(row => ({ line: row.line, action: 'add', target: row.suggestion })),
    });
    return { seen, done };
  };
  const named = async (actor: Actor, name: string) =>
    (await listAccounts(db, actor, 'all')).find(item => item.name === name);

  it('makes it with the printed balance, and undo removes it', async () => {
    const one = await person('Nila', 0, '2026-12-31');
    const { seen, done } = await importInto(one, DECEMBER, { name: 'SBI 4321', kind: 'bank' });
    expect(seen.check).toEqual({ date: '2026-12-10', bank: 11_940_950, app: 11_940_950 });
    expect(done.added).toBe(5);
    expect(await named(one.actor, 'SBI 4321')).toMatchObject({ kind: 'bank', balance: 11_940_950 });
    const opening = (await one.list()).find(row => row.type === 'opening')!;
    expect(opening).toMatchObject({ date: '2026-12-01', amount: 5_000_000 });

    await undoImport(db, one.actor, done.batchId);
    expect(await named(one.actor, 'SBI 4321')).toBeUndefined();
    expect(await one.list()).toEqual([]);
    await importInto(one, DECEMBER, { name: 'SBI 4321', kind: 'bank' });
  });

  it('saves nothing for a preview', async () => {
    const { actor, spaceId } = await person('Omar', 0, '2026-12-31');
    await previewImport(db, actor, { newAccount: { spaceId, name: 'Axis', kind: 'bank' }, text: DECEMBER });
    expect(await named(actor, 'Axis')).toBeUndefined();
  });

  it('keeps the printed balance when a row is left out', async () => {
    const one = await person('Padma', 0, '2026-12-31');
    const { seen } = await importInto(one, DECEMBER, { name: 'Axis', kind: 'bank' }, [3]);
    expect(seen.rows).toHaveLength(5);
    expect((await named(one.actor, 'Axis'))!.balance).toBe(11_940_950);
  });

  it('starts at zero or ends at the balance someone typed when the file prints none', async () => {
    const one = await person('Qadir', 0, '2026-12-31');
    const text = 'Date,Details,Amount\n03/12/2026,AMAZON,"2,000.00 Dr"\n05/12/2026,SWIGGY,500.00 Dr\n';
    const { seen } = await importInto(one, text, { name: 'ICICI card', kind: 'card' });
    expect(seen.check).toBeNull();
    expect((await named(one.actor, 'ICICI card'))!.balance).toBe(-250_000);
    await importInto(one, text, { name: 'Axis card', kind: 'card', balance: -900_000 });
    expect((await named(one.actor, 'Axis card'))!.balance).toBe(-900_000);
  });

  it('refuses a taken name, another person’s space, and both or no account', async () => {
    const one = await person('Rekha', 0, '2026-12-31');
    const other = await person('Salim', 0, '2026-12-31');
    const look = (place: Parameters<typeof previewImport>[2]) => previewImport(db, one.actor, place);
    const newAccount = { spaceId: one.spaceId, name: 'HDFC', kind: 'bank' as const };
    await expect(look({ newAccount, text: DECEMBER })).rejects.toThrow('already has an account called HDFC');
    await expect(
      look({ newAccount: { ...newAccount, spaceId: other.spaceId, name: 'Mine' }, text: DECEMBER })
    ).rejects.toThrow('not found');
    await expect(look({ text: DECEMBER })).rejects.toThrow('Choose an account.');
    await expect(look({ newAccount, accountId: one.accountId, text: DECEMBER })).rejects.toThrow('Choose an account.');
  });
});

describe('transactions that are already there', () => {
  it('are offered as the same, each only once', async () => {
    const { actor, accountId, run, preview, balanceOf } = await person('typed', 50_000_00, '2026-11-30');
    const lunch = await addEntry(db, actor, {
      type: 'expense',
      accountId,
      category: 'Eating out',
      amount: 500_50,
      date: '2026-12-08',
      description: 'Lunch',
    });
    await addEntry(db, actor, {
      type: 'expense',
      accountId,
      category: 'Travel',
      amount: 45_00,
      date: '2026-12-05',
      description: 'Metro',
    });
    const seen = await preview(DECEMBER);
    expect(statuses(seen)).toEqual(['new', 'new', 'similar', 'new', 'similar']);
    expect(seen.rows[4]!.similar).toMatchObject({ transactionId: lunch, description: 'Lunch' });
    expect(await run(DECEMBER)).toMatchObject({ added: 3, linked: 2 });
    expect(await balanceOf()).toBe(1_19_409_50);
    expect(new Set(statuses(await preview(DECEMBER)))).toEqual(new Set(['imported']));
  });

  it('are recognised when the bank changes its wording, without hiding real repeats', async () => {
    const { actor, accountId, run, preview, balanceOf } = await person('reworded', 50_000_00, '2026-11-30');
    await run(DECEMBER);
    const reworded = DECEMBER.replaceAll('UPI-', 'UPI/')
      .replaceAll('SALARY ACME', 'NEFT ACME PAYROLL')
      .replaceAll('@', ' at ');
    const seen = await preview(reworded.replaceAll('metro', 'subway'));
    expect(seen.rows.every(row => row.status !== 'new')).toBe(true);
    expect(await run(reworded.replaceAll('metro', 'subway'))).toMatchObject({ added: 0 });
    expect(await balanceOf()).toBe(1_19_409_50);

    // A third ride on the same day, and one the day after, are new payments.
    const more = `${DECEMBER}05/12/2026,UPI-NAMMA METRO-metro@ybl-RIDE,45.00,,0\n06/12/2026,UPI-NAMMA METRO-metro@ybl-RIDE,45.00,,0\n`;
    expect(statuses(await preview(more)).slice(-2)).toEqual(['new', 'new']);
    const nextDay = `${HEADER}06/12/2026,UPI-NAMMA METRO-metro@ybl-RIDE,45.00,,0\n`;
    expect(statuses(await previewImport(db, actor, { accountId, text: nextDay }))).toEqual(['new']);
  });

  it('recognise moved money in both accounts’ statements', async () => {
    const { actor, open, run, preview, balanceOf } = await person('mover', 50_000_00, '2026-11-30');
    const other = await open('SBI', 10_000_00);
    const out = `${HEADER}07/12/2026,NEFT TO SELF SBI,"5,000.00",,"45,000.00"\n`;
    const back = 'Date,Description,Debit,Credit\n08/12/2026,NEFT FROM HDFC,,5000\n';
    const first = await run(out, { choices: [{ line: 2, action: 'add', target: { accountId: other } }] });
    expect([await balanceOf(), await balanceOf(other)]).toEqual([45_000_00, 15_000_00]);
    expect(statuses(await preview(back, other))).toEqual(['similar']);
    await run(back, { id: other });
    expect([await balanceOf(), await balanceOf(other)]).toEqual([45_000_00, 15_000_00]);
    await undoImport(db, actor, first.batchId);
    expect([await balanceOf(), await balanceOf(other)]).toEqual([50_000_00, 10_000_00]);
    // The other statement's line is free again, and works in the other direction.
    expect(statuses(await preview(back, other))).toEqual(['new']);
    const { mapping } = await preview(back, other);
    const own = (await listAccounts(db, actor, 'all')).find(item => item.name === 'HDFC')!.id;
    await runImport(db, actor, {
      accountId: other,
      text: back,
      mapping,
      fileName: 'sbi.csv',
      keepBalance: true,
      choices: [{ line: 2, action: 'add', target: { accountId: own } }],
    });
    expect([await balanceOf(), await balanceOf(other)]).toEqual([45_000_00, 15_000_00]);
  });

  it('can pay a bill, and then the import cannot be undone underneath it', async () => {
    const { actor, accountId, run, list } = await person('biller', 0, '2026-11-30');
    const { batchId } = await run(DECEMBER);
    const bill = await createBill(db, actor, {
      name: 'Rent',
      kind: 'bill',
      amount: 30_000_00,
      accountId,
      category: 'Home',
      frequency: 'monthly',
      nextDue: '2026-12-01',
      endDate: null,
      remindDaysBefore: 3,
      responsibleId: null,
    });
    const rent = (await list()).find(row => row.description === 'Ashok Kumar')!;
    expect((await findMatches(db, actor, bill)).map(item => item.id)).toEqual([rent.id]);
    await payBill(db, actor, bill, { dueDate: '2026-12-01', transactionId: rent.id });
    await expect(undoImport(db, actor, batchId)).rejects.toMatchObject({ kind: 'conflict' });
  });
});

describe('limits', () => {
  it('keeps strangers and viewers out', async () => {
    const owner = await person('owner', 0, '2026-11-30');
    const stranger = await person('stranger', 0, '2026-11-30');
    const { batchId } = await owner.run(DECEMBER);
    for (const actor of [stranger.actor, admin]) {
      const attempts = await Promise.allSettled([
        previewImport(db, actor, { accountId: owner.accountId, text: DECEMBER }),
        undoImport(db, actor, batchId),
      ]);
      for (const attempt of attempts)
        expect(attempt).toMatchObject({ status: 'rejected', reason: { kind: 'missing' } });
      expect((await listImports(db, actor)).map(item => item.id)).not.toContain(batchId);
    }
    const mine = await stranger.preview(DECEMBER);
    // Another person's account cannot be the other side of moved money.
    await expect(
      stranger.run(DECEMBER, {
        choices: [{ line: mine.rows[1]!.line, action: 'add', target: { accountId: owner.accountId } }],
      })
    ).rejects.toMatchObject({ kind: 'invalid' });

    const family = await createFamilySpace(db, owner.actor, 'Home');
    const joint = await createAccount(db, owner.actor, {
      spaceId: family.id,
      name: 'Joint',
      kind: 'bank',
      holder: null,
      openingBalance: 0,
      date: '2026-11-30',
    });
    const invite = await access.createInvite(db, owner.actor, APP_URL, { spaceId: family.id, role: 'viewer' });
    await access.acceptInvite(db, stranger.actor, tokenOf(invite.url));
    await expect(previewImport(db, stranger.actor, { accountId: joint, text: DECEMBER })).rejects.toMatchObject({
      kind: 'forbidden',
    });
  });

  it('refuses made-up choices', async () => {
    const { run } = await person('tricky', 0, '2026-11-30');
    const reject = (choice: ImportChoice) => expect(run(DECEMBER, { choices: [choice] })).rejects.toBeDefined();
    await reject({ line: 2, action: 'same', transactionId: crypto.randomUUID() });
    await reject({ line: 2, action: 'add', target: { category: 'Groceries' } });
    await reject({ line: 2, action: 'add' });
    await reject({ line: 999, action: 'add', target: { category: 'Salary' } });
  });

  it('handles a large file quickly', async () => {
    const { run, preview, balanceOf } = await person('large', 0, '2026-01-01');
    const lines = Array.from({ length: 6000 }, (_, i) => {
      const day = new Date(Date.UTC(2026, 0, 2 + (i % 360))).toISOString().slice(0, 10);
      return `${day},SHOP ${i},1.00,,`;
    });
    const text = `Date,Narration,Withdrawal,Deposit\n${lines.join('\n')}\n`;
    const start = performance.now();
    expect(await run(text)).toMatchObject({ added: 6000 });
    expect(await balanceOf()).toBe(-6000_00);
    expect(statuses(await preview(text)).every(status => status === 'imported')).toBe(true);
    expect(performance.now() - start).toBeLessThan(10_000);
  });
});

it('never keeps the bank’s file, only the text of each row', async () => {
  const { run, accountId } = await person('private', 0, '2026-11-30');
  await run(`Customer 99887766,,,,\n${DECEMBER}`);
  const [account] = await db.select().from(ledgerAccount).where(eq(ledgerAccount.id, accountId));
  const texts = await db.select({ text: ledgerTransaction.bankText }).from(ledgerTransaction);
  expect(JSON.stringify([account, texts])).not.toContain('99887766');
});
