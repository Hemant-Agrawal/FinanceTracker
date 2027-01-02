import { createHash } from 'node:crypto';
import type {
  AddedBy,
  Day,
  ImportBatch,
  ImportChoice,
  ImportPreview,
  ImportResult,
  ImportRow,
  Minor,
  Paise,
  Rule,
  StatementMapping,
  StatementPlace,
} from '@richebutler/contract';
import { and, desc, eq, gte, inArray, isNotNull, isNull, lte, ne, sql } from 'drizzle-orm';
import { audit, type Actor, refuseAi } from '@/core/actor';
import { FALLBACKS, standardNames } from '@/core/categories';
import { decimalsOf, RUPEE, rateOn, worthOf } from '@/core/currency';
import { CoreError } from '@/core/errors';
import { OPENING_ACCOUNT, requireRole } from '@/core/spaces';
import { withoutSaving } from '@/core/holding-imports';
import { createAccount, ownAmount, writableAccount } from '@/core/ledger';
import { knownCategory, namedCategory, payeeKey, payeeOf } from '@/core/payee';
import { listRules, matchRule } from '@/core/rules';
import { addDays, daysBetween } from '@/core/schedule';
import { closingBalance, guessMapping, parseCsv, readRows, StatementError, type StatementRow } from '@/core/statement';
import { releaseFile } from '@/core/statement-files';
import type { Database, Queryable, Transaction } from '@/db/client';
import { newId } from '@/db/ids';
import {
  asset,
  authUser,
  bill,
  billEvent,
  budget,
  goalAccount,
  holding,
  holdingImport,
  importBatch,
  importRow,
  ledgerAccount,
  ledgerTransaction,
  MONEY_KINDS,
  posting,
  rewardPlan,
  rewardRuleCategory,
  rule,
  spaceMember,
  splitAccount,
  splitEntry,
  splitLink,
  statementFile,
  vaultItem,
} from '@/db/schema';

/** Banks book a payment up to a few days after it was made. */
const SIMILAR_DAYS = 3;
const HISTORY = 3000;
const CHUNK = 500;
/** Starts the key of rows from another app. Someone wrote those down, so their day may differ from the bank's. */
export const APP_KEY = 'app:';

export interface StatementFile extends StatementPlace {
  text: string;
  /** Left out at first, so the columns are guessed. */
  mapping?: StatementMapping;
}

/**
 * Identifies a statement line, however often it is downloaded again. Two equal lines on one day, such as two metro
 * rides, are told apart by counting them. The line number is not part of it, because it differs between files.
 */
function withKeys(rows: StatementRow[]): (StatementRow & { key: string })[] {
  const seen = new Map<string, number>();
  return rows.map(row => {
    const text = `${row.date}|${row.amount}|${row.bankText.toLowerCase().replace(/[^\p{L}\d]+/gu, '')}`;
    const count = seen.get(text) ?? 0;
    seen.set(text, count + 1);
    return { ...row, key: createHash('sha256').update(`${text}|${count}`).digest('base64url') };
  });
}

function read(file: StatementFile, isCard: boolean, saved: { columns: string[]; mapping: StatementMapping } | null) {
  try {
    const lines = parseCsv(file.text);
    let mapping = file.mapping;
    if (!mapping) {
      mapping = guessMapping(lines, isCard);
      // The same bank layout as last time, so the person's own corrections are used again.
      const sameLayout = JSON.stringify(saved?.columns) === JSON.stringify(lines[mapping.headerLine]);
      if (saved && sameLayout) mapping = { ...saved.mapping, headerLine: mapping.headerLine };
    }
    const columns = lines[mapping.headerLine];
    if (!columns) throw new StatementError('The line with column names is not in this file.');
    const { rows, leftOut } = readRows(lines, mapping);
    return { columns, mapping, leftOut, rows: withKeys(rows) };
  } catch (error) {
    if (error instanceof StatementError) throw new CoreError('invalid', error.message);
    throw error;
  }
}

