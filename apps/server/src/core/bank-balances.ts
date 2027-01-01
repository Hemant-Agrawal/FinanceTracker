import type { BankBalance, Day, Paise } from '@richebutler/contract';
import { and, asc, eq, inArray, isNotNull, isNull, lte, or, sql } from 'drizzle-orm';
import type { Actor } from '@/core/actor';
import { RUPEE } from '@/core/currency';
import { readFeatures } from '@/core/features';
import { ownAmount } from '@/core/ledger';
import { listSpaces } from '@/core/spaces';
import type { Queryable, Transaction } from '@/db/client';
import { ledgerAccount, ledgerTransaction, posting } from '@/db/schema';

// Puts the balance a bank message printed next to what the app has. Only the newest one is kept for each account, and
// the comparison is worked out each time, so it is gone as soon as the missing payment is there.

export interface NotedBalance {
  date: Day;
  balance: Paise;
  /** When the message came. Decides between two of the same day. */
  at: Date;
}

/** Whoever calls this has checked that the person may add to the account. Only bank accounts have such a balance. */
export async function noteBankBalance(tx: Transaction, accountId: string, noted: NotedBalance): Promise<void> {
  const { bankBalanceDate: day, bankBalanceAt: at } = ledgerAccount;
  await tx
    .update(ledgerAccount)
    .set({ bankBalance: noted.balance, bankBalanceDate: noted.date, bankBalanceAt: noted.at })
    .where(
      and(
        eq(ledgerAccount.id, accountId),
        eq(ledgerAccount.kind, 'bank'),
        eq(ledgerAccount.currency, RUPEE),
        // Messages can arrive or be sorted out of order.
        or(isNull(day), sql`(${day}, ${at}) <= (${noted.date}::date, ${noted.at.toISOString()}::timestamptz)`)
      )
    );
}

/** When the last digits change, the balance may have been that of another account. */
export async function forgetBankBalance(tx: Transaction, accountId: string): Promise<void> {
  await tx
    .update(ledgerAccount)
    .set({ bankBalance: null, bankBalanceDate: null, bankBalanceAt: null })
    .where(eq(ledgerAccount.id, accountId));
}

export async function listBankBalances(db: Queryable, actor: Actor): Promise<BankBalance[]> {
  if (!(await readFeatures(db)).messages) return [];
  const spaces = (await listSpaces(db, actor)).map(space => space.id);
  const accounts = await db
    .select({ id: ledgerAccount.id, bank: ledgerAccount.bankBalance, date: ledgerAccount.bankBalanceDate })
    .from(ledgerAccount)
    .where(
      and(
        inArray(ledgerAccount.spaceId, spaces),
        isNotNull(ledgerAccount.bankBalance),
        // A day that was checked against a statement needs no second opinion. Before the first day there is nothing.
        or(isNull(ledgerAccount.lockedUntil), sql`${ledgerAccount.lockedUntil} < ${ledgerAccount.bankBalanceDate}`),
        lte(ledgerAccount.balanceDate, ledgerAccount.bankBalanceDate)
      )
    );
  if (accounts.length === 0) return [];
  const isThatDay = sql<boolean>`${ledgerTransaction.date} = ${ledgerAccount.bankBalanceDate}`;
  // Everything before that day as one sum, and each payment of the day by itself, in the order they were added.
  const single = sql`case when ${isThatDay} then ${ledgerTransaction.id} end`;
  const sums = await db
    .select({ accountId: posting.accountId, amount: sql<number>`sum(${ownAmount})`.mapWith(Number) })
    .from(posting)
    .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, posting.transactionId))
    .innerJoin(ledgerAccount, eq(ledgerAccount.id, posting.accountId))
    .where(
      and(
        inArray(
          posting.accountId,
          accounts.map(account => account.id)
        ),
        isNull(ledgerTransaction.voidedAt),
        lte(ledgerTransaction.date, ledgerAccount.bankBalanceDate)
      )
    )
    .groupBy(posting.accountId, single)
    .orderBy(sql`${single} nulls first`, asc(posting.accountId));
  return accounts.map(({ id, bank, date }) => {
    let app = 0;
    // The day went on after the message. So it also agrees when it did at any moment of that day.
    let agrees = false;
    for (const { amount } of sums.filter(item => item.accountId === id)) {
      app += amount;
      agrees ||= app === bank;
    }
    return { accountId: id, date: date!, bank: bank!, app, agrees: agrees || app === bank };
  });
}
