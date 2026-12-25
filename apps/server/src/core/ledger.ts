import type {
  Account,
  AccountKind,
  AddedBy,
  Day,
  EntryType,
  Page,
  Paise,
  SortKey,
  SpaceFilter,
  TodaySummary,
  Transaction as TransactionRow,
  TransactionQuery,
} from '@financetracker/contract';
import { and, asc, desc, eq, gte, ilike, inArray, isNull, lte, ne, or, sql, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { audit, type Actor } from '@/core/actor';
import { CoreError } from '@/core/errors';
import { canEdit, OPENING_ACCOUNT, requireRole, visibleSpaces } from '@/core/spaces';
import type { Database, Queryable, Transaction } from '@/db/client';
import { authUser, ledgerAccount, ledgerTransaction, MONEY_KINDS, posting, space, spaceMember } from '@/db/schema';

const isMoney = (kind: string): kind is AccountKind => (MONEY_KINDS as readonly string[]).includes(kind);

export interface NewAccount {
  spaceId: string;
  name: string;
  kind: AccountKind;
  holder: string | null;
  /** Negative for money owed, such as a card balance. */
  openingBalance: Paise;
  date: Day;
}

export interface NewEntry {
  type: EntryType;
  accountId: string;
  /** Category for spending and income. */
  category?: string;
  /** Receiving account for transfers. */
  toAccountId?: string;
  amount: Paise;
  date: Day;
  description: string;
}

/** Writes one balanced transaction. The database checks the balance again at commit. */
async function post(
  tx: Transaction,
  actor: Actor,
  details: Pick<typeof ledgerTransaction.$inferInsert, 'spaceId' | 'date' | 'description' | 'type'>,
  fromAccountId: string,
  toAccountId: string,
  amount: Paise
): Promise<string> {
  const addedBy: AddedBy = actor.via === 'ai' ? 'ai' : 'user';
  const [created] = await tx
    .insert(ledgerTransaction)
    .values({ ...details, addedBy, createdBy: actor.userId })
    .returning({ id: ledgerTransaction.id });
  const shared = { transactionId: created!.id, spaceId: details.spaceId };
  await tx.insert(posting).values([
    { ...shared, position: 0, accountId: fromAccountId, amount },
    { ...shared, position: 1, accountId: toAccountId, amount: -amount },
  ]);
  return created!.id;
}

export async function createAccount(db: Database, actor: Actor, input: NewAccount): Promise<string> {
  return db.transaction(async tx => {
    const { spaceId, name, kind, holder, openingBalance, date } = input;
    await requireRole(tx, actor, spaceId, 'editor');
    const [created] = await tx
      .insert(ledgerAccount)
      .values({ spaceId, name, kind, holder })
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
        openingBalance
      );
    }
    await audit(tx, actor, { action: 'account.create', spaceId, subjectId: created.id });
    return created.id;
  });
}

export async function listAccounts(db: Queryable, actor: Actor, filter: SpaceFilter): Promise<Account[]> {
  const spaceIds = await visibleSpaces(db, actor, filter);
  const rows = await db
    .select({
      id: ledgerAccount.id,
      spaceId: ledgerAccount.spaceId,
      spaceName: space.name,
      name: ledgerAccount.name,
      kind: ledgerAccount.kind,
      holder: ledgerAccount.holder,
      role: spaceMember.role,
      balance: sql<string>`coalesce(sum(${posting.amount}) filter (where ${ledgerTransaction.voidedAt} is null), 0)`,
    })
    .from(ledgerAccount)
    .innerJoin(space, eq(space.id, ledgerAccount.spaceId))
    .innerJoin(spaceMember, and(eq(spaceMember.spaceId, space.id), eq(spaceMember.userId, actor.userId)))
    .leftJoin(posting, eq(posting.accountId, ledgerAccount.id))
    .leftJoin(ledgerTransaction, eq(ledgerTransaction.id, posting.transactionId))
    .where(and(inArray(ledgerAccount.spaceId, spaceIds), inArray(ledgerAccount.kind, [...MONEY_KINDS])))
    .groupBy(ledgerAccount.id, space.id, spaceMember.role)
    .orderBy(
      sql`${space.kind} = 'private' desc`,
      asc(space.name),
      // Everyday accounts first. The first one is preselected when adding a transaction.
      sql`${ledgerAccount.kind} = 'investment'`,
      asc(ledgerAccount.name)
    );
  return rows.map(({ role, kind, balance, ...row }) => ({
    ...row,
    kind: kind as AccountKind,
    balance: Number(balance),
    canEdit: canEdit(role),
  }));
}

