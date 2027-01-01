import type {
  Day,
  ImportResult,
  Minor,
  Paise,
  WalletCategory,
  WalletCheck,
  WalletChoices,
  WalletFile,
} from '@richebutler/contract';
import { and, eq } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { FALLBACKS, standardNames } from '@/core/categories';
import { CURRENCIES, currencyName, decimalsOf, RUPEE, rateOn, worthOf } from '@/core/currency';
import { CoreError } from '@/core/errors';
import { APP_KEY, findKnown, findSimilar, insertAll, shiftOpening } from '@/core/imports';
import { createAccount } from '@/core/ledger';
import { addDays, localTime } from '@/core/schedule';
import { requireRole } from '@/core/spaces';
import { StatementError } from '@/core/statement';
import { fittingCategory, parseWallet, rateIn, type ParsedWallet, type WalletRow } from '@/core/wallet-file';
import type { Database, Queryable, Transaction } from '@/db/client';
import { newId } from '@/db/ids';
import { authUser, importBatch, importRow, ledgerAccount, ledgerTransaction, MONEY_KINDS, posting } from '@/db/schema';

type Kind = WalletCategory['kind'];
type AccountRow = typeof ledgerAccount.$inferSelect;

const isMoney = (account: AccountRow) => (MONEY_KINDS as readonly string[]).includes(account.kind);
const kindOf = (row: WalletRow): Kind => (row.amount > 0 ? 'income' : 'expense');
const categoryKey = (row: WalletRow) => `${kindOf(row)}:${row.isMoved ? 'moved' : row.category}`;
const sameName = (one: string, other: string) => one.toLowerCase() === other.toLowerCase();

async function open(db: Queryable, actor: Actor, spaceId: string, text: string) {
  refuseAi(actor);
  const { kind } = await requireRole(db, actor, spaceId, 'editor');
  if (kind === 'group') throw new CoreError('invalid', 'A group holds shared expenses only, never accounts.');
  const [user] = await db.select().from(authUser).where(eq(authUser.id, actor.userId));
  const { day: today } = localTime(new Date(), user!.timezone);
  try {
    return { file: parseWallet(text, user!.timezone), today };
  } catch (error) {
    if (error instanceof StatementError) throw new CoreError('invalid', error.message);
    throw error;
  }
}

const accountsOf = (db: Queryable, spaceId: string) =>
  db.select().from(ledgerAccount).where(eq(ledgerAccount.spaceId, spaceId));

/** Shows what a file holds, and what each account and category could become. Nothing is saved, not even the file. */
export async function readWallet(
  db: Database,
  actor: Actor,
  { spaceId, text }: { spaceId: string; text: string }
): Promise<WalletFile> {
  const { file } = await open(db, actor, spaceId, text);
  const here = await accountsOf(db, spaceId);
  const standard = await standardNames(db, spaceId);
  const all = [...file.rows, ...file.moves.flatMap(move => [move.out, move.into])];
  const dates = all.map(row => row.date).sort();

  const categories = new Map<string, WalletCategory>();
  for (const row of file.rows) {
    const [key, kind] = [categoryKey(row), kindOf(row)];
    const before = categories.get(key);
    if (before) before.rows++;
    else categories.set(key, { key, name: row.category, kind, rows: 1, suggestion: null, isMoved: row.isMoved });
  }
  for (const item of categories.values()) {
    const same = here.find(
      account => account.kind === item.kind && !account.hiddenAt && sameName(account.name, item.name)
    );
    const other = categories.get(`${item.kind === 'income' ? 'expense' : 'income'}:${item.name}`);
    const fitting = fittingCategory(item.name, item.kind);
    item.suggestion =
      same?.name ??
      (fitting && standard.nameOf(item.kind, fitting)) ??
      // A few rows the other way round, such as a refund for groceries, are not worth a category of their own.
      (item.isMoved || (other && other.rows > item.rows) ? standard.nameOf(item.kind, FALLBACKS[item.kind]) : null);
  }

  return {
    from: dates[0]!,
    to: dates.at(-1)!,
    rows: all.length,
    leftOut: file.leftOut,
    transfers: file.moves.length,
    labelled: file.labelled,
    accounts: [...file.accounts].map(([key, { name, currency }]) => {
      const rows = all.filter(row => row.account === key);
      const same = here.find(item => isMoney(item) && item.currency === currency && sameName(item.name, name));
      return {
        key,
        name,
        currency,
        decimals: decimalsOf(currency),
        rows: rows.length,
        total: rows.reduce((sum, row) => sum + row.amount, 0),
        suggestion: same?.id ?? null,
        rate: currency !== RUPEE && file.isRupeeBased ? rateIn(rows) : null,
      };
    }),
    categories: [...categories.values()].sort((a, b) => a.kind.localeCompare(b.kind) || b.rows - a.rows),
  };
}

