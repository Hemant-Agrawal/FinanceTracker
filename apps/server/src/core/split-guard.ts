import { eq } from 'drizzle-orm';
import { CoreError } from '@/core/errors';
import type { Queryable } from '@/db/client';
import { splitLink } from '@/db/schema';

/** Refuses to change a transaction that belongs to a shared expense, because both would no longer agree. */
export async function refuseSplit(db: Queryable, transactionId: string): Promise<void> {
  const [found] = await db
    .select({ id: splitLink.id })
    .from(splitLink)
    .where(eq(splitLink.transactionId, transactionId));
  if (found) throw new CoreError('conflict', 'This comes from a shared expense. Change it under Splitting.');
}