export async function listCategories(db: Queryable, actor: Actor, spaceId: string) {
  await requireRole(db, actor, spaceId, 'viewer');
  const rows = await db
    .select({ name: ledgerAccount.name, kind: ledgerAccount.kind })
    .from(ledgerAccount)
    .where(and(eq(ledgerAccount.spaceId, spaceId), inArray(ledgerAccount.kind, ['income', 'expense'])))
    .orderBy(asc(ledgerAccount.name));
  const named = (kind: string) => rows.filter(row => row.kind === kind).map(row => row.name);
  return { expense: named('expense'), income: named('income') };
}

/** Finds a money account the person may write to. Hidden accounts look the same as missing ones. */
async function writableAccount(tx: Transaction, actor: Actor, accountId: string) {
  const [found] = await tx
    .select({ id: ledgerAccount.id, spaceId: ledgerAccount.spaceId, kind: ledgerAccount.kind })
    .from(ledgerAccount)
    .innerJoin(spaceMember, and(eq(spaceMember.spaceId, ledgerAccount.spaceId), eq(spaceMember.userId, actor.userId)))
    .where(eq(ledgerAccount.id, accountId));
  if (!found || !isMoney(found.kind)) throw new CoreError('missing', 'Account not found.');
  await requireRole(tx, actor, found.spaceId, 'editor');
  return found;
}

export async function addEntry(db: Database, actor: Actor, input: NewEntry): Promise<string> {
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0) {
    throw new CoreError('invalid', 'Enter an amount above zero.');
  }
  return db.transaction(async tx => {
    const from = await writableAccount(tx, actor, input.accountId);
    const { spaceId } = from;
    let otherId: string;

    if (input.type === 'transfer') {
      if (!input.toAccountId) throw new CoreError('invalid', 'Choose the account the money went to.');
      const to = await writableAccount(tx, actor, input.toAccountId);
      if (to.id === from.id) throw new CoreError('invalid', 'Choose two different accounts.');
      if (to.spaceId !== spaceId) throw new CoreError('invalid', 'Moving money between spaces is not supported yet.');
      otherId = to.id;
    } else {
      const [category] = await tx
        .select({ id: ledgerAccount.id })
        .from(ledgerAccount)
        .where(
          and(
            eq(ledgerAccount.spaceId, spaceId),
            eq(ledgerAccount.kind, input.type),
            eq(ledgerAccount.name, input.category ?? '')
          )
        );
      if (!category) throw new CoreError('invalid', 'Choose a category from the list.');
      otherId = category.id;
    }

    const { date, description, type } = input;
    const amount = type === 'income' ? input.amount : -input.amount;
    const id = await post(tx, actor, { spaceId, date, description, type }, from.id, otherId, amount);
    await audit(tx, actor, { action: 'transaction.add', spaceId, subjectId: id });
    return id;
  });
}

/** Deletes a transaction, or brings it back. The rows are kept either way. */
export async function setDeleted(db: Database, actor: Actor, id: string, deleted: boolean): Promise<void> {
  await db.transaction(async tx => {
    const [found] = await tx
      .select({ spaceId: ledgerTransaction.spaceId })
      .from(ledgerTransaction)
      .innerJoin(
        spaceMember,
        and(eq(spaceMember.spaceId, ledgerTransaction.spaceId), eq(spaceMember.userId, actor.userId))
      )
      .where(eq(ledgerTransaction.id, id));
    if (!found) throw new CoreError('missing', 'Transaction not found.');
    await requireRole(tx, actor, found.spaceId, 'editor');
    await tx
      .update(ledgerTransaction)
      .set({ voidedAt: deleted ? new Date() : null })
      .where(eq(ledgerTransaction.id, id));
    await audit(tx, actor, {
      action: deleted ? 'transaction.delete' : 'transaction.restore',
      spaceId: found.spaceId,
      subjectId: id,
    });
  });
}