/**
 * Existing transactions on this account that could be the same payment: added by hand, by a bill, from another
 * account, or from an earlier file with other wording.
 */
export async function findSimilar(
  db: Queryable,
  accountId: string,
  rows: Pick<StatementRow, 'line' | 'date' | 'amount'>[],
  keysInFile: Set<string>,
  isBankFile = true
) {
  const similar = new Map<number, NonNullable<ImportRow['similar']>>();
  if (rows.length === 0) return similar;
  const dates = rows.map(row => row.date).sort();
  const candidates = await db
    .select({
      transactionId: ledgerTransaction.id,
      date: ledgerTransaction.date,
      description: ledgerTransaction.description,
      amount: ownAmount,
      importedAs: sql<string[]>`array(
        select ${importRow.key} from ${importRow}
        where ${importRow.accountId} = ${accountId} and ${importRow.transactionId} = ${ledgerTransaction.id}
      )`,
    })
    .from(posting)
    .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, posting.transactionId))
    .where(
      and(
        eq(posting.accountId, accountId),
        isNull(ledgerTransaction.voidedAt),
        ne(ledgerTransaction.type, 'opening'),

        gte(ledgerTransaction.date, addDays(dates[0]!, -SIMILAR_DAYS)),
        lte(ledgerTransaction.date, addDays(dates.at(-1)!, SIMILAR_DAYS))
      )
    )
    .orderBy(ledgerTransaction.date, ledgerTransaction.id);
  // Closest dates first, and each transaction can only be the match of one line.
  const byAmount = Map.groupBy(
    // One that is itself in this file is a different payment.
    candidates.filter(item => !item.importedAs.some(key => keysInFile.has(key))),
    item => item.amount
  );
  // An imported one has the bank's own date. It only looks new because the wording or the columns changed.
  const isExact = (importedAs: string[]) => isBankFile && importedAs.some(key => !key.startsWith(APP_KEY));
  const pairs = rows.flatMap(row =>
    (byAmount.get(row.amount) ?? [])
      .map(item => ({ row, item, days: Math.abs(daysBetween(row.date, item.date)) }))
      .filter(pair => pair.days <= (isExact(pair.item.importedAs) ? 0 : SIMILAR_DAYS))
  );
  pairs.sort((a, b) => a.days - b.days || a.row.line - b.row.line);
  const used = new Set<string>();
  for (const { row, item } of pairs) {
    if (similar.has(row.line) || used.has(item.transactionId)) continue;
    used.add(item.transactionId);
    const { transactionId, date, description } = item;
    similar.set(row.line, { transactionId, date, description });
  }
  return similar;
}

/** Where this space put each payee last time, separately for money out and in. */
async function learnTargets(db: Queryable, spaceId: string): Promise<Map<string, { category: string }>> {
  const recent = await db
    .select({
      id: ledgerTransaction.id,
      type: ledgerTransaction.type,
      description: ledgerTransaction.description,
      category: ledgerAccount.name,
    })
    .from(ledgerTransaction)
    .innerJoin(posting, and(eq(posting.transactionId, ledgerTransaction.id), eq(posting.position, 1)))
    .innerJoin(ledgerAccount, eq(ledgerAccount.id, posting.accountId))
    .where(
      and(
        eq(ledgerTransaction.spaceId, spaceId),
        isNull(ledgerTransaction.voidedAt),
        inArray(ledgerTransaction.type, ['expense', 'income'])
      )
    )
    .orderBy(desc(ledgerTransaction.date), desc(ledgerTransaction.createdAt), desc(ledgerTransaction.id))
    .limit(HISTORY);
  const learned = new Map<string, { category: string }>();
  for (const { type, description, category } of recent) {
    const key = `${type}:${payeeKey(description)}`;
    if (!learned.has(key)) learned.set(key, { category });
  }
  return learned;
}