interface Plan {
  /** Rows whose other side is a category. */
  rows: WalletRow[];
  moves: ParsedWallet['moves'];
  known: Set<WalletRow>;
  similar: Map<WalletRow, { date: Day; description: string }>;
}

/** Sorts the rows by what has to happen with them. New accounts have no history, so nothing in them can be known. */
async function plan(db: Queryable, file: ParsedWallet, choices: WalletChoices, here: AccountRow[]): Promise<Plan> {
  const targets = new Map(choices.accounts.map(item => [item.key, item.to]));
  for (const [key, { name, currency }] of file.accounts) {
    const to = targets.get(key);
    if (to === undefined) throw new CoreError('invalid', `Choose what to do with ${name}.`);
    if (!to || !('accountId' in to)) continue;
    const account = here.find(item => item.id === to.accountId && isMoney(item));
    if (!account) throw new CoreError('invalid', `Choose an account from the list for ${name}.`);
    if (account.currency !== currency) {
      throw new CoreError(
        'invalid',
        `${account.name} is not in ${currencyName(currency)}. Make a new account for ${name}.`
      );
    }
  }
  const idOf = (row: WalletRow) => {
    const to = targets.get(row.account);
    return to && 'accountId' in to ? to.accountId : null;
  };
  const isWanted = (row: WalletRow) => targets.get(row.account) !== null;

  const rows = file.rows.filter(isWanted);
  const moves: Plan['moves'] = [];
  for (const move of file.moves) {
    const [out, into] = [isWanted(move.out), isWanted(move.into)];
    // Two accounts of Wallet that become one here: the money never left it.
    if (out && into && idOf(move.out) && idOf(move.out) === idOf(move.into)) continue;
    if (out && into) moves.push(move);
    else if (out) rows.push(move.out);
    else if (into) rows.push(move.into);
  }

  const known = new Set<WalletRow>();
  const similar: Plan['similar'] = new Map();
  const all = [...rows, ...moves.flatMap(move => [move.out, move.into])];
  for (const [accountId, mine] of Map.groupBy(all, idOf)) {
    if (!accountId) continue;
    const keys = new Map(mine.map(row => [APP_KEY + row.key, row]));
    for (const key of await findKnown(db, accountId, [...keys.keys()])) known.add(keys.get(key)!);
    const matches = await findSimilar(
      db,
      accountId,
      mine.filter(row => !known.has(row)),
      new Set(keys.keys()),
      false
    );
    for (const row of mine) {
      const match = matches.get(row.line);
      if (match) similar.set(row, match);
    }
  }
  for (const row of all) {
    const account = here.find(item => item.id === idOf(row));
    // The database refuses this too, but cannot say which of the accounts it is.
    const changesChecked = account?.lockedUntil && row.date > account.balanceDate && row.date <= account.lockedUntil;
    if (changesChecked && !known.has(row) && !similar.has(row)) {
      throw new CoreError(
        'conflict',
        `${account.name} was checked against the bank, and this file has more for that time. Unlock it on its own page first, or leave it out here.`
      );
    }
  }
  return { rows, moves, known, similar };
}

/** Says what would be added with these choices. Nothing is saved. */
export async function checkWallet(db: Database, actor: Actor, choices: WalletChoices): Promise<WalletCheck> {
  const { file } = await open(db, actor, choices.spaceId, choices.text);
  const here = await accountsOf(db, choices.spaceId);
  const { rows, moves, known, similar } = await plan(db, file, choices, here);
  const units = [...rows.map(row => [row]), ...moves.map(move => [move.out, move.into])];
  const result = { added: 0, imported: 0, similar: [] as WalletCheck['similar'] };
  const into = new Map(choices.accounts.flatMap(({ key, to }) => (to ? [[key, 0]] : [])));
  const names = new Map(choices.categories.map(item => [item.key, item.name]));
  const made = new Map<string, string>();
  for (const unit of units) {
    const match = unit.find(row => similar.has(row));
    if (unit.some(row => known.has(row))) result.imported++;
    else if (match) {
      const { name, currency } = file.accounts.get(match.account)!;
      result.similar.push({
        line: unit[0]!.line,
        date: match.date,
        description: match.description,
        account: name,
        amount: match.amount,
        currency,
        decimals: decimalsOf(currency),
        like: similar.get(match)!,
      });
    } else {
      result.added++;
      for (const row of unit) into.set(row.account, (into.get(row.account) ?? 0) + 1);
      const [row, name] = [unit[0]!, names.get(categoryKey(unit[0]!))];
      const isCategory = unit.length === 1 && name;
      if (isCategory && !here.some(item => item.kind === kindOf(row) && sameName(item.name, name)))
        made.set(`${kindOf(row)}:${name.toLowerCase()}`, name);
    }
  }
  result.similar.sort((a, b) => b.date.localeCompare(a.date) || a.line - b.line);
  return {
    ...result,
    accounts: [...into].map(([key, added]) => ({ key, added })),
    newCategories: [...new Set(made.values())],
  };
}

