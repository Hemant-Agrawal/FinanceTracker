import type {
  Bill,
  BillKind,
  Day,
  DueItem,
  Frequency,
  Paise,
  SpaceFilter,
  Transaction as TransactionRow,
  Account,
} from '@richebutler/contract';
import { and, asc, between, desc, eq, inArray, isNull, notExists, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { linkEmi } from '@/core/loan-payments';
import { audit, type Actor } from '@/core/actor';
import { RUPEE } from '@/core/currency';
import { CoreError } from '@/core/errors';
import { requireFeature } from '@/core/features';
import { makePlace } from '@/core/holding-imports';
import { listAccounts, writeEntry } from '@/core/ledger';
import { addDays, endOfMonth, occurrence } from '@/core/schedule';
import { canEdit, requireRole, visibleSpaces } from '@/core/spaces';
import type { Database, Queryable, Transaction } from '@/db/client';
import {
  authUser,
  bill,
  billEvent,
  billReminder,
  ledgerAccount,
  ledgerTransaction,
  posting,
  space,
  spaceMember,
} from '@/db/schema';
import { refuseLongAgo } from '@/core/day';
import { pictureOf } from '@/core/picture';

/** What each kind pays into. The rest are spending, except expected income. */
const PAYS_INTO: Partial<Record<BillKind, 'investment' | 'card'>> = { sip: 'investment', card: 'card' };
const DUE_SOON_DAYS = 7;

export interface BillInput {
  name: string;
  kind: BillKind;
  amount: Paise;
  accountId: string;
  /** For spending. */
  category?: string;
  /** For SIPs and card payments. */
  toAccountId?: string;
  /** For a SIP, instead of `toAccountId`: the name of an investment account that is made for it. */
  toNewAccount?: string;
  frequency: Frequency;
  nextDue: Day;
  endDate: Day | null;
  remindDaysBefore: number;
  responsibleId: string | null;
}

type BillRow = typeof bill.$inferSelect;

const IN_RUPEES = 'Bills are kept in rupees. Choose an account in rupees.';

/** Checks the accounts, category and person, and returns the columns to save. */
async function resolve(tx: Transaction, actor: Actor, input: BillInput) {
  const { category, toAccountId: chosenId, toNewAccount, ...plain } = input;
  if (input.endDate && input.endDate < input.nextDue) {
    throw new CoreError('invalid', 'The end date is before the next payment.');
  }
  const [account] = await tx
    .select({ spaceId: ledgerAccount.spaceId, kind: ledgerAccount.kind, currency: ledgerAccount.currency })
    .from(ledgerAccount)
    .innerJoin(spaceMember, and(eq(spaceMember.spaceId, ledgerAccount.spaceId), eq(spaceMember.userId, actor.userId)))
    .where(eq(ledgerAccount.id, input.accountId));
  if (!account || ['income', 'expense', 'equity'].includes(account.kind))
    throw new CoreError('missing', 'Account not found.');
  const { spaceId } = account;
  await requireRole(tx, actor, spaceId, 'editor');
  if (account.currency !== RUPEE) throw new CoreError('invalid', IN_RUPEES);

  const into = PAYS_INTO[input.kind];
  const inSpace = eq(ledgerAccount.spaceId, spaceId);
  const isNew = into === 'investment' && !chosenId && toNewAccount;
  const toAccountId = isNew ? await makePlace(tx, actor, { spaceId, name: toNewAccount, holder: null }) : chosenId;
  const [target] = await tx
    .select({ id: ledgerAccount.id, currency: ledgerAccount.currency })
    .from(ledgerAccount)
    .where(
      into
        ? and(inSpace, eq(ledgerAccount.kind, into), eq(ledgerAccount.id, toAccountId ?? input.accountId))
        : and(
            inSpace,
            eq(ledgerAccount.kind, input.kind === 'income' ? 'income' : 'expense'),
            eq(ledgerAccount.name, category ?? '')
          )
    );
  if (!target) {
    if (into === 'investment') throw new CoreError('invalid', 'Choose the investment account this SIP goes into.');
    if (into === 'card') throw new CoreError('invalid', 'Choose the credit card this pays off.');
    throw new CoreError('invalid', 'Choose a category from the list.');
  }
  if (target.currency !== RUPEE) throw new CoreError('invalid', IN_RUPEES);
  if (target.id === input.accountId) throw new CoreError('invalid', 'Choose two different accounts.');

  if (input.responsibleId) {
    const member = and(eq(spaceMember.spaceId, spaceId), eq(spaceMember.userId, input.responsibleId));
    if ((await tx.$count(spaceMember, member)) === 0) {
      throw new CoreError('invalid', 'The person to remind is not in this space.');
    }
  }
  return { ...plain, spaceId, targetId: target.id };
}

export async function createBill(db: Queryable, actor: Actor, input: BillInput): Promise<string> {
  await requireFeature(db, 'bills');
  refuseLongAgo(input.nextDue);
  return db.transaction(async tx => {
    const values = await resolve(tx, actor, input);
    const [created] = await tx
      .insert(bill)
      .values({ ...values, startDate: input.nextDue })
      .returning({ id: bill.id });
    await audit(tx, actor, { action: 'bill.create', spaceId: values.spaceId, subjectId: created!.id });
    return created!.id;
  });
}

/** Finds a bill the person may change, and locks it so two people cannot act on it at the same moment. */
async function lockBill(tx: Transaction, actor: Actor, id: string, archived = false): Promise<BillRow> {
  const [found] = await tx.select().from(bill).where(eq(bill.id, id)).for('update');
  if (!found) throw new CoreError('missing', 'Bill not found.');
  await requireRole(tx, actor, found.spaceId, 'viewer').catch(() => {
    throw new CoreError('missing', 'Bill not found.');
  });
  await requireRole(tx, actor, found.spaceId, 'editor');
  if ((found.archivedAt !== null) !== archived) throw new CoreError('missing', 'Bill not found.');
  return found;
}

export async function updateBill(db: Database, actor: Actor, id: string, input: BillInput): Promise<void> {
  await db.transaction(async tx => {
    const current = await lockBill(tx, actor, id);
    const values = await resolve(tx, actor, input);
    if (values.spaceId !== current.spaceId) throw new CoreError('invalid', 'A bill cannot move to another space.');
    const before = await pictureOf(tx, 'bill', values.spaceId, id);
    // Counting starts again only when the dates change. Otherwise a bill on the 31st would drift to the 28th.
    const rescheduled = input.nextDue !== current.nextDue || input.frequency !== current.frequency;
    if (rescheduled) {
      refuseLongAgo(input.nextDue);
      const sameDate = and(eq(billEvent.billId, id), eq(billEvent.dueDate, input.nextDue));
      if ((await tx.$count(billEvent, sameDate)) > 0) {
        throw new CoreError('conflict', 'This bill was already paid or skipped for that date. Choose a later one.');
      }
    }
    await tx
      .update(bill)
      .set({ ...values, ...(rescheduled && { startDate: input.nextDue, step: 0 }) })
      .where(eq(bill.id, id));
    // Reminders start again for the new date.
    if (rescheduled) await tx.delete(billReminder).where(eq(billReminder.billId, id));
    await audit(tx, actor, { action: 'bill.update', spaceId: current.spaceId, subjectId: id, before });
  });
}

export async function setBillRemoved(db: Queryable, actor: Actor, id: string, removed: boolean): Promise<void> {
  await db.transaction(async tx => {
    const current = await lockBill(tx, actor, id, !removed);
    await tx
      .update(bill)
      .set({ archivedAt: removed ? new Date() : null })
      .where(eq(bill.id, id));
    await audit(tx, actor, {
      action: removed ? 'bill.remove' : 'bill.restore',
      spaceId: current.spaceId,
      subjectId: id,
    });
  });
}

/** Moves a bill on after its current date was paid or skipped. */
async function finish(
  tx: Transaction,
  current: BillRow,
  dueDate: Day,
  event: Omit<typeof billEvent.$inferInsert, 'billId' | 'dueDate'>
) {
  await tx.insert(billEvent).values({ billId: current.id, dueDate, ...event });
  const step = current.step + 1;
  const nextDue = occurrence(current.startDate, current.frequency, step, current.endDate);
  await tx.update(bill).set({ step, nextDue }).where(eq(bill.id, current.id));
}

/** The date is sent along, so pressing twice or from two phones cannot pay two months. */
function requireCurrentDate(current: BillRow, dueDate: Day): void {
  if (current.nextDue !== dueDate) {
    throw new CoreError('conflict', 'This payment was already recorded. Refresh to see the latest.');
  }
}

export type Payment = { dueDate: Day } & (
  | { amount: Paise; date: Day; accountId: string }
  /** A transaction that is already in the ledger, for example from an import. */
  | { transactionId: string }
);

export async function payBill(db: Queryable, actor: Actor, id: string, payment: Payment): Promise<void> {
  await db.transaction(async tx => {
    const current = await lockBill(tx, actor, id);
    requireCurrentDate(current, payment.dueDate);
    let transactionId: string;
    if ('transactionId' in payment) {
      const [existing] = await tx
        .select({ id: ledgerTransaction.id })
        .from(ledgerTransaction)
        .where(
          and(
            eq(ledgerTransaction.id, payment.transactionId),
            eq(ledgerTransaction.spaceId, current.spaceId),
            isNull(ledgerTransaction.voidedAt)
          )
        );
      if (!existing) throw new CoreError('missing', 'Transaction not found.');
      if ((await tx.$count(billEvent, eq(billEvent.transactionId, existing.id))) > 0) {
        throw new CoreError('conflict', 'That transaction already paid another bill.');
      }
      transactionId = existing.id;
    } else {
      const { amount, date, accountId } = payment;
      const [paidFrom] = await tx
        .select({ spaceId: ledgerAccount.spaceId, currency: ledgerAccount.currency })
        .from(ledgerAccount)
        .where(eq(ledgerAccount.id, accountId));
      if (paidFrom?.spaceId !== current.spaceId)
        throw new CoreError('invalid', 'Choose an account in the same space as the bill.');
      if (paidFrom.currency !== RUPEE) throw new CoreError('invalid', IN_RUPEES);
      const [target] = await tx
        .select({ name: ledgerAccount.name })
        .from(ledgerAccount)
        .where(eq(ledgerAccount.id, current.targetId));
      transactionId = await writeEntry(tx, actor, {
        accountId,
        amount,
        date,
        description: current.name,
        ...(PAYS_INTO[current.kind]
          ? { type: 'transfer', toAccountId: current.targetId }
          : { type: current.kind === 'income' ? 'income' : 'expense', category: target!.name }),
      });
    }
    if (current.kind === 'emi') await linkEmi(tx, current.spaceId, transactionId, current.amount);
    await finish(tx, current, payment.dueDate, {
      status: 'paid',
      transactionId,
      createdTransaction: !('transactionId' in payment),
    });
    await audit(tx, actor, {
      action: 'bill.pay',
      spaceId: current.spaceId,
      subjectId: id,
      detail: { dueDate: payment.dueDate },
    });
  });
}

export async function skipPayment(db: Database, actor: Actor, id: string, dueDate: Day): Promise<void> {
  await db.transaction(async tx => {
    const current = await lockBill(tx, actor, id);
    requireCurrentDate(current, dueDate);
    await finish(tx, current, dueDate, { status: 'skipped' });
    await audit(tx, actor, { action: 'bill.skip', spaceId: current.spaceId, subjectId: id, detail: { dueDate } });
  });
}

/** Takes back the last payment or skip. A transaction that paying created is deleted too. */
export async function undoPayment(db: Queryable, actor: Actor, id: string, dueDate: Day): Promise<void> {
  await db.transaction(async tx => {
    const current = await lockBill(tx, actor, id);
    const [last] = await tx
      .select()
      .from(billEvent)
      .where(eq(billEvent.billId, id))
      .orderBy(desc(billEvent.dueDate))
      .limit(1);
    if (last?.dueDate !== dueDate)
      throw new CoreError('conflict', 'Only the last payment can be undone. Refresh to see the latest.');
    await tx.delete(billEvent).where(and(eq(billEvent.billId, id), eq(billEvent.dueDate, dueDate)));
    if (last.transactionId && last.createdTransaction) {
      await tx
        .update(ledgerTransaction)
        .set({ voidedAt: new Date() })
        .where(eq(ledgerTransaction.id, last.transactionId));
    }
    const step = current.step - 1;
    // If the dates were changed since that payment, counting starts again from it.
    const fits = step >= 0 && occurrence(current.startDate, current.frequency, step, null) === dueDate;
    await tx
      .update(bill)
      .set({ nextDue: dueDate, ...(fits ? { step } : { startDate: dueDate, step: 0 }) })
      .where(eq(bill.id, id));
    await audit(tx, actor, { action: 'bill.undo', spaceId: current.spaceId, subjectId: id, detail: { dueDate } });
  });
}

const account = alias(ledgerAccount, 'account');
const target = alias(ledgerAccount, 'target');

export async function listBills(db: Queryable, actor: Actor, filter: SpaceFilter): Promise<Bill[]> {
  const spaceIds = await visibleSpaces(db, actor, filter);
  const rows = await db
    .select({
      id: bill.id,
      spaceId: bill.spaceId,
      spaceName: space.name,
      name: bill.name,
      kind: bill.kind,
      amount: bill.amount,
      accountId: bill.accountId,
      account: account.name,
      target: target.name,
      targetId: bill.targetId,
      frequency: bill.frequency,
      nextDue: bill.nextDue,
      endDate: bill.endDate,
      remindDaysBefore: bill.remindDaysBefore,
      responsibleId: bill.responsibleId,
      responsible: authUser.name,
      role: spaceMember.role,
    })
    .from(bill)
    .innerJoin(space, eq(space.id, bill.spaceId))
    .innerJoin(spaceMember, and(eq(spaceMember.spaceId, bill.spaceId), eq(spaceMember.userId, actor.userId)))
    .innerJoin(account, eq(account.id, bill.accountId))
    .innerJoin(target, eq(target.id, bill.targetId))
    .leftJoin(authUser, eq(authUser.id, bill.responsibleId))
    .where(and(inArray(bill.spaceId, spaceIds), isNull(bill.archivedAt)))
    .orderBy(sql`${bill.nextDue} asc nulls last`, asc(sql`lower(${bill.name})`), asc(bill.id));
  const ids = rows.map(row => row.id);
  const events = await db
    .selectDistinctOn([billEvent.billId], {
      billId: billEvent.billId,
      dueDate: billEvent.dueDate,
      status: billEvent.status,
    })
    .from(billEvent)
    .where(inArray(billEvent.billId, ids))
    .orderBy(billEvent.billId, desc(billEvent.dueDate));
  const last = new Map(events.map(({ billId, ...event }) => [billId, event]));
  return rows.map(({ role, ...row }) => ({ ...row, canEdit: canEdit(role), last: last.get(row.id) ?? null }));
}

/** Every open payment up to a day, late ones included, with a check whether the paying account can cover it. */
export async function openPayments(
  db: Queryable,
  actor: Actor,
  filter: SpaceFilter,
  until: Day,
  known?: Account[]
): Promise<DueItem[]> {
  const spaceIds = await visibleSpaces(db, actor, filter);
  const bills = await db
    .select({ bill, account: account.name, role: spaceMember.role })
    .from(bill)
    .innerJoin(account, eq(account.id, bill.accountId))
    .innerJoin(spaceMember, and(eq(spaceMember.spaceId, bill.spaceId), eq(spaceMember.userId, actor.userId)))
    .where(and(inArray(bill.spaceId, spaceIds), isNull(bill.archivedAt), sql`${bill.nextDue} <= ${until}`));

  const payments = bills.flatMap(row => {
    const { startDate, frequency, endDate, step } = row.bill;
    const dates: Day[] = [];
    for (let next = step; ; next++) {
      const day = occurrence(startDate, frequency, next, endDate);
      if (!day || day > until) break;
      dates.push(day);
    }
    return dates.map((dueDate, index) => ({ ...row, dueDate, isNext: index === 0 }));
  });
  payments.sort(
    (a, b) =>
      a.dueDate.localeCompare(b.dueDate) || a.bill.name.localeCompare(b.bill.name) || a.bill.id.localeCompare(b.bill.id)
  );

  // Only accounts that must stay above zero. A card is meant to go below.
  const accounts = known ?? (await listAccounts(db, actor, filter));
  const left = new Map(
    accounts.filter(item => item.kind === 'bank' || item.kind === 'cash').map(item => [item.id, item.balance])
  );
  return payments.map(({ bill: row, account: accountName, role, dueDate, isNext }) => {
    const before = left.get(row.accountId);
    let shortBy = 0;
    if (before !== undefined && row.kind === 'income') left.set(row.accountId, before + row.amount);
    else if (before !== undefined) {
      left.set(row.accountId, before - row.amount);
      shortBy = Math.min(row.amount, Math.max(0, row.amount - before));
    }
    return {
      billId: row.id,
      spaceId: row.spaceId,
      name: row.name,
      kind: row.kind,
      amount: row.amount,
      dueDate,
      account: accountName,
      shortBy,
      isNext,
      canEdit: canEdit(role),
    };
  });
}

/** What the Today page needs: payments of the coming week, and what is still to be paid this month. */
export async function upcoming(db: Queryable, actor: Actor, filter: SpaceFilter, today: Day, accounts: Account[]) {
  const soon = addDays(today, DUE_SOON_DAYS);
  const monthEnd = endOfMonth(today);
  const payments = await openPayments(db, actor, filter, soon > monthEnd ? soon : monthEnd, accounts);
  return {
    // Expected income is nothing to pay. The calendar shows it.
    dues: payments.filter(item => item.dueDate <= soon && item.kind !== 'income'),
    // Paying off a card is left out: what was bought with it already counts as spent.
    stillDue: payments
      .filter(item => item.dueDate <= monthEnd && item.kind !== 'card' && item.kind !== 'income')
      .reduce((sum, item) => sum + item.amount, 0),
  };
}

/** Transactions that may already be this payment: same accounts, similar date and amount, not used for another bill. */
export async function findMatches(
  db: Queryable,
  actor: Actor,
  id: string
): Promise<Pick<TransactionRow, 'id' | 'date' | 'description' | 'amount'>[]> {
  const [current] = await db
    .select()
    .from(bill)
    .where(and(eq(bill.id, id), isNull(bill.archivedAt)));
  if (!current?.nextDue) throw new CoreError('missing', 'Bill not found.');
  await requireRole(db, actor, current.spaceId, 'viewer').catch(() => {
    throw new CoreError('missing', 'Bill not found.');
  });
  const from = alias(posting, 'from_posting');
  const to = alias(posting, 'to_posting');
  const isTransfer = PAYS_INTO[current.kind] !== undefined;
  return db
    .select({
      id: ledgerTransaction.id,
      date: ledgerTransaction.date,
      description: ledgerTransaction.description,
      amount: sql<number>`abs(${from.amount})`.mapWith(Number),
    })
    .from(ledgerTransaction)
    .innerJoin(from, and(eq(from.transactionId, ledgerTransaction.id), eq(from.position, 0)))
    .innerJoin(to, and(eq(to.transactionId, ledgerTransaction.id), eq(to.position, 1)))
    .where(
      and(
        eq(ledgerTransaction.spaceId, current.spaceId),
        isNull(ledgerTransaction.voidedAt),
        eq(ledgerTransaction.type, isTransfer ? 'transfer' : current.kind === 'income' ? 'income' : 'expense'),
        isTransfer ? eq(to.accountId, current.targetId) : eq(from.accountId, current.accountId),
        between(ledgerTransaction.date, addDays(current.nextDue, -10), addDays(current.nextDue, 10)),
        // Electricity differs each month, so a fifth more or less still counts.
        sql`abs(${from.amount}) between ${current.amount} * 0.8 and ${current.amount} * 1.2`,
        notExists(
          db
            .select({ one: sql`1` })
            .from(billEvent)
            .where(eq(billEvent.transactionId, ledgerTransaction.id))
        )
      )
    )
    .orderBy(
      asc(sql`abs(abs(${from.amount}) - ${current.amount})`),
      desc(ledgerTransaction.date),
      asc(ledgerTransaction.id)
    )
    .limit(3);
}