function suggest(
  row: StatementRow,
  description: string,
  learned: Map<string, { category: string }>,
  categories: Awaited<ReturnType<typeof standardNames>>,
  rules: Rule[]
): Pick<ImportRow, 'suggestion' | 'isSure' | 'byRule'> {
  const kind = row.amount > 0 ? 'income' : 'expense';
  const byRule = matchRule(rules, kind, row.bankText, description);
  if (byRule) return { suggestion: { category: byRule.category }, isSure: true, byRule: true };
  const before = learned.get(`${kind}:${payeeKey(description)}`);
  if (before && categories.isOffered(kind, before.category)) return { suggestion: before, isSure: true, byRule: false };
  // The rules know the starting categories. This space may have renamed or hidden them.
  const standard = knownCategory(row.bankText, kind === 'income');
  const known = standard && categories.nameOf(kind, standard);
  if (known) return { suggestion: { category: known }, isSure: true, byRule: false };
  const own = namedCategory(row.bankText, categories.ownNames(kind));
  if (own) return { suggestion: { category: own }, isSure: false, byRule: false };
  return { suggestion: { category: categories.nameOf(kind, FALLBACKS[kind])! }, isSure: false, byRule: false };
}

/** The name a rule gives, or the one that was found. */
const renamed = (rules: Rule[], amount: Minor, bankText: string, found: string) =>
  matchRule(rules, amount > 0 ? 'income' : 'expense', bankText, found)?.rename ?? found;

async function lockAccount(tx: Transaction, actor: Actor, accountId: string) {
  const { spaceId } = await writableAccount(tx, actor, accountId);
  // One import per account at a time, so two of them cannot add the same lines.
  const [account] = await tx.select().from(ledgerAccount).where(eq(ledgerAccount.id, accountId)).for('update');
  return { ...account!, spaceId };
}

/**
 * The account a statement goes into. One that is not there yet is made from the statement: it ends with the balance
 * that was given or printed, and otherwise starts at zero before the first row.
 */
async function openAccount(tx: Transaction, actor: Actor, file: StatementFile) {
  const { accountId, newAccount } = file;
  if (Boolean(accountId) === Boolean(newAccount)) throw new CoreError('invalid', 'Choose an account.');
  if (!newAccount) return { account: await lockAccount(tx, actor, accountId!), isNew: false, hasBalance: true };
  const { spaceId, name, kind } = newAccount;
  const { rows } = read(file, kind === 'card', null);
  const days = rows.map(row => row.date).sort();
  const closing = closingBalance(rows);
  const last = closing?.date ?? days.at(-1) ?? new Date().toISOString().slice(0, 10);
  const balance = newAccount.balance ?? closing?.balance;
  const hasBalance = balance !== undefined;
  const made = await createAccount(tx, actor, {
    spaceId,
    name,
    kind,
    holder: null,
    openingBalance: balance ?? 0,
    date: hasBalance || !days[0] ? last : addDays(days[0], -1),
  });
  return { account: await lockAccount(tx, actor, made), isNew: true, hasBalance };
}

/** The category and name for one payment that did not come from a file, worked out in the same way. */
export async function suggestFor(
  tx: Transaction,
  actor: Actor,
  spaceId: string,
  { payee, amount }: { payee: string; amount: Minor }
): Promise<{ category: string; description: string; byRule: boolean }> {
  const rules = await listRules(tx, actor, spaceId);
  const row = { line: 0, date: '', bankText: payee, amount, balance: null };
  const { suggestion, byRule } = suggest(
    row,
    payee,
    await learnTargets(tx, spaceId),
    await standardNames(tx, spaceId),
    rules
  );
  return {
    category: (suggestion as { category: string }).category,
    description: renamed(rules, amount, payee, payee),
    byRule,
  };
}

