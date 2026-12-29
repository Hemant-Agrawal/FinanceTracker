import { and, eq, isNull, or } from 'drizzle-orm';
import { CoreError } from '@/core/errors';
import type { Queryable } from '@/db/client';
import { splitEntry, splitLink } from '@/db/schema';

/** Refuses to change a transaction that belongs to a shared expense, because both would no longer agree. */
export async function refuseSplit(db: Queryable, transactionId: string): Promise<void> {
  const [found] = await db
    .select({ id: splitLink.id })
    .from(splitLink)
    .innerJoin(splitEntry, eq(splitEntry.id, splitLink.entryId))
    // Once the shared expense is deleted, an expense that was split later is an ordinary one again.
    .where(
      and(eq(splitLink.transactionId, transactionId), or(isNull(splitEntry.voidedAt), eq(splitLink.adopted, false)))
    );
  if (found) throw new CoreError('conflict', 'This comes from a shared expense. Change it under Splitting.');
}