const main = alias(posting, 'main');
const other = alias(posting, 'other');
const mainAccount = alias(ledgerAccount, 'main_account');
const otherAccount = alias(ledgerAccount, 'other_account');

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
  // Typed % and _ are searched for as themselves.
  const pattern = `%${query.search.trim().replace(/[\\%_]/g, '\\$&')}%`;
  const matches = and(
    inArray(ledgerTransaction.spaceId, spaceIds),
    isNull(ledgerTransaction.voidedAt),
    query.type === 'all' ? undefined : eq(ledgerTransaction.type, query.type),
    query.search.trim()
      ? or(
          ilike(ledgerTransaction.description, pattern),
          ilike(mainAccount.name, pattern),
          ilike(otherAccount.name, pattern)
        )
      : undefined
  );
  const [counted] = await db
    .select({ total: sql<string>`count(*)` })
    .from(ledgerTransaction)
    .innerJoin(main, and(eq(main.transactionId, ledgerTransaction.id), eq(main.position, 0)))
    .innerJoin(mainAccount, eq(mainAccount.id, main.accountId))
    .innerJoin(other, and(eq(other.transactionId, ledgerTransaction.id), eq(other.position, 1)))
    .innerJoin(otherAccount, eq(otherAccount.id, other.accountId))
    .where(matches);
  const total = Number(counted!.total);
  const pageCount = Math.max(1, Math.ceil(total / query.pageSize));
  const page = Math.min(query.page, pageCount);
  const direction = query.direction === 'asc' ? asc : desc;

  const rows = await db
    .select({
      id: ledgerTransaction.id,
      spaceId: ledgerTransaction.spaceId,
      date: ledgerTransaction.date,
      description: ledgerTransaction.description,
      type: ledgerTransaction.type,
      category: otherAccount.name,
      account: mainAccount.name,
      amount: main.amount,
      addedBy: ledgerTransaction.addedBy,
      addedByName: authUser.name,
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
    // Newest first, then id, breaks ties so rows never repeat or go missing between pages.
    .orderBy(
      direction(SORT[query.sort]),
      desc(ledgerTransaction.date),
      desc(ledgerTransaction.createdAt),
      desc(ledgerTransaction.id)
    )
    .limit(query.pageSize)
    .offset((page - 1) * query.pageSize);

  return {
    rows: rows.map(({ role, ...row }) => ({
      ...row,
      amount: row.type === 'transfer' ? Math.abs(row.amount) : row.amount,
      canEdit: canEdit(role),
    })),
    total,
    page,
    pageCount,
  };
}

/** `today` comes from the person's device, so the month changes at their midnight. */
export async function getToday(db: Queryable, actor: Actor, filter: SpaceFilter, today: Day): Promise<TodaySummary> {
  const spaceIds = await visibleSpaces(db, actor, filter);
  const totals = await db
    .select({ kind: ledgerAccount.kind, total: sql<string>`sum(${posting.amount})` })
    .from(posting)
    .innerJoin(ledgerAccount, eq(ledgerAccount.id, posting.accountId))
    .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, posting.transactionId))
    .where(
      and(
        inArray(ledgerTransaction.spaceId, spaceIds),
        isNull(ledgerTransaction.voidedAt),
        ne(ledgerTransaction.type, 'opening'),
        gte(ledgerTransaction.date, `${today.slice(0, 7)}-01`),
        lte(ledgerTransaction.date, today)
      )
    )
    .groupBy(ledgerAccount.kind);
  const total = (kind: string) => Number(totals.find(row => row.kind === kind)?.total ?? 0);
  // Categories hold the other half of each entry, so income is negative there. `0 -` avoids a negative zero.
  const income = 0 - total('income');
  const spent = total('expense');
  const saved = total('investment');

  const accounts = await listAccounts(db, actor, filter);
  const recent = await listTransactions(db, actor, {
    space: filter,
    search: '',
    type: 'all',
    sort: 'date',
    direction: 'desc',
    page: 1,
    pageSize: 6,
  });
  return {
    income,
    spent,
    saved,
    left: income - spent - saved,
    netWorth: accounts.reduce((sum, account) => sum + account.balance, 0),
    accountCount: accounts.length,
    recent: recent.rows,
  };
}