/** Which of these rows came into this account before. */
export async function findKnown(db: Queryable, accountId: string, keys: string[]): Promise<Set<string>> {
  const known = new Set<string>();
  for (let i = 0; i < keys.length; i += CHUNK) {
    const found = await db
      .select({ key: importRow.key })
      .from(importRow)
      .where(and(eq(importRow.accountId, accountId), inArray(importRow.key, keys.slice(i, i + CHUNK))));
    found.forEach(item => known.add(item.key));
  }
  return known;
}

/** Writes many rows in parts, because one statement can only hold so many values. */
export async function insertAll<T>(items: T[], insert: (chunk: T[]) => PromiseLike<unknown>): Promise<void> {
  for (let i = 0; i < items.length; i += CHUNK) await insert(items.slice(i, i + CHUNK));
}

/** A category for what someone is typing, or null when there is nothing to go by. */
export async function suggestCategory(
  db: Database,
  actor: Actor,
  spaceId: string,
  { text, kind }: { text: string; kind: 'expense' | 'income' }
): Promise<string | null> {
  refuseAi(actor);
  return db.transaction(async tx => {
    await requireRole(tx, actor, spaceId, 'viewer');
    const categories = await standardNames(tx, spaceId);
    const row = { line: 0, date: '', bankText: text, amount: kind === 'income' ? 1 : -1, balance: null };
    const found = suggest(row, text, await learnTargets(tx, spaceId), categories, await listRules(tx, actor, spaceId));
    const { category } = found.suggestion as { category: string };
    return !found.isSure && category === categories.nameOf(kind, FALLBACKS[kind]) ? null : category;
  });
}

async function classify(db: Queryable, account: typeof ledgerAccount.$inferSelect, file: StatementFile) {
  const { rows, ...parsed } = read(file, account.kind === 'card', account.importMapping);
  const keysInFile = new Set(rows.map(row => row.key));
  const known = await findKnown(db, account.id, [...keysInFile]);
  const similar = await findSimilar(
    db,
    account.id,
    rows.filter(row => !known.has(row.key)),
    keysInFile
  );
  return { ...parsed, rows, known, similar };
}

/** Shows what a file holds. Nothing is saved. */
export async function previewImport(db: Database, actor: Actor, file: StatementFile): Promise<ImportPreview> {
  refuseAi(actor);
  return withoutSaving(db, async tx => {
    const { account } = await openAccount(tx, actor, file);
    const { columns, mapping, leftOut, rows, known, similar } = await classify(tx, account, file);
    const learned = await learnTargets(tx, account.spaceId);
    const categories = await standardNames(tx, account.spaceId);
    const rules = await listRules(tx, actor, account.spaceId);
    const closing = closingBalance(rows);
    let check: ImportPreview['check'] = null;
    if (closing) {
      const [sum] = await tx
        .select({ total: sql<string>`coalesce(sum(${ownAmount}), 0)` })
        .from(posting)
        .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, posting.transactionId))
        .where(
          and(
            eq(posting.accountId, account.id),
            isNull(ledgerTransaction.voidedAt),
            // The opening balance always counts, because an import moves it to before the first row.
            sql`(${ledgerTransaction.type} = 'opening' or ${ledgerTransaction.date} <= ${closing.date})`
          )
        );
      check = { date: closing.date, bank: closing.balance, app: Number(sum!.total) };
    }
    return {
      columns,
      mapping,
      leftOut,
      balanceDate: account.balanceDate,
      currency: { currency: account.currency, decimals: decimalsOf(account.currency) },
      check,
      rows: rows.map(({ line, date, bankText, amount, key }): ImportRow => {
        const found = payeeOf(bankText);
        const description = renamed(rules, amount, bankText, found);
        const match = similar.get(line) ?? null;
        return {
          line,
          date,
          description,
          bankText,
          amount,
          status: known.has(key) ? 'imported' : match ? 'similar' : 'new',
          similar: match,
          ...suggest({ line, date, bankText, amount, balance: null }, description, learned, categories, rules),
          payee: payeeKey(found),
          beforeBalance: date <= account.balanceDate,
        };
      }),
    };
  });
}