/**
 * Everyone has a cash account from the start. While nothing was ever written down in it, what the file adds up to is what
 * it holds, as for a new account. Otherwise older rows would count as part of a balance that nobody entered.
 */
async function startEmptyWallet(tx: Transaction, accountId: string, rows: WalletRow[]): Promise<void> {
  const first = rows.map(row => row.date).sort()[0];
  if (!first || (await tx.$count(posting, eq(posting.accountId, accountId))) > 0) return;
  await tx
    .update(ledgerAccount)
    .set({ balanceDate: addDays(first, -1) })
    .where(and(eq(ledgerAccount.id, accountId), eq(ledgerAccount.kind, 'cash')));
}

export interface WalletInput extends WalletChoices {
  fileName: string;
  /** Lines that look like something already there, but are to be added all the same. */
  addAnyway: number[];
}

/** Adds everything at once, or nothing. */
export async function importWallet(db: Database, actor: Actor, input: WalletInput): Promise<ImportResult> {
  const { spaceId } = input;
  return db.transaction(async tx => {
    const { file, today } = await open(tx, actor, spaceId, input.text);
    // One import at a time, so two of them cannot add the same rows or make the same category.
    await tx
      .select({ id: ledgerAccount.id })
      .from(ledgerAccount)
      .where(eq(ledgerAccount.spaceId, spaceId))
      .orderBy(ledgerAccount.id)
      .for('update');
    const { rows, moves, known, similar } = await plan(tx, file, input, await accountsOf(tx, spaceId));

    const made: string[] = [];
    const accountIds = new Map<string, string>();
    for (const { key, to } of input.accounts) {
      const source = file.accounts.get(key);
      if (!source || !to) continue;
      if ('accountId' in to) {
        accountIds.set(key, to.accountId);
        await startEmptyWallet(tx, to.accountId, [...rows, ...moves.flatMap(move => [move.out, move.into])]);
      } else accountIds.set(key, await makeAccount(tx, actor, spaceId, source.currency, today, to.create));
      if (!('accountId' in to)) made.push(accountIds.get(key)!);
    }
    const here = await accountsOf(tx, spaceId);
    const accountOf = (row: WalletRow) => here.find(item => item.id === accountIds.get(row.account))!;

    const anyway = new Set(input.addAnyway);
    const isNew = (...unit: WalletRow[]) =>
      !unit.some(row => known.has(row)) && (anyway.has(unit[0]!.line) || !unit.some(row => similar.has(row)));
    const newRows = rows.filter(row => isNew(row));
    const newMoves = moves.filter(move => isNew(move.out, move.into));
    if (newRows.length + newMoves.length === 0) throw new CoreError('invalid', 'There is nothing new in this file.');

    const categoryIds = await makeCategories(tx, actor, spaceId, input.categories, newRows, here, made);
    const rates = new Map<string, number>();
    const inRupees = async (row: WalletRow): Promise<Paise> => {
      const { id, currency } = accountOf(row);
      if (currency === RUPEE) return row.amount;
      // Wallet noted what it was worth on that day.
      if (file.isRupeeBased && row.mainAmount) return Math.sign(row.amount) * Math.abs(row.mainAmount);
      const rate = rates.get(`${id} ${row.date}`) ?? (await rateOn(tx, id, row.date));
      rates.set(`${id} ${row.date}`, rate);
      return worthOf(row.amount, currency, rate);
    };

    const batchId = newId();
    const transactions: (typeof ledgerTransaction.$inferInsert)[] = [];
    const postings: (typeof posting.$inferInsert)[] = [];
    const done: (typeof importRow.$inferInsert)[] = [];
    const shifts = new Map<string, { amount: Minor; first: Day }>();
    const add = (row: WalletRow, details: Pick<(typeof transactions)[number], 'type' | 'needsReview'>) => {
      const id = newId();
      const { date, description, note: bankText } = row;
      transactions.push({
        id,
        spaceId,
        date,
        description,
        bankText: bankText || null,
        addedBy: 'import',
        createdBy: actor.userId,
        ...details,
      });
      return id;
    };
    /** One side in an account of the person. Rows from before its balance was entered are already part of that balance. */
    const book = (transactionId: string, position: number, row: WalletRow, worth: Paise) => {
      const account = accountOf(row);
      postings.push({
        transactionId,
        position,
        spaceId,
        accountId: account.id,
        amount: worth,
        foreignAmount: account.currency === RUPEE ? null : row.amount,
      });
      // Only the first side counts as added, so moved money is one transaction in the list of imports.
      done.push({ accountId: account.id, key: APP_KEY + row.key, batchId, transactionId, created: position === 0 });
      if (row.date > account.balanceDate) return;
      const shift = shifts.get(account.id) ?? { amount: 0, first: row.date };
      shifts.set(account.id, {
        amount: shift.amount - row.amount,
        first: row.date < shift.first ? row.date : shift.first,
      });
    };

    for (const row of newRows) {
      const worth = await inRupees(row);
      const id = add(row, { type: kindOf(row), needsReview: row.isMoved });
      book(id, 0, row, worth);
      postings.push({
        transactionId: id,
        position: 1,
        spaceId,
        accountId: categoryIds.get(categoryKey(row))!,
        amount: -worth,
        foreignAmount: null,
      });
    }
    for (const { out, into } of newMoves) {
      // When one side is in rupees, that is exactly what it was worth.
      const worth = Math.abs(accountOf(into).currency === RUPEE ? into.amount : await inRupees(out));
      const id = add(out.note ? out : { ...out, description: into.description, note: into.note }, {
        type: 'transfer',
        needsReview: false,
      });
      book(id, 0, out, -worth);
      book(id, 1, into, worth);
    }

    await tx.insert(importBatch).values({
      id: batchId,
      spaceId,
      accountId: null,
      fileName: input.fileName,
      keepBalance: true,
      openingShifts: Object.fromEntries([...shifts].map(([id, shift]) => [id, shift.amount])),
      madeAccounts: made,
      createdBy: actor.userId,
    });
    await insertAll(transactions, chunk => tx.insert(ledgerTransaction).values(chunk));
    await insertAll(postings, chunk => tx.insert(posting).values(chunk));
    await insertAll(done, chunk => tx.insert(importRow).values(chunk));
    for (const [id, shift] of shifts) await shiftOpening(tx, actor, spaceId, id, shift.amount, shift.first);
    await audit(tx, actor, {
      action: 'import.create',
      spaceId,
      subjectId: batchId,
      detail: { from: 'wallet', added: String(transactions.length) },
    });
    return { batchId, added: transactions.length, linked: 0 };
  });
}

