import type { SpaceFilter } from '@richebutler/contract';
import { and, eq, inArray, isNull } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { getEntry, updateEntry } from '@/core/edit';
import { CoreError } from '@/core/errors';
import { saveRule } from '@/core/rules';
import { listSpaces, requireRole, visibleSpaces } from '@/core/spaces';
import type { Database, Queryable } from '@/db/client';
import { bankMessage, gmailStatement, ledgerTransaction } from '@/db/schema';

// Statements and bank messages are sorted by themselves where that is sure. The rest waits here for one look.

const waiting = and(eq(ledgerTransaction.needsReview, true), isNull(ledgerTransaction.voidedAt));

/** Only counts where the person can do something about it. */
export async function countReview(db: Queryable, actor: Actor): Promise<number> {
  const editable = (await listSpaces(db, actor)).filter(space => space.role !== 'viewer').map(space => space.id);
  const messages = and(eq(bankMessage.userId, actor.userId), eq(bankMessage.status, 'waiting'));
  const statements = and(
    eq(gmailStatement.userId, actor.userId),
    inArray(gmailStatement.status, ['found', 'held'])
  );
  return (
    (await db.$count(ledgerTransaction, and(waiting, inArray(ledgerTransaction.spaceId, editable)))) +
    (await db.$count(bankMessage, messages)) +
    (await db.$count(gmailStatement, statements))
  );
}

/** Says that a transaction is right, after giving it another category if needed. */
export async function confirmReview(
  db: Database,
  actor: Actor,
  id: string,
  input: { category?: string; description?: string; always?: string }
): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    const entry = await getEntry(tx, actor, id);
    await requireRole(tx, actor, entry.spaceId, 'editor');
    const { category = entry.category, description = entry.description, always } = input;
    if (category !== entry.category || description !== entry.description) {
      await updateEntry(tx, actor, id, { ...entry, parts: undefined, category, description });
    }
    await tx.update(ledgerTransaction).set({ needsReview: false }).where(eq(ledgerTransaction.id, id));
    if (!always) return;
    if (entry.type === 'transfer' || !category) throw new CoreError('invalid', 'Rules are for spending and income.');
    const rename = description !== entry.description ? description : null;
    await saveRule(tx, actor, { spaceId: entry.spaceId, kind: entry.type, text: always, category, rename });
  });
}

/** Everything that waits is right as it is. */
export async function confirmAll(db: Database, actor: Actor, filter: SpaceFilter): Promise<{ count: number }> {
  refuseAi(actor);
  return db.transaction(async tx => {
    const visible = await visibleSpaces(tx, actor, filter);
    const editable = (await listSpaces(tx, actor)).filter(
      space => space.role !== 'viewer' && visible.includes(space.id)
    );
    if (editable.length === 0) return { count: 0 };
    const ids = editable.map(space => space.id);
    const done = await tx
      .update(ledgerTransaction)
      .set({ needsReview: false })
      .where(and(waiting, inArray(ledgerTransaction.spaceId, ids)))
      .returning({ id: ledgerTransaction.id });
    await audit(tx, actor, { action: 'review.all', detail: { count: String(done.length) } });
    return { count: done.length };
  });
}