export interface ImportInput extends StatementFile {
  mapping: StatementMapping;
  fileName: string;
  /** Rows from before the balance was entered are already part of it, so the balance stays the same. */
  keepBalance: boolean;
  choices: ImportChoice[];
}

export async function runImport(db: Database, actor: Actor, input: ImportInput): Promise<ImportResult> {
  refuseAi(actor);
  return db.transaction(async tx => {
    const { account, isNew, hasBalance } = await openAccount(tx, actor, input);
    const { spaceId } = account;
    // The balance of a new account is the one after its last row, whatever happens to the others.
    const keeps = (id: string) => (isNew && id === account.id ? hasBalance : input.keepBalance);
    const { rows, columns, mapping, known, similar } = await classify(tx, account, input);
    const choices = new Map(input.choices.map(choice => [choice.line, choice]));
    // Every account of the space, to turn categories into accounts and check moved money.
    const accounts = await tx.select().from(ledgerAccount).where(eq(ledgerAccount.spaceId, spaceId));

    const rules = await listRules(tx, actor, spaceId);
    const batchId = newId();
    const transactions: (typeof ledgerTransaction.$inferInsert)[] = [];
    const postings: (typeof posting.$inferInsert)[] = [];
    const done: (typeof importRow.$inferInsert)[] = [];
    const shifts = new Map<string, { amount: Paise; first: Day }>();
    // Rows of one day share a rate, so each is only looked up once.
    const rates = new Map<Day, number>();
    const inRupees = async (amount: Minor, day: Day): Promise<Paise> => {
      if (account.currency === RUPEE) return amount;
      const rate = rates.get(day) ?? (await rateOn(tx, account.id, day));
      rates.set(day, rate);
      return worthOf(amount, account.currency, rate);
    };
    let linked = 0;

    for (const row of rows) {
      const choice = choices.get(row.line);
      if (!choice) continue;
      if (known.has(row.key)) throw new CoreError('conflict', 'Some rows were already imported. Read the file again.');
      if (choice.action === 'same') {
        const match = similar.get(row.line);
        if (!match || match.transactionId !== choice.transactionId) {
          throw new CoreError('conflict', 'The transactions have changed. Read the file again.');
        }
        done.push({ accountId: account.id, key: row.key, batchId, transactionId: match.transactionId, created: false });
        linked++;
        continue;
      }

      const { target } = choice;
      if (!target) throw new CoreError('invalid', `Line ${row.line} has no category.`);
      const isIncome = row.amount > 0;
      const other = accounts.find(item =>
        'accountId' in target
          ? item.id === target.accountId && (MONEY_KINDS as readonly string[]).includes(item.kind)
          : item.kind === (isIncome ? 'income' : 'expense') && item.name === target.category
      );
      if (!other || other.id === account.id) {
        throw new CoreError('invalid', `Line ${row.line}: choose a category or account from the list.`);
      }
      const isTransfer = 'accountId' in target;
      if (isTransfer && other.currency !== account.currency) {
        throw new CoreError(
          'invalid',
          `Line ${row.line}: ${other.name} has another currency. Choose a category here, or leave it out and add it by hand.`
        );
      }
      const id = newId();
      transactions.push({
        id,
        spaceId,
        date: row.date,
        description: isTransfer
          ? payeeOf(row.bankText)
          : renamed(rules, row.amount, row.bankText, payeeOf(row.bankText)),
        needsReview: choice.unsure === true && !isTransfer,
        bankText: row.bankText,
        type: isTransfer ? 'transfer' : isIncome ? 'income' : 'expense',
        addedBy: 'import',
        createdBy: actor.userId,
      });
      // Moved money is always listed under the account it left.
      const [first, second] = isTransfer && isIncome ? [other, account] : [account, other];
      const amount = isTransfer ? -Math.abs(row.amount) : row.amount;
      const worth = await inRupees(amount, row.date);
      const isForeign = account.currency !== RUPEE;
      postings.push(
        {
          transactionId: id,
          position: 0,
          spaceId,
          accountId: first.id,
          amount: worth,
          foreignAmount: isForeign ? amount : null,
        },
        {
          transactionId: id,
          position: 1,
          spaceId,
          accountId: second.id,
          amount: -worth,
          foreignAmount: isForeign && isTransfer ? -amount : null,
        }
      );
      done.push({ accountId: account.id, key: row.key, batchId, transactionId: id, created: true });

      for (const [touched, change] of [
        [first, amount],
        [second, -amount],
      ] as const) {
        const isMoney = (MONEY_KINDS as readonly string[]).includes(touched.kind);
        if (!isMoney || !keeps(touched.id) || row.date > touched.balanceDate) continue;
        const shift = shifts.get(touched.id) ?? { amount: 0, first: row.date };
        shifts.set(touched.id, {
          amount: shift.amount - change,
          first: row.date < shift.first ? row.date : shift.first,
        });
      }
    }
    if (done.length === 0) throw new CoreError('invalid', 'Choose at least one row to import.');

    await tx.insert(importBatch).values({
      id: batchId,
      spaceId,
      accountId: account.id,
      fileName: input.fileName,
      keepBalance: input.keepBalance,
      openingShifts: Object.fromEntries([...shifts].map(([id, shift]) => [id, shift.amount])),
      madeAccounts: isNew ? [account.id] : [],
      createdBy: actor.userId,
    });
    await insertAll(transactions, chunk => tx.insert(ledgerTransaction).values(chunk));
    await insertAll(postings, chunk => tx.insert(posting).values(chunk));
    await insertAll(done, chunk => tx.insert(importRow).values(chunk));
    for (const [id, shift] of shifts) await shiftOpening(tx, actor, spaceId, id, shift.amount, shift.first);
    await tx.update(ledgerAccount).set({ importMapping: { columns, mapping } }).where(eq(ledgerAccount.id, account.id));
    await audit(tx, actor, {
      action: 'import.create',
      spaceId,
      subjectId: batchId,
      detail: { added: String(transactions.length), linked: String(linked) },
    });
    return { batchId, added: transactions.length, linked };
  });
}

