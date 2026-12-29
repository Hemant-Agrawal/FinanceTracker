import type { Day, Minor, Reconciliation } from '@richebutler/contract';
import { and, eq, isNull, lte, sql } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { CoreError } from '@/core/errors';
import { investmentValues } from '@/core/holdings';
import { ownAmount } from '@/core/ledger';
import { requireRole } from '@/core/spaces';
import type { Database, Queryable, Transaction } from '@/db/client';
import { ledgerAccount, ledgerTransaction, posting, splitAccount } from '@/db/schema';
import { pictureOf } from '@/core/picture';

// Once a statement and the app agree, that balance is locked. The database itself then refuses anything that would
// change it, whichever way it comes. Names and categories can still be changed.

const missing = () => new CoreError('missing', 'Account not found.');

async function findAccount(db: Queryable, actor: Actor, id: string) {
  const [found] = await db.select().from(ledgerAccount).where(eq(ledgerAccount.id, id));
  if (!found || ['income', 'expense', 'equity'].includes(found.kind)) throw missing();
  await requireRole(db, actor, found.spaceId, 'viewer').catch(() => {
    throw missing();
  });
  return found;
}

async function balanceOn(db: Queryable, accountId: string, date: Day): Promise<Minor> {
  const [found] = await db
    .select({ total: sql<number>`coalesce(sum(${ownAmount}), 0)`.mapWith(Number) })
    .from(posting)
    .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, posting.transactionId))
    .where(
      and(eq(posting.accountId, accountId), isNull(ledgerTransaction.voidedAt), lte(ledgerTransaction.date, date))
    );
  return found!.total;
}

/** What the app has for an account at the end of a day, to put next to a statement. */
export async function balanceAt(db: Queryable, actor: Actor, id: string, date: Day): Promise<Reconciliation> {
  await findAccount(db, actor, id);
  return { date, balance: await balanceOn(db, id, date) };
}

async function lockRow(tx: Transaction, actor: Actor, id: string) {
  refuseAi(actor);
  const { spaceId, kind } = await findAccount(tx, actor, id);
  await requireRole(tx, actor, spaceId, 'editor');
  await tx.select({ id: ledgerAccount.id }).from(ledgerAccount).where(eq(ledgerAccount.id, id)).for('update');
  return { spaceId, kind };
}

/** `balance` is what the bank says. It has to be what the app has too. */
export async function lockAccount(
  db: Database,
  actor: Actor,
  id: string,
  { date, balance }: Reconciliation
): Promise<void> {
  await db.transaction(async tx => {
    const { spaceId } = await lockRow(tx, actor, id);
    const isWorkedOut =
      (await investmentValues(tx, [id])).size > 0 ||
      (await tx.$count(splitAccount, eq(splitAccount.accountId, id))) > 0;
    if (isWorkedOut) throw new CoreError('invalid', 'This account has no bank statement to compare with.');
    if ((await balanceOn(tx, id, date)) !== balance) {
      throw new CoreError('conflict', 'The app and the bank do not agree yet. Find the difference first.');
    }
    const before = await pictureOf(tx, 'account', spaceId, id);
    await tx.update(ledgerAccount).set({ lockedUntil: date, lockedBalance: balance }).where(eq(ledgerAccount.id, id));
    await audit(tx, actor, { action: 'account.lock', spaceId, subjectId: id, detail: { until: date }, before });
  });
}

export async function unlockAccount(db: Database, actor: Actor, id: string): Promise<void> {
  await db.transaction(async tx => {
    const { spaceId } = await lockRow(tx, actor, id);
    const before = await pictureOf(tx, 'account', spaceId, id);
    await tx.update(ledgerAccount).set({ lockedUntil: null, lockedBalance: null }).where(eq(ledgerAccount.id, id));
    await audit(tx, actor, { action: 'account.unlock', spaceId, subjectId: id, before });
  });
}
