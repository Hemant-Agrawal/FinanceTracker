import type { Day, SpaceFilter, TodaySummary } from '@richebutler/contract';
import { and, eq, gte, inArray, isNull, lte, ne, sql } from 'drizzle-orm';
import type { Actor } from '@/core/actor';
import { upcoming } from '@/core/bills';
import { readFeatures } from '@/core/features';
import { listBooks, listTransactions } from '@/core/ledger';
import { visibleSpaces } from '@/core/spaces';
import type { Queryable } from '@/db/client';
import { ledgerAccount, ledgerTransaction, posting } from '@/db/schema';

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

  const books = await listBooks(db, actor, filter);
  const accounts = books.filter(account => account.holds !== 'split');
  const recent = await listTransactions(db, actor, {
    space: filter,
    search: '',
    type: 'all',
    sort: 'date',
    direction: 'desc',
    page: 1,
    pageSize: 6,
  });
  // Money for bills is only set aside while people can see and manage them.
  const { bills } = await readFeatures(db);
  const { dues, stillDue } = bills ? await upcoming(db, actor, filter, today, accounts) : { dues: [], stillDue: 0 };
  return {
    income,
    spent,
    saved,
    stillDue,
    dues,
    left: income - spent - saved - stillDue,
    netWorth: books.reduce((sum, account) => sum + account.balance, 0),
    // An empty wallet is there from the start, and says nothing about what someone added.
    accountCount: accounts.filter(account => account.kind !== 'cash' || account.balance !== 0).length,
    recent: recent.rows,
  };
}