/**
 * Changes the balance an account started with, so that adding or removing older rows leaves today's balance alone.
 * `change` is in the account's own currency.
 */
export async function shiftOpening(
  tx: Transaction,
  actor: Actor,
  spaceId: string,
  accountId: string,
  change: Minor,
  notAfter?: Day,
  addedBy: AddedBy = 'import'
): Promise<void> {
  if (change === 0) return;
  const [opening] = await tx
    .select({ id: ledgerTransaction.id, date: ledgerTransaction.date, amount: ownAmount.mapWith(Number) })
    .from(ledgerTransaction)
    .innerJoin(posting, and(eq(posting.transactionId, ledgerTransaction.id), eq(posting.position, 0)))
    .where(
      and(eq(ledgerTransaction.type, 'opening'), eq(posting.accountId, accountId), isNull(ledgerTransaction.voidedAt))
    )
    .for('update');
  const amount = (opening?.amount ?? 0) + change;
  const date = opening && (!notAfter || opening.date < notAfter) ? opening.date : notAfter;

  // A balance of zero has no transaction.
  if (opening && amount === 0) {
    await tx.update(ledgerTransaction).set({ voidedAt: new Date() }).where(eq(ledgerTransaction.id, opening.id));
    return;
  }
  const [account] = await tx.select().from(ledgerAccount).where(eq(ledgerAccount.id, accountId));
  const { currency, balanceDate } = account!;
  const started = date ?? balanceDate;
  const foreignAmount = currency === RUPEE ? null : amount;
  const worth =
    currency === RUPEE || amount === 0 ? amount : worthOf(amount, currency, await rateOn(tx, accountId, started));
  if (opening) {
    await tx.update(ledgerTransaction).set({ date }).where(eq(ledgerTransaction.id, opening.id));
    await tx
      .update(posting)
      .set({
        amount: sql`case when ${posting.position} = 0 then ${worth}::bigint else ${-worth}::bigint end`,
        foreignAmount: sql`case when ${posting.position} = 0 then ${foreignAmount}::bigint end`,
      })
      .where(eq(posting.transactionId, opening.id));
    return;
  }
  const [equity] = await tx
    .select({ id: ledgerAccount.id })
    .from(ledgerAccount)
    .where(
      and(eq(ledgerAccount.spaceId, spaceId), eq(ledgerAccount.kind, 'equity'), eq(ledgerAccount.name, OPENING_ACCOUNT))
    );
  const id = newId();
  await tx.insert(ledgerTransaction).values({
    id,
    spaceId,
    date: started,
    description: OPENING_ACCOUNT,
    type: 'opening',
    addedBy,
    createdBy: actor.userId,
  });
  await tx.insert(posting).values([
    { transactionId: id, position: 0, spaceId, accountId, amount: worth, foreignAmount },
    { transactionId: id, position: 1, spaceId, accountId: equity!.id, amount: -worth },
  ]);
}

