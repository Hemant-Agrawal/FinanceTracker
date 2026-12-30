import type {
  Account,
  AccountKind,
  AddedBy,
  Day,
  EntryPart,
  EntryType,
  LoanPaymentKind,
  Minor,
  Page,
  Paise,
  Rate,
  SortKey,
  SpaceFilter,
  Transaction as TransactionRow,
  TransactionMark,
  TransactionQuery,
} from '@richebutler/contract';
import {
  and,
  asc,
  desc,
  eq,
  gte,
  ilike,
  gt,
  inArray,
  isNotNull,
  isNull,
  lte,
  ne,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
import { alias, type AnyPgColumn } from 'drizzle-orm/pg-core';
import { countFiles } from '@/core/file-count';
import { audit, type Actor } from '@/core/actor';
import { convert, currencyName, foreignAmount, RUPEE, rateOn, ratesFor, worthOf } from '@/core/currency';
import { refuseFarAhead } from '@/core/day';
import { CoreError } from '@/core/errors';
import { investmentValues } from '@/core/holdings';
import { refuseSplit } from '@/core/split-guard';
import { followLoanPayment, loanPaymentsOf } from '@/core/loan-payments';
import { canEdit, OPENING_ACCOUNT, requireRole, visibleSpaces } from '@/core/spaces';
import { tagsOf, withTag, writeTags } from '@/core/tags';
import type { Queryable, Transaction } from '@/db/client';
import {
  attachment,
  authUser,
  billEvent,
  ledgerAccount,
  ledgerTransaction,
  loanPayment,
  MONEY_KINDS,
  posting,
  space,
  spaceMember,
  splitAccount,
  splitEntry,
  splitLink,
  splitPerson,
  splitShare,
} from '@/db/schema';

export const isMoney = (kind: string): kind is AccountKind => (MONEY_KINDS as readonly string[]).includes(kind);

export interface NewAccount {
  spaceId: string;
  name: string;
  kind: AccountKind;
  holder: string | null;
  /** Rupees when left out. */
  currency?: string;
  /** Rupees for one unit. Needed for every other currency. */
  rate?: Rate;
  /** In the currency of the account. Negative for money owed, such as a card balance. */
  openingBalance: Minor;
  date: Day;
}

export interface NewEntry {
  /** Made by the app that sends it, so that sending it twice adds it once. */
  id?: string;
  type: EntryType;
  accountId: string;
  /** Category for spending and income. */
  category?: string;
  /** Instead of one category. They add up to the amount. */
  parts?: EntryPart[];
  /** Receiving account for transfers. */
  toAccountId?: string;
  /** In the currency of `accountId`. */
  amount: Minor;
  /** What arrived, in the currency of `toAccountId`. Needed when the two accounts have different currencies. */
  toAmount?: Minor;
  /** What a foreign amount was worth in rupees. Worked out from the rate when left out. */
  worth?: Paise;
  date: Day;
  description: string;
  /** Left out to keep the ones it has. */
  tags?: string[];
  /** For money moved into a loan. */
  loanPayment?: LoanPaymentKind;
}

/** Amounts in the accounts' own currencies. Empty for rupees. Both have the sign of their side. */
export interface ForeignSides {
  from: Minor | null;
  to: Minor | null;
}

/** An account's money in its own currency. */
export const ownAmount = sql<number>`coalesce(${posting.foreignAmount}, ${posting.amount})`;

type Details = Pick<
  typeof ledgerTransaction.$inferInsert,
  'spaceId' | 'date' | 'description' | 'type' | 'moveId' | 'refundOf' | 'needsReview' | 'id'
> & { addedBy?: AddedBy };

/** A category and its part of the amount, above zero. */
interface Target {
  accountId: string;
  amount: Paise;
}

/** The sides of a transaction. `amount` is what the account it is listed under gains or loses. */
export function sidesOf(
  spaceId: string,
  transactionId: string,
  accountId: string,
  targets: Target[],
  amount: Paise,
  foreign: ForeignSides
): (typeof posting.$inferInsert)[] {
  const shared = { transactionId, spaceId };
  return [
    { ...shared, position: 0, accountId, amount, foreignAmount: foreign.from },
    ...targets.map((target, index) => ({
      ...shared,
      position: index + 1,
      accountId: target.accountId,
      amount: amount < 0 ? target.amount : -target.amount,
      foreignAmount: foreign.to,
    })),
  ];
}

/** Writes one balanced transaction. The database checks the balance again at commit. */
export async function post(
  tx: Transaction,
  actor: Actor,
  details: Details,
  fromAccountId: string,
  to: string | Target[],
  amount: Paise,
  foreign: ForeignSides = { from: null, to: null }
): Promise<string> {
  const addedBy: AddedBy = actor.via === 'ai' ? 'ai' : 'user';
  const [created] = await tx
    .insert(ledgerTransaction)
    .values({ addedBy, ...details, createdBy: actor.userId })
    .returning({ id: ledgerTransaction.id });
  const targets = typeof to === 'string' ? [{ accountId: to, amount: Math.abs(amount) }] : to;
  await tx.insert(posting).values(sidesOf(details.spaceId, created!.id, fromAccountId, targets, amount, foreign));
  return created!.id;
}

export async function createAccount(db: Queryable, actor: Actor, input: NewAccount): Promise<string> {
  return db.transaction(async tx => {
    const { spaceId, name, kind, holder, openingBalance, date, currency = RUPEE } = input;
    refuseFarAhead(date);
    const { kind: spaceKind } = await requireRole(tx, actor, spaceId, 'editor');
    if (spaceKind === 'group') throw new CoreError('invalid', 'A group holds shared expenses only, never accounts.');
    const rate = currency === RUPEE ? null : (input.rate ?? null);
    if (currency !== RUPEE) {
      // What investments and loans are worth is worked out in rupees.
      if (kind === 'investment' || kind === 'loan') {
        throw new CoreError('invalid', 'Investments and loans are kept in rupees.');
      }
      if (!rate) throw new CoreError('invalid', `Enter how many rupees one ${currencyName(currency)} is.`);
    }
    const [created] = await tx
      .insert(ledgerAccount)
      .values({ spaceId, name, kind, holder, balanceDate: date, currency, rate, rateDate: rate === null ? null : date })
      .onConflictDoNothing()
      .returning({ id: ledgerAccount.id });
    if (!created) throw new CoreError('conflict', `This space already has an account called ${name}.`);
    if (openingBalance !== 0) {
      const [opening] = await tx
        .select({ id: ledgerAccount.id })
        .from(ledgerAccount)
        .where(
          and(
            eq(ledgerAccount.spaceId, spaceId),
            eq(ledgerAccount.kind, 'equity'),
            eq(ledgerAccount.name, OPENING_ACCOUNT)
          )
        );
      await post(
        tx,
        actor,
        { spaceId, date, description: OPENING_ACCOUNT, type: 'opening' },
        created.id,
        opening!.id,
        rate === null ? openingBalance : worthOf(openingBalance, currency, rate),
        { from: rate === null ? null : openingBalance, to: null }
      );
    }
    await audit(tx, actor, { action: 'account.create', spaceId, subjectId: created.id });
    return created.id;
  });
}

/** The accounts people really have. What is open with a splitting group is not one of them, see listBooks. */
export async function listAccounts(db: Queryable, actor: Actor, filter: SpaceFilter): Promise<Account[]> {
  return (await listBooks(db, actor, filter)).filter(account => account.holds !== 'split');
}

/** Accounts, and what splitting groups owe. For everything that adds up what someone has. */
export async function listBooks(db: Queryable, actor: Actor, filter: SpaceFilter): Promise<Account[]> {
  const spaceIds = await visibleSpaces(db, actor, filter);
  // A group is only deleted once everyone is settled. What is left in the books then is money nobody recorded, not a debt.
  const liveGroups = db.select({ id: splitAccount.accountId }).from(splitAccount);
  const own = and(
    inArray(ledgerAccount.spaceId, spaceIds),
    inArray(ledgerAccount.kind, [...MONEY_KINDS]),
    or(eq(ledgerAccount.forSplitting, false), inArray(ledgerAccount.id, liveGroups))
  );
  // Different names, because the outer query would not know which `total` is meant.
  const total = (name: string) => sql<string>`sum(${ownAmount})`.as(name);
  // Everything that was ever booked comes from one index. Deleted entries are few, and are taken off again. Both are
  // read by the same statement, so the balance is always of one moment.
  const booked = db
    .select({ accountId: posting.accountId, total: total('booked_total') })
    .from(posting)
    .where(inArray(posting.accountId, db.select({ id: ledgerAccount.id }).from(ledgerAccount).where(own)))
    .groupBy(posting.accountId)
    .as('booked');
  const deleted = db
    .select({ accountId: posting.accountId, total: total('deleted_total') })
    .from(ledgerTransaction)
    .innerJoin(posting, eq(posting.transactionId, ledgerTransaction.id))
    .where(and(inArray(ledgerTransaction.spaceId, spaceIds), isNotNull(ledgerTransaction.voidedAt)))
    .groupBy(posting.accountId)
    .as('deleted');
  const rows = await db
    .select({
      id: ledgerAccount.id,
      spaceId: ledgerAccount.spaceId,
      spaceName: space.name,
      name: ledgerAccount.name,
      kind: ledgerAccount.kind,
      holder: ledgerAccount.holder,
      role: spaceMember.role,
      currency: ledgerAccount.currency,
      lockedUntil: ledgerAccount.lockedUntil,
      endings: ledgerAccount.endings,
      forSplitting: ledgerAccount.forSplitting,
      balance: sql<string>`coalesce(${booked.total}, 0) - coalesce(${deleted.total}, 0)`,
    })
    .from(ledgerAccount)
    .innerJoin(space, eq(space.id, ledgerAccount.spaceId))
    .innerJoin(spaceMember, and(eq(spaceMember.spaceId, space.id), eq(spaceMember.userId, actor.userId)))
    .leftJoin(booked, eq(booked.accountId, ledgerAccount.id))
    .leftJoin(deleted, eq(deleted.accountId, ledgerAccount.id))
    .where(own)
    .orderBy(
      sql`${space.kind} = 'private' desc`,
      asc(space.name),
      // Everyday accounts first. The first one is preselected when adding a transaction.
      sql`${ledgerAccount.kind} in ('investment', 'loan')`,
      // Everyone has cash from the start, but most payments come from a bank account or card.
      sql`${ledgerAccount.kind} = 'cash'`,
      sql`${ledgerAccount.currency} <> ${RUPEE}`,
      asc(ledgerAccount.name)
    );
  // With holdings, an account is worth what they are worth, not what was once paid for them.
  const values = await investmentValues(
    db,
    rows.filter(row => row.kind === 'investment' || row.kind === 'loan').map(row => row.id)
  );
  const rates = await ratesFor(
    db,
    rows.filter(row => row.currency !== RUPEE).map(row => row.id)
  );
  return rows.map(({ role, kind, balance, currency, forSplitting, ...row }) => {
    const rate = rates.get(row.id);
    const own = Number(balance);
    return {
      ...row,
      kind: kind as AccountKind,
      balance: values.get(row.id)?.value ?? (rate ? convert(own, currency, rate.rate) : own),
      foreign: rate
        ? { ...foreignAmount(currency, own), rate: rate.rate, rateDate: rate.date, byHand: rate.byHand }
        : null,
      holds: values.get(row.id)?.holds ?? (forSplitting ? 'split' : null),
      canEdit: canEdit(role),
    };
  });
}

export async function listCategories(db: Queryable, actor: Actor, spaceId: string) {
  await requireRole(db, actor, spaceId, 'viewer');
  const rows = await db
    .select({ name: ledgerAccount.name, kind: ledgerAccount.kind })
    .from(ledgerAccount)
    .where(
      and(
        eq(ledgerAccount.spaceId, spaceId),
        inArray(ledgerAccount.kind, ['income', 'expense']),
        isNull(ledgerAccount.hiddenAt)
      )
    )
    .orderBy(asc(sql`lower(${ledgerAccount.name})`));
  const named = (kind: string) => rows.filter(row => row.kind === kind).map(row => row.name);
  return { expense: named('expense'), income: named('income') };
}

/** Where income goes that nobody sorted. Can have another name in this space. */
export async function otherIncome(tx: Transaction, spaceId: string): Promise<string> {
  const rows = await tx
    .select({ id: ledgerAccount.id, standardName: ledgerAccount.standardName })
    .from(ledgerAccount)
    .where(and(eq(ledgerAccount.spaceId, spaceId), eq(ledgerAccount.kind, 'income')));
  return (rows.find(row => row.standardName === 'Other income') ?? rows[0])!.id;
}

const FALLBACK = 'Other spending';

/**
 * A spending category by name. Spaces can have different ones, so this also finds a starting category that was renamed
 * here. Anything unknown or hidden becomes other spending.
 */
export async function spendingCategory(tx: Transaction, spaceId: string, name: string): Promise<string> {
  const rows = await tx
    .select({ id: ledgerAccount.id, name: ledgerAccount.name, standardName: ledgerAccount.standardName })
    .from(ledgerAccount)
    .where(
      and(
        eq(ledgerAccount.spaceId, spaceId),
        eq(ledgerAccount.kind, 'expense'),
        isNull(ledgerAccount.hiddenAt),
        or(eq(ledgerAccount.name, name), inArray(ledgerAccount.standardName, [name, FALLBACK]))
      )
    );
  const found =
    rows.find(row => row.name === name) ??
    rows.find(row => row.standardName === name) ??
    rows.find(row => row.standardName === FALLBACK);
  return found!.id;
}

/**
 * Turns a transaction into another kind by changing only where its money went. The account, date, amount and what the
 * bank wrote stay the same, so an imported one still matches its statement.
 */
export async function redirect(
  tx: Transaction,
  id: string,
  change: { type: EntryType; targetId: string; moveId?: string | null }
): Promise<void> {
  const { type, targetId, moveId } = change;
  await tx.update(ledgerTransaction).set({ type, moveId }).where(eq(ledgerTransaction.id, id));
  await tx
    .update(posting)
    .set({ accountId: targetId })
    .where(and(eq(posting.transactionId, id), eq(posting.position, 1)));
}

/** Finds a money account the person may write to. Hidden accounts look the same as missing ones. */
export async function writableAccount(tx: Transaction, actor: Actor, accountId: string) {
  const [found] = await tx
    .select({
      id: ledgerAccount.id,
      spaceId: ledgerAccount.spaceId,
      kind: ledgerAccount.kind,
      currency: ledgerAccount.currency,
    })
    .from(ledgerAccount)
    .innerJoin(spaceMember, and(eq(spaceMember.spaceId, ledgerAccount.spaceId), eq(spaceMember.userId, actor.userId)))
    .where(eq(ledgerAccount.id, accountId));
  if (!found || !isMoney(found.kind)) throw new CoreError('missing', 'Account not found.');
  await requireRole(tx, actor, found.spaceId, 'editor');
  return found;
}

export async function addEntry(db: Queryable, actor: Actor, input: NewEntry): Promise<string> {
  return db.transaction(tx => writeEntry(tx, actor, input));
}

type Side = Awaited<ReturnType<typeof writableAccount>>;

/**
 * What an entry is worth in rupees, and what leaves and reaches each account in its own currency. All above zero.
 * `to` is empty for spending and income, because categories are always in rupees.
 */
export async function amountsOf(tx: Queryable, input: NewEntry, from: Side, to: Side | null) {
  const { amount, toAmount, date } = input;
  const isAmount = (value: number | undefined): value is number => Number.isSafeInteger(value) && value! > 0;
  if (!isAmount(amount)) throw new CoreError('invalid', 'Enter an amount above zero.');
  const sent = from.currency === RUPEE ? null : amount;
  let received = to && to.currency !== RUPEE ? amount : null;
  let worth = sent === null ? amount : input.worth;
  if (to && to.currency !== from.currency) {
    if (!isAmount(toAmount)) throw new CoreError('invalid', 'Enter how much arrived in the other account.');
    if (to.currency === RUPEE) worth = toAmount;
    else received = toAmount;
  }
  if (worth === undefined) {
    worth = worthOf(amount, from.currency, await rateOn(tx, from.id, date));
  }
  if (!isAmount(worth)) throw new CoreError('invalid', 'Enter what it was worth in rupees.');
  return { worth, sent, received };
}

function requireParts(parts: EntryPart[], amount: Minor, currency: string): void {
  if (currency !== RUPEE) {
    throw new CoreError('invalid', 'Only payments in rupees can be divided over several categories.');
  }
  if (parts.length < 2) throw new CoreError('invalid', 'Choose at least two categories.');
  if (new Set(parts.map(part => part.category)).size < parts.length) {
    throw new CoreError('invalid', 'Choose each category only once.');
  }
  if (parts.some(part => !Number.isSafeInteger(part.amount) || part.amount <= 0)) {
    throw new CoreError('invalid', 'Enter an amount above zero for each category.');
  }
  if (parts.reduce((sum, part) => sum + part.amount, 0) !== amount) {
    throw new CoreError('invalid', 'The amounts of the categories do not add up to the whole amount.');
  }
}

/** Checks an entry and finds the accounts it is posted to. */
export async function resolveEntry(tx: Transaction, actor: Actor, input: NewEntry) {
  refuseFarAhead(input.date);
  const from = await writableAccount(tx, actor, input.accountId);
  const { spaceId } = from;

  if (input.type === 'transfer') {
    if (!input.toAccountId) throw new CoreError('invalid', 'Choose the account the money went to.');
    const to = await writableAccount(tx, actor, input.toAccountId);
    if (to.id === from.id) throw new CoreError('invalid', 'Choose two different accounts.');
    if (to.spaceId !== spaceId) throw new CoreError('invalid', 'Both accounts must be in the same space here.');
    const { worth, sent, received } = await amountsOf(tx, input, from, to);
    const foreign: ForeignSides = { from: sent && -sent, to: received };
    return { spaceId, accountId: from.id, targets: [{ accountId: to.id, amount: worth }], amount: -worth, foreign };
  }
  const { worth, sent } = await amountsOf(tx, input, from, null);
  const parts = input.parts ?? [{ category: input.category ?? '', amount: worth }];
  if (input.parts) requireParts(input.parts, input.amount, from.currency);
  const categories = await tx
    .select({ id: ledgerAccount.id, name: ledgerAccount.name })
    .from(ledgerAccount)
    .where(
      and(
        eq(ledgerAccount.spaceId, spaceId),
        eq(ledgerAccount.kind, input.type),
        inArray(
          ledgerAccount.name,
          parts.map(part => part.category)
        )
      )
    );
  // The largest first, because lists show that one.
  const targets = [...parts]
    .sort((a, b) => b.amount - a.amount)
    .map(part => {
      const found = categories.find(item => item.name === part.category);
      if (!found) throw new CoreError('invalid', 'Choose a category from the list.');
      return { accountId: found.id, amount: part.amount };
    });
  // Money out is negative on the account the entry is listed under.
  const sign = input.type === 'income' ? 1 : -1;
  const foreign: ForeignSides = { from: sent && sign * sent, to: null };
  return { spaceId, accountId: from.id, targets, amount: sign * worth, foreign };
}

/** Like addEntry, for callers that already have a database transaction open. */
export async function writeEntry(
  tx: Transaction,
  actor: Actor,
  input: NewEntry,
  more: { addedBy?: AddedBy; needsReview?: boolean } = {}
): Promise<string> {
  const { spaceId, accountId, targets, amount, foreign } = await resolveEntry(tx, actor, input);
  const { date, description, type } = input;
  if (input.id && (await wasSentBefore(tx, actor, input.id))) return input.id;
  const details = { id: input.id, spaceId, date, description, type, ...more };
  const id = await post(tx, actor, details, accountId, targets, amount, foreign);
  if (input.tags?.length) await writeTags(tx, spaceId, id, input.tags);
  await followLoanPayment(tx, id, input);
  await audit(tx, actor, { action: 'transaction.add', spaceId, subjectId: id });
  return id;
}

/** A phone that lost its connection cannot know whether its last try arrived, so it sends the same one again. */
export async function wasSentBefore(tx: Transaction, actor: Actor, id: string): Promise<boolean> {
  // Two tries at the same moment wait for each other here.
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${id}, 0))`);
  const [found] = await tx
    .select({ by: ledgerTransaction.createdBy })
    .from(ledgerTransaction)
    .where(eq(ledgerTransaction.id, id));
  if (found && found.by !== actor.userId) throw new CoreError('conflict', 'This could not be saved. Add it again.');
  return found !== undefined;
}

/** Deletes a transaction, or brings it back. The rows are kept either way. */
export async function setDeleted(db: Queryable, actor: Actor, id: string, deleted: boolean): Promise<void> {
  await db.transaction(async tx => {
    const [found] = await tx
      .select({ spaceId: ledgerTransaction.spaceId, moveId: ledgerTransaction.moveId })
      .from(ledgerTransaction)
      .innerJoin(
        spaceMember,
        and(eq(spaceMember.spaceId, ledgerTransaction.spaceId), eq(spaceMember.userId, actor.userId))
      )
      .where(eq(ledgerTransaction.id, id));
    if (!found) throw new CoreError('missing', 'Transaction not found.');
    await requireRole(tx, actor, found.spaceId, 'editor');
    // Otherwise the bill would still say paid, with no payment behind it.
    const paidBill = await tx.query.billEvent.findFirst({ where: eq(billEvent.transactionId, id) });
    if (deleted && paidBill) {
      throw new CoreError('conflict', 'This paid a bill. Undo the payment under Bills and SIPs instead.');
    }
    await refuseSplit(tx, id);
    if (deleted) await refuseRefunded(tx, id);
    const halves: { id: string; spaceId: string }[] = [{ id, spaceId: found.spaceId }];
    if (found.moveId) {
      const other = await findOtherHalf(tx, found.moveId, id);
      // Deleting one half alone would make money appear or disappear.
      await requireRole(tx, { ...actor, spaces: undefined }, other.spaceId, 'editor').catch(() => {
        throw new CoreError('conflict', 'This is linked to a space you cannot change. Ask the person who moved it.');
      });
      if (actor.via !== 'app')
        throw new CoreError('forbidden', 'Money moved between spaces can only be changed in the app.');
      halves.push(other);
    }
    for (const half of halves) {
      await tx
        .update(ledgerTransaction)
        .set({ voidedAt: deleted ? new Date() : null })
        .where(eq(ledgerTransaction.id, half.id));
      await audit(tx, actor, {
        action: deleted ? 'transaction.delete' : 'transaction.restore',
        spaceId: half.spaceId,
        subjectId: half.id,
      });
    }
  });
}

/** What came back for an expense would otherwise belong to nothing. */
export async function refuseRefunded(tx: Transaction, id: string): Promise<void> {
  const live = and(eq(ledgerTransaction.refundOf, id), isNull(ledgerTransaction.voidedAt));
  if ((await tx.$count(ledgerTransaction, live)) > 0) {
    throw new CoreError('conflict', 'Money came back for this. Delete the refund first.');
  }
}

/** The same move as the other space has it. */
export async function findOtherHalf(tx: Transaction, moveId: string, id: string) {
  const [found] = await tx
    .select({ id: ledgerTransaction.id, spaceId: ledgerTransaction.spaceId, type: ledgerTransaction.type })
    .from(ledgerTransaction)
    .where(and(eq(ledgerTransaction.moveId, moveId), ne(ledgerTransaction.id, id)));
  return found!;
}

const main = alias(posting, 'main');
const other = alias(posting, 'other');
const mainAccount = alias(ledgerAccount, 'main_account');
const otherAccount = alias(ledgerAccount, 'other_account');

/** Rows read at once when all of them are needed. */
const CHUNK = 5000;

const SORT: Record<SortKey, SQL | typeof ledgerTransaction.date> = {
  date: ledgerTransaction.date,
  description: sql`lower(${ledgerTransaction.description})`,
  category: sql`lower(${otherAccount.name})`,
  account: sql`lower(${mainAccount.name})`,
  // By size, so "largest first" puts rent above milk even though both are negative.
  amount: sql`abs(${main.amount})`,
};

export async function listTransactions(
  db: Queryable,
  actor: Actor,
  query: TransactionQuery
): Promise<Page<TransactionRow>> {
  const spaceIds = await visibleSpaces(db, actor, query.space);
  const matches = and(
    inArray(ledgerTransaction.spaceId, spaceIds),
    isNull(ledgerTransaction.voidedAt),
    query.type === 'all' ? undefined : eq(ledgerTransaction.type, query.type),
    query.from ? gte(ledgerTransaction.date, query.from) : undefined,
    query.to ? lte(ledgerTransaction.date, query.to) : undefined,
    query.review ? eq(ledgerTransaction.needsReview, true) : undefined,
    query.category?.length ? await inCategory(db, spaceIds, query.category) : undefined,
    query.account?.length ? bookedIn(db, query.account) : undefined,
    ofSize(db, query.min, query.max),
    query.only?.length ? or(...query.only.map(mark => MARKS[mark](db, actor))) : undefined,
    query.tag?.length ? withTag(db, query.tag) : undefined,
    query.search.trim() ? await containsText(db, spaceIds, query.search.trim(), query.searchCategories) : undefined
  );
  const total = await db.$count(ledgerTransaction, matches);
  const pageCount = Math.max(1, Math.ceil(total / query.pageSize));
  const page = Math.min(query.page, pageCount);
  const direction = query.direction === 'asc' ? asc : desc;
  const offset = (page - 1) * query.pageSize;

  if (query.sort === 'date') {
    // The usual order. The page is picked from an index first, and only its few rows are looked up.
    const order = [ledgerTransaction.date, ledgerTransaction.createdAt, ledgerTransaction.id].map(direction);
    const picked = await db
      .select({ id: ledgerTransaction.id })
      .from(ledgerTransaction)
      .where(matches)
      .orderBy(...order)
      .limit(query.pageSize)
      .offset(offset);
    const ids = picked.map(row => row.id);
    const rows =
      ids.length === 0 ? [] : await readRows(db, actor, inArray(ledgerTransaction.id, ids), order, ids.length);
    return { rows, total, page, pageCount };
  }
  // Newest first, then id, breaks ties so rows never repeat or go missing between pages.
  const order = [
    direction(SORT[query.sort]),
    desc(ledgerTransaction.date),
    desc(ledgerTransaction.createdAt),
    desc(ledgerTransaction.id),
  ];
  return { rows: await readRows(db, actor, matches, order, query.pageSize, offset), total, page, pageCount };
}

/** One of them, as the list shows it. */
export async function getTransaction(db: Queryable, actor: Actor, id: string): Promise<TransactionRow> {
  const matches = and(
    eq(ledgerTransaction.id, id),
    isNull(ledgerTransaction.voidedAt),
    inArray(ledgerTransaction.spaceId, await visibleSpaces(db, actor, 'all'))
  );
  const [found] = await readRows(db, actor, matches, [asc(ledgerTransaction.id)], 1);
  if (!found) throw new CoreError('missing', 'Transaction not found.');
  return found;
}

/** On either side, so money moved into an account is there too. An EMI that is spending still belongs to its loan. */
function bookedIn(db: Queryable, accountIds: string[]): SQL {
  const booked = db.select({ id: posting.transactionId }).from(posting).where(inArray(posting.accountId, accountIds));
  const forLoan = db
    .select({ id: loanPayment.transactionId })
    .from(loanPayment)
    .where(inArray(loanPayment.accountId, accountIds));
  return or(inArray(ledgerTransaction.id, booked), inArray(ledgerTransaction.id, forLoan))!;
}

function ofSize(db: Queryable, min?: Paise, max?: Paise): SQL | undefined {
  if (min === undefined && max === undefined) return undefined;
  const size = sql`abs(${posting.amount})`;
  const fits = db
    .select({ id: posting.transactionId })
    .from(posting)
    .where(
      and(
        eq(posting.position, 0),
        min === undefined ? undefined : gte(size, min),
        max === undefined ? undefined : lte(size, max)
      )
    );
  return inArray(ledgerTransaction.id, fits);
}

const MARKS: Record<TransactionMark, (db: Queryable, actor: Actor) => SQL | undefined> = {
  split: (db, actor) =>
    inArray(
      ledgerTransaction.id,
      db
        .select({ id: splitLink.transactionId })
        .from(splitLink)
        .innerJoin(splitEntry, and(eq(splitEntry.id, splitLink.entryId), isNull(splitEntry.voidedAt)))
        .where(and(eq(splitLink.userId, actor.userId), isNotNull(splitLink.transactionId)))
    ),
  // Money moved between two spaces, where the family has it as an expense. Both halves fit.
  family: db => {
    const spent = alias(ledgerTransaction, 'spent');
    return inArray(
      ledgerTransaction.moveId,
      db
        .select({ id: spent.moveId })
        .from(spent)
        .where(and(eq(spent.type, 'expense'), isNotNull(spent.moveId)))
    );
  },
  refund: db => {
    const back = alias(ledgerTransaction, 'back');
    return or(
      isNotNull(ledgerTransaction.refundOf),
      inArray(
        ledgerTransaction.id,
        db
          .select({ id: back.refundOf })
          .from(back)
          .where(and(isNotNull(back.refundOf), isNull(back.voidedAt)))
      )
    );
  },
  files: db => inArray(ledgerTransaction.id, db.select({ id: attachment.transactionId }).from(attachment)),
  review: () => eq(ledgerTransaction.needsReview, true),
};

/** Holds a text, in capitals or not. Typed % and _ are searched for as themselves. */
export const ilikeText = (column: AnyPgColumn, text: string): SQL =>
  ilike(column, `%${text.replace(/[\\%_]/g, '\\$&')}%`);

/** Accounts and categories are few, so they are found first. Their transactions then come from an index. */
async function bookedOn(db: Queryable, spaceIds: string[], name: SQL): Promise<string[]> {
  const found = await db
    .select({ id: ledgerAccount.id })
    .from(ledgerAccount)
    .where(and(inArray(ledgerAccount.spaceId, spaceIds), name));
  return found.map(row => row.id);
}

async function inCategory(db: Queryable, spaceIds: string[], categories: string[]): Promise<SQL | undefined> {
  const ids = await bookedOn(db, spaceIds, inArray(ledgerAccount.name, categories));
  const booked = db
    .select({ id: posting.transactionId })
    .from(posting)
    .where(and(inArray(posting.accountId, ids), gt(posting.position, 0)));
  return and(inArray(ledgerTransaction.type, ['expense', 'income']), inArray(ledgerTransaction.id, booked));
}

/** In the description, or in the name of an account or category on either side. */
async function containsText(
  db: Queryable,
  spaceIds: string[],
  text: string,
  categories: string[] = []
): Promise<SQL | undefined> {
  const described = ilikeText(ledgerTransaction.description, text);
  const ids = await bookedOn(
    db,
    spaceIds,
    or(
      ilikeText(ledgerAccount.name, text),
      and(inArray(ledgerAccount.kind, ['expense', 'income']), inArray(ledgerAccount.name, categories))
    )!
  );
  // Left out when no name fits, because only a search in descriptions alone can use its index.
  if (ids.length === 0) return described;
  const booked = db.select({ id: posting.transactionId }).from(posting).where(inArray(posting.accountId, ids));
  return or(described, inArray(ledgerTransaction.id, booked));
}

/** Every transaction in parts, oldest first. Each part starts after the last row, so the end is as fast as the start. */
export async function* eachTransaction(db: Queryable, actor: Actor, spaceIds: string[], chunk = CHUNK) {
  let after: TransactionRow | undefined;
  do {
    const rows = await readRows(
      db,
      actor,
      and(
        inArray(ledgerTransaction.spaceId, spaceIds),
        isNull(ledgerTransaction.voidedAt),
        after && gte(ledgerTransaction.date, after.date),
        after && or(gt(ledgerTransaction.date, after.date), gt(ledgerTransaction.id, after.id))
      ),
      [asc(ledgerTransaction.date), asc(ledgerTransaction.id)],
      chunk
    );
    yield rows;
    after = rows.length === chunk ? rows.at(-1) : undefined;
  } while (after);
}

async function readRows(
  db: Queryable,
  actor: Actor,
  matches: SQL | undefined,
  order: SQL[],
  limit: number,
  offset = 0
): Promise<TransactionRow[]> {
  const rows = await db
    .select({
      id: ledgerTransaction.id,
      spaceId: ledgerTransaction.spaceId,
      date: ledgerTransaction.date,
      description: ledgerTransaction.description,
      type: ledgerTransaction.type,
      category: otherAccount.name,
      account: mainAccount.name,
      accountId: main.accountId,
      targetId: other.accountId,
      amount: main.amount,
      currency: mainAccount.currency,
      foreignAmount: main.foreignAmount,
      toCurrency: otherAccount.currency,
      toForeignAmount: other.foreignAmount,
      addedBy: ledgerTransaction.addedBy,
      addedByName: authUser.name,
      bankText: ledgerTransaction.bankText,
      moveId: ledgerTransaction.moveId,
      needsReview: ledgerTransaction.needsReview,
      role: spaceMember.role,
    })
    .from(ledgerTransaction)
    .innerJoin(main, and(eq(main.transactionId, ledgerTransaction.id), eq(main.position, 0)))
    .innerJoin(mainAccount, eq(mainAccount.id, main.accountId))
    .innerJoin(other, and(eq(other.transactionId, ledgerTransaction.id), eq(other.position, 1)))
    .innerJoin(otherAccount, eq(otherAccount.id, other.accountId))
    .innerJoin(authUser, eq(authUser.id, ledgerTransaction.createdBy))
    .innerJoin(
      spaceMember,
      and(eq(spaceMember.spaceId, ledgerTransaction.spaceId), eq(spaceMember.userId, actor.userId))
    )
    .where(matches)
    .orderBy(...order)
    .limit(limit)
    .offset(offset);

  const shared = await sharedIn(
    db,
    actor,
    rows.map(row => row.id)
  );
  const { parts, refundOf, refunded } = await partsAndRefunds(db, rows);
  const people = await peopleIn(db, actor, rows, shared);
  const ids = rows.map(row => row.id);
  const tags = await tagsOf(db, ids);
  const loans = await loanPaymentsOf(db, rows);
  const files = await countFiles(db, ids);
  return rows.map(({ role, moveId, currency, foreignAmount: ownForeign, toCurrency, toForeignAmount, ...row }) => ({
    ...row,
    foreign:
      ownForeign === null ? null : foreignAmount(currency, row.type === 'transfer' ? Math.abs(ownForeign) : ownForeign),
    received: toForeignAmount === null ? null : foreignAmount(toCurrency, Math.abs(toForeignAmount)),
    acrossSpaces: moveId !== null,
    split: shared.splits.get(row.id) ?? null,
    family: shared.families.get(row.id) ?? null,
    parts: parts.get(row.id) ?? null,
    people: people(row),
    loanPayment: loans.get(row.id) ?? null,
    refundOf: refundOf.get(row.id) ?? null,
    refunded: refunded.get(row.id) ?? 0,
    tags: tags.get(row.id) ?? [],
    files: files.get(row.id) ?? 0,
    amount: row.type === 'transfer' ? Math.abs(row.amount) : row.amount,
    canEdit: canEdit(role),
  }));
}

/** Rows with several categories, and what came back for which expense. Both are rare, so they are looked up apart. */
async function partsAndRefunds(db: Queryable, rows: { id: string; type: string }[]) {
  const parts = new Map<string, EntryPart[]>();
  const refundOf = new Map<string, NonNullable<TransactionRow['refundOf']>>();
  const refunded = new Map<string, Paise>();
  const ids = rows.filter(row => row.type === 'expense' || row.type === 'income').map(row => row.id);
  if (ids.length === 0) return { parts, refundOf, refunded };
  const divided = db
    .select({ id: posting.transactionId })
    .from(posting)
    .where(and(inArray(posting.transactionId, ids), eq(posting.position, 2)));
  const sides = await db
    .select({ id: posting.transactionId, category: ledgerAccount.name, amount: posting.amount })
    .from(posting)
    .innerJoin(ledgerAccount, eq(ledgerAccount.id, posting.accountId))
    .where(and(inArray(posting.transactionId, divided), gt(posting.position, 0)))
    .orderBy(asc(posting.position));
  for (const { id, category, amount } of sides) {
    parts.set(id, [...(parts.get(id) ?? []), { category, amount: Math.abs(amount) }]);
  }
  const back = alias(ledgerTransaction, 'back');
  const spent = alias(posting, 'spent');
  const links = await db
    .select({
      backId: back.id,
      id: ledgerTransaction.id,
      description: ledgerTransaction.description,
      date: ledgerTransaction.date,
      amount: spent.amount,
      cameBack: posting.amount,
    })
    .from(back)
    .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, back.refundOf))
    .innerJoin(spent, and(eq(spent.transactionId, ledgerTransaction.id), eq(spent.position, 0)))
    .innerJoin(posting, and(eq(posting.transactionId, back.id), eq(posting.position, 0)))
    .where(and(isNull(back.voidedAt), or(inArray(back.id, ids), inArray(back.refundOf, ids))));
  for (const { backId, cameBack, ...expense } of links) {
    refundOf.set(backId, expense);
    refunded.set(expense.id, (refunded.get(expense.id) ?? 0) + cameBack);
  }
  return { parts, refundOf, refunded };
}

/** Where these transactions are shared: split in a group, or paid for a family the person belongs to. */
async function sharedIn(db: Queryable, actor: Actor, ids: string[]) {
  const splits = new Map<string, { groupId: string; name: string }>();
  const entries = new Map<string, string>();
  const families = new Map<string, string>();
  const familyIds = new Map<string, string>();
  if (ids.length === 0) return { splits, entries, families, familyIds };
  const links = await db
    .select({ id: splitLink.transactionId, entryId: splitEntry.id, groupId: space.id, name: space.name })
    .from(splitLink)
    .innerJoin(splitEntry, and(eq(splitEntry.id, splitLink.entryId), isNull(splitEntry.voidedAt)))
    .innerJoin(space, eq(space.id, splitEntry.spaceId))
    .where(and(inArray(splitLink.transactionId, ids), eq(splitLink.userId, actor.userId)));
  for (const { id, entryId, ...group } of links) {
    splits.set(id!, group);
    entries.set(id!, entryId);
  }

  const half = alias(ledgerTransaction, 'half');
  const spent = await db
    .select({ id: ledgerTransaction.id, familyId: space.id, name: space.name })
    .from(ledgerTransaction)
    .innerJoin(
      half,
      and(eq(half.moveId, ledgerTransaction.moveId), ne(half.id, ledgerTransaction.id), eq(half.type, 'expense'))
    )
    .innerJoin(space, eq(space.id, half.spaceId))
    // The name of a space is only for its members.
    .innerJoin(spaceMember, and(eq(spaceMember.spaceId, space.id), eq(spaceMember.userId, actor.userId)))
    .where(inArray(ledgerTransaction.id, ids));
  for (const { id, familyId, name } of spent) {
    families.set(id, name);
    familyIds.set(id, familyId);
  }
  return { splits, entries, families, familyIds };
}

/** Who has a part in each row: those of a split expense, everyone in the family it is for, or only its owner. */
async function peopleIn(
  db: Queryable,
  actor: Actor,
  rows: { id: string; spaceId: string }[],
  { splits, entries, familyIds }: Awaited<ReturnType<typeof sharedIn>>
) {
  const inEntry = new Map<string, Set<string>>();
  const inSpace = new Map<string, Set<string>>();
  const add = (to: Map<string, Set<string>>, id: string, name: string) =>
    to.set(id, (to.get(id) ?? new Set()).add(name));

  // An assistant or program that may see one space learns nobody's name from another.
  const seesSpace = (id: string | undefined) => id !== undefined && (!actor.spaces || actor.spaces.includes(id));
  const entryIds = [
    ...new Set(rows.flatMap(row => (seesSpace(splits.get(row.id)?.groupId) ? entries.get(row.id)! : []))),
  ];
  if (entryIds.length > 0) {
    const shares = db
      .select({ entryId: splitShare.entryId, personId: splitShare.personId })
      .from(splitShare)
      .where(inArray(splitShare.entryId, entryIds));
    const payers = db
      .select({ entryId: splitEntry.id, personId: splitEntry.paidById })
      .from(splitEntry)
      .where(inArray(splitEntry.id, entryIds));
    const part = shares.union(payers).as('part');
    const found = await db
      .select({ entryId: part.entryId, name: splitPerson.name })
      .from(part)
      .innerJoin(splitPerson, eq(splitPerson.id, part.personId))
      .orderBy(desc(sql`coalesce(${splitPerson.userId} = ${actor.userId}, false)`), asc(splitPerson.createdAt));
    for (const { entryId, name } of found) add(inEntry, entryId, name);
  }
  const spaceIds = [...new Set([...rows.map(row => row.spaceId), ...familyIds.values()])].filter(seesSpace);
  if (spaceIds.length > 0) {
    const found = await db
      .select({ spaceId: spaceMember.spaceId, name: authUser.name })
      .from(spaceMember)
      .innerJoin(authUser, eq(authUser.id, spaceMember.userId))
      .where(inArray(spaceMember.spaceId, spaceIds))
      .orderBy(desc(sql`${spaceMember.userId} = ${actor.userId}`), asc(authUser.name));
    for (const { spaceId, name } of found) add(inSpace, spaceId, name);
  }
  return ({ id, spaceId }: { id: string; spaceId: string }): string[] => {
    const found = inEntry.get(entries.get(id) ?? '') ?? inSpace.get(familyIds.get(id) ?? '') ?? inSpace.get(spaceId);
    return [...(found ?? [])];
  };
}