type NewWalletAccount = Extract<NonNullable<WalletChoices['accounts'][number]['to']>, { create: unknown }>['create'];

function makeAccount(
  tx: Transaction,
  actor: Actor,
  spaceId: string,
  currency: string,
  date: Day,
  { name, kind, balance, rate }: NewWalletAccount
): Promise<string> {
  if (currency !== RUPEE && !(CURRENCIES as readonly string[]).includes(currency)) {
    throw new CoreError('invalid', `This app does not know the currency ${currency}. Leave ${name} out.`);
  }
  return createAccount(tx, actor, { spaceId, name, kind, holder: null, currency, rate, openingBalance: balance, date });
}

/** Finds the category of each row, and makes those that are not there yet. */
async function makeCategories(
  tx: Transaction,
  actor: Actor,
  spaceId: string,
  choices: WalletChoices['categories'],
  rows: WalletRow[],
  here: AccountRow[],
  made: string[]
): Promise<Map<string, string>> {
  const names = new Map(choices.map(item => [item.key, item.name]));
  const standard = await standardNames(tx, spaceId);
  const ids = new Map<string, string>();
  const known = here
    .filter(item => item.kind === 'expense' || item.kind === 'income')
    .map(({ id, kind, name }) => ({ id, kind, name }));
  for (const row of rows) {
    const [key, kind] = [categoryKey(row), kindOf(row)];
    if (ids.has(key)) continue;
    // Moved money whose other account was left out was not on the list of categories.
    const name = names.get(key) ?? (row.isMoved ? standard.nameOf(kind, FALLBACKS[kind]) : null);
    if (!name) throw new CoreError('invalid', `Choose a category for ${row.category}.`);
    let found = known.find(item => item.kind === kind && sameName(item.name, name));
    if (!found) {
      const [created] = await tx
        .insert(ledgerAccount)
        .values({ spaceId, kind, name })
        .returning({ id: ledgerAccount.id });
      found = { id: created!.id, kind, name };
      known.push(found);
      made.push(created!.id);
      await audit(tx, actor, { action: 'category.add', spaceId, subjectId: created!.id });
    }
    ids.set(key, found.id);
  }
  return ids;
}