export async function listImports(db: Queryable, actor: Actor): Promise<ImportBatch[]> {
  const rows = await db
    .select({
      id: importBatch.id,
      account: ledgerAccount.name,
      fileName: importBatch.fileName,
      createdAt: importBatch.createdAt,
      by: authUser.name,
      added: db.$count(importRow, and(eq(importRow.batchId, importBatch.id), eq(importRow.created, true))),
      role: spaceMember.role,
      fileId: statementFile.id,
    })
    .from(importBatch)
    .leftJoin(ledgerAccount, eq(ledgerAccount.id, importBatch.accountId))
    .innerJoin(authUser, eq(authUser.id, importBatch.createdBy))
    .innerJoin(spaceMember, and(eq(spaceMember.spaceId, importBatch.spaceId), eq(spaceMember.userId, actor.userId)))
    // Only whoever sent the file is told that it is here.
    .leftJoin(statementFile, and(eq(statementFile.id, importBatch.fileId), eq(statementFile.ownerId, actor.userId)))
    .orderBy(desc(importBatch.createdAt), desc(importBatch.id))
    .limit(10);
  return rows.map(({ role, createdAt, ...row }) => ({
    ...row,
    createdAt: createdAt.toISOString(),
    canUndo: role !== 'viewer',
  }));
}

/** Removes everything an import added. The same file can be imported again afterwards. */
export async function undoImport(db: Database, actor: Actor, batchId: string): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    const [batch] = await tx.select().from(importBatch).where(eq(importBatch.id, batchId)).for('update');
    const missing = () => new CoreError('missing', 'Import not found.');
    if (!batch) throw missing();
    await requireRole(tx, actor, batch.spaceId, 'viewer').catch(() => {
      throw missing();
    });
    await requireRole(tx, actor, batch.spaceId, 'editor');
    const created = tx
      .select({ id: importRow.transactionId })
      .from(importRow)
      .where(and(eq(importRow.batchId, batchId), eq(importRow.created, true)));
    if ((await tx.$count(billEvent, inArray(billEvent.transactionId, created))) > 0) {
      throw new CoreError(
        'conflict',
        'Some of these transactions paid a bill. Undo those payments under Bills and SIPs first.'
      );
    }
    const live = tx.select({ id: splitEntry.id }).from(splitEntry).where(isNull(splitEntry.voidedAt));
    const split = await tx.$count(
      splitLink,
      and(inArray(splitLink.transactionId, created), inArray(splitLink.entryId, live))
    );
    const moved = await tx.$count(
      ledgerTransaction,
      and(
        inArray(ledgerTransaction.id, created),
        isNotNull(ledgerTransaction.moveId),
        isNull(ledgerTransaction.voidedAt)
      )
    );
    if (split + moved > 0) {
      throw new CoreError('conflict', 'Some of these transactions were split or shared. Undo that first.');
    }
    await tx
      .update(ledgerTransaction)
      .set({ voidedAt: new Date() })
      .where(and(inArray(ledgerTransaction.id, created), isNull(ledgerTransaction.voidedAt)));
    for (const [accountId, amount] of Object.entries(batch.openingShifts)) {
      await shiftOpening(tx, actor, batch.spaceId, accountId, -amount);
    }
    // Moved money may also be linked to a line of the other account's statement. That line can be imported again too.
    const gone = batch.madeAccounts.length > 0 ? (await created).map(row => row.id) : [];
    await tx.delete(importRow).where(inArray(importRow.transactionId, created));
    await tx.delete(importBatch).where(eq(importBatch.id, batchId));
    await releaseFile(tx, actor, batch);
    await removeUnused(tx, batch.madeAccounts, gone);
    await audit(tx, actor, { action: 'import.undo', spaceId: batch.spaceId, subjectId: batchId });
  });
}

