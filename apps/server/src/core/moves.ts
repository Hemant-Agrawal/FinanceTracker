import { randomUUID } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { CoreError } from '@/core/errors';
import { post, writableAccount, writeEntry, type NewEntry } from '@/core/ledger';
import type { Database, Transaction } from '@/db/client';
import { ledgerAccount } from '@/db/schema';

/** Stands for the other side in each space. It never says which space or account that is. */
export const OTHER_SPACE = 'Another space';

async function otherSide(tx: Transaction, spaceId: string): Promise<string> {
  const values = { spaceId, name: OTHER_SPACE, kind: 'equity' as const };
  await tx.insert(ledgerAccount).values(values).onConflictDoNothing();
  const [found] = await tx
    .select({ id: ledgerAccount.id })
    .from(ledgerAccount)
    .where(
      and(eq(ledgerAccount.spaceId, spaceId), eq(ledgerAccount.kind, 'equity'), eq(ledgerAccount.name, OTHER_SPACE))
    );
  return found!.id;
}

/**
 * Adds a transaction. Money moved between two spaces becomes two linked ones, so each space balances on its own and
 * sees only its side. Needs the right to change both.
 */
export async function addTransaction(db: Database, actor: Actor, input: NewEntry): Promise<string> {
  return db.transaction(async tx => {
    if (input.type !== 'transfer' || !input.toAccountId) return writeEntry(tx, actor, input);
    const from = await writableAccount(tx, actor, input.accountId);
    const to = await writableAccount(tx, actor, input.toAccountId);
    if (from.spaceId === to.spaceId) return writeEntry(tx, actor, input);

    refuseAi(actor);
    const { amount, date, description } = input;
    if (!Number.isSafeInteger(amount) || amount <= 0) throw new CoreError('invalid', 'Enter an amount above zero.');
    const shared = { date, description, type: 'transfer' as const, moveId: randomUUID() };
    const [outside, inside] = [await otherSide(tx, from.spaceId), await otherSide(tx, to.spaceId)];
    const sent = await post(tx, actor, { ...shared, spaceId: from.spaceId }, from.id, outside, -amount);
    const received = await post(tx, actor, { ...shared, spaceId: to.spaceId }, inside, to.id, -amount);
    await audit(tx, actor, { action: 'transaction.add', spaceId: from.spaceId, subjectId: sent });
    await audit(tx, actor, { action: 'transaction.add', spaceId: to.spaceId, subjectId: received });
    return sent;
  });
}
