import { inArray, sql } from 'drizzle-orm';
import type { Queryable } from '@/db/client';
import { attachment } from '@/db/schema';

export async function countFiles(db: Queryable, transactionIds: string[]): Promise<Map<string, number>> {
  if (transactionIds.length === 0) return new Map();
  const rows = await db
    .select({ id: attachment.transactionId, count: sql<number>`count(*)`.mapWith(Number) })
    .from(attachment)
    .where(inArray(attachment.transactionId, transactionIds))
    .groupBy(attachment.transactionId);
  return new Map(rows.map(row => [row.id, row.count]));
}