/**
 * Removes accounts and categories that were made for an import, unless something else uses them by now. Its deleted
 * transactions go for good then, because they would have no account left.
 */
async function removeUnused(tx: Transaction, made: string[], transactionIds: string[]): Promise<void> {
  if (made.length === 0) return;
  for (let i = 0; i < transactionIds.length; i += CHUNK) {
    await tx.delete(ledgerTransaction).where(inArray(ledgerTransaction.id, transactionIds.slice(i, i + CHUNK)));
  }
  const uses = [
    tx
      .select({ id: posting.accountId })
      .from(posting)
      .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, posting.transactionId))
      .where(and(inArray(posting.accountId, made), ne(ledgerTransaction.type, 'opening'))),
    tx.select({ id: importRow.accountId }).from(importRow).where(inArray(importRow.accountId, made)),
    tx.select({ id: bill.accountId }).from(bill).where(inArray(bill.accountId, made)),
    tx.select({ id: bill.targetId }).from(bill).where(inArray(bill.targetId, made)),
    tx.select({ id: holding.accountId }).from(holding).where(inArray(holding.accountId, made)),
    tx.select({ id: holdingImport.accountId }).from(holdingImport).where(inArray(holdingImport.accountId, made)),
    tx.select({ id: asset.accountId }).from(asset).where(inArray(asset.accountId, made)),
    tx.select({ id: goalAccount.accountId }).from(goalAccount).where(inArray(goalAccount.accountId, made)),
    tx.select({ id: splitAccount.accountId }).from(splitAccount).where(inArray(splitAccount.accountId, made)),
    tx.select({ id: vaultItem.accountId }).from(vaultItem).where(inArray(vaultItem.accountId, made)),
    tx.select({ id: rewardPlan.accountId }).from(rewardPlan).where(inArray(rewardPlan.accountId, made)),
    tx
      .select({ id: rewardRuleCategory.categoryId })
      .from(rewardRuleCategory)
      .where(inArray(rewardRuleCategory.categoryId, made)),
    tx.select({ id: budget.categoryId }).from(budget).where(inArray(budget.categoryId, made)),
    tx.select({ id: rule.categoryId }).from(rule).where(inArray(rule.categoryId, made)),
  ];
  const used = new Set<string | null>();
  for (const query of uses) for (const { id } of await query) used.add(id);
  const unused = made.filter(id => !used.has(id));
  if (unused.length === 0) return;
  const openings = tx
    .select({ id: posting.transactionId })
    .from(posting)
    .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, posting.transactionId))
    .where(and(inArray(posting.accountId, unused), eq(ledgerTransaction.type, 'opening')));
  await tx.delete(ledgerTransaction).where(inArray(ledgerTransaction.id, openings));
  await tx.delete(ledgerAccount).where(inArray(ledgerAccount.id, unused));
}
