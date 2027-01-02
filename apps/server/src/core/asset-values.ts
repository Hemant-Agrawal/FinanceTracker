import type { Day, Paise } from '@richebutler/contract';
import { and, asc, desc, eq, gt, inArray, isNull, ne, sql } from 'drizzle-orm';
import { isLoan } from '@/core/asset-kinds';
import type { Flow } from '@/core/returns';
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

/**
 * When money went into each of these, and what it was worth at the last typed value, which is the end. Only known when
 * the first value is what was paid on that day. Later payments count on their own day, and what nobody recorded counts on
 * the day of the next value. Loans, closed ones and those with an unknown cost are left out.
 * No permission check: callers pass accounts they checked.
 */
export async function assetFlows(db: Queryable, accountIds: string[]): Promise<Map<string, Flow[]>> {
  const found = new Map<string, Flow[]>();
  if (accountIds.length === 0) return found;
  const values = await db
    .select({
      accountId: assetValue.accountId,
      date: assetValue.date,
      value: assetValue.value,
      invested: assetValue.invested,
    })
    .from(assetValue)
    .innerJoin(asset, eq(asset.accountId, assetValue.accountId))
    .where(and(inArray(assetValue.accountId, accountIds), isNull(asset.closedOn)))
    .orderBy(asc(assetValue.date));
  const moves = await db
    .select({ accountId: posting.accountId, date: ledgerTransaction.date, amount: posting.amount })
    .from(posting)
    .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, posting.transactionId))
    .where(
      and(
        inArray(posting.accountId, accountIds),
        isNull(ledgerTransaction.voidedAt),
        ne(ledgerTransaction.type, 'opening')
      )
    );
  for (const [accountId, [first, ...later]] of Map.groupBy(values, item => item.accountId)) {
    if (!first!.invested || first!.invested !== first!.value) continue;
    const flows: Flow[] = [{ date: first!.date, amount: -first!.invested }];
    let before = { ...first!, invested: first!.invested };
    for (const { invested, ...next } of later) {
      // One without a cost in between says nothing about payments, so the next one that has it counts for both.
      if (invested === null) continue;
      const paid = moves.filter(
        move => move.accountId === accountId && move.date > before.date && move.date <= next.date
      );
      const unrecorded = invested - before.invested - paid.reduce((sum, move) => sum + move.amount, 0);
      flows.push(...paid.map(move => ({ date: move.date, amount: -move.amount })));
      if (unrecorded !== 0) flows.push({ date: next.date, amount: -unrecorded });
      before = { ...next, accountId, invested };
    }
    const last = later.at(-1) ?? first!;
    if (last.date !== before.date) continue;
    found.set(accountId, [...flows, { date: last.date, amount: last.value }]);
  }
  return found;
}
