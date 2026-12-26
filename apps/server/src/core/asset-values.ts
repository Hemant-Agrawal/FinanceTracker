import type { Day, Paise } from '@financetracker/contract';
import { and, desc, eq, gt, inArray, isNull, ne, sql } from 'drizzle-orm';
import { isLoan } from '@/core/asset-kinds';
import type { Queryable } from '@/db/client';
import { asset, assetValue, ledgerTransaction, posting } from '@/db/schema';

/** Money moved into an account after a day, less what was taken out. The opening balance is not a move. */
export async function movedAfter(db: Queryable, accountId: string, day: Day): Promise<Paise> {
  const [found] = await db
    .select({ total: sql<string>`coalesce(sum(${posting.amount}), 0)` })
    .from(posting)
    .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, posting.transactionId))
    .where(
      and(
        eq(posting.accountId, accountId),
        isNull(ledgerTransaction.voidedAt),
        ne(ledgerTransaction.type, 'opening'),
        gt(ledgerTransaction.date, day)
      )
    );
  return Number(found!.total);
}

/**
 * Deposits, provident funds and gold with what they are worth: the last value someone typed, plus money moved in since.
 * No permission check: callers pass accounts they checked.
 */
export async function valuedAssets(db: Queryable, accountIds: string[]) {
  if (accountIds.length === 0) return [];
  const rows = await db.select().from(asset).where(inArray(asset.accountId, accountIds));
  if (rows.length === 0) return [];
  const latest = await db
    .selectDistinctOn([assetValue.accountId])
    .from(assetValue)
    .where(
      inArray(
        assetValue.accountId,
        rows.map(row => row.accountId)
      )
    )
    .orderBy(assetValue.accountId, desc(assetValue.date));
  const valued = [];
  for (const row of rows) {
    const last = latest.find(item => item.accountId === row.accountId)!;
    const sign = isLoan(row.kind) ? -1 : 1;
    const known = row.closedOn ? { date: row.closedOn, value: 0, invested: 0 } : last;
    const moved = await movedAfter(db, row.accountId, known.date);
    valued.push({
      ...row,
      // Money paid into a loan makes it smaller.
      value: sign * known.value + moved,
      valueDate: known.date,
      moved,
      invested: known.invested === null ? null : known.invested + moved,
    });
  }
  return valued;
}
