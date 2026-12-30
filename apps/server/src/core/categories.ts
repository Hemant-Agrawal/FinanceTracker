import type { Category } from '@richebutler/contract';
import { and, asc, eq, inArray, isNotNull, isNull, ne, sql } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { CoreError } from '@/core/errors';
import { requireRole } from '@/core/spaces';
import type { Database, Queryable, Transaction } from '@/db/client';
import { bill, budget, ledgerAccount, posting, space } from '@/db/schema';
import { pictureOf } from '@/core/picture';

type Kind = Category['kind'];

/** Imports and shared expenses fall back to these, so they can be renamed but never go away. */
export const FALLBACKS: Record<Kind, string> = { expense: 'Other spending', income: 'Other income' };

const isFallback = (row: { kind: string; standardName: string | null }) =>
  row.standardName !== null && row.standardName === FALLBACKS[row.kind as Kind];

export async function listAllCategories(db: Queryable, actor: Actor, spaceId: string): Promise<Category[]> {
  await requireRole(db, actor, spaceId, 'viewer');
  const rows = await db
    .select()
    .from(ledgerAccount)
    .where(and(eq(ledgerAccount.spaceId, spaceId), inArray(ledgerAccount.kind, ['expense', 'income'])))
    .orderBy(asc(ledgerAccount.kind), asc(sql`lower(${ledgerAccount.name})`));
  return rows.map(row => ({
    id: row.id,
    kind: row.kind as Kind,
    name: row.name,
    hidden: row.hiddenAt !== null,
    icon: row.icon,
    standardName: row.standardName,
    isFallback: isFallback(row),
  }));
}

/**
 * Finds the category that stands for a starting one in this space, however it is called now. Empty when it was removed
 * or hidden.
 */
export async function standardNames(db: Queryable, spaceId: string) {
  const rows = await db
    .select()
    .from(ledgerAccount)
    .where(
      and(
        eq(ledgerAccount.spaceId, spaceId),
        inArray(ledgerAccount.kind, ['expense', 'income']),
        isNull(ledgerAccount.hiddenAt)
      )
    );
  return {
    isOffered: (kind: Kind, name: string) => rows.some(row => row.kind === kind && row.name === name),
    /** Categories people made themselves, which no list of shops can know. */
    ownNames: (kind: Kind) => rows.filter(row => row.kind === kind && row.standardName === null).map(row => row.name),
    nameOf: (kind: Kind, standard: string) =>
      rows.find(row => row.kind === kind && row.standardName === standard)?.name ?? null,
  };
}

/** One change of categories at a time per space, so two people cannot add the same name. */
async function lockSpace(tx: Transaction, actor: Actor, spaceId: string): Promise<void> {
  refuseAi(actor);
  const { kind } = await requireRole(tx, actor, spaceId, 'editor');
  if (kind === 'group') throw new CoreError('invalid', 'A group has no categories of its own.');
  await tx.select({ id: space.id }).from(space).where(eq(space.id, spaceId)).for('update');
}

async function requireFreeName(tx: Transaction, spaceId: string, kind: Kind, name: string, exceptId?: string) {
  const [taken] = await tx
    .select({ name: ledgerAccount.name, hiddenAt: ledgerAccount.hiddenAt })
    .from(ledgerAccount)
    .where(
      and(
        eq(ledgerAccount.spaceId, spaceId),
        eq(ledgerAccount.kind, kind),
        sql`lower(${ledgerAccount.name}) = lower(${name})`,
        exceptId ? ne(ledgerAccount.id, exceptId) : undefined
      )
    );
  if (!taken) return;
  throw new CoreError(
    'conflict',
    taken.hiddenAt
      ? `${taken.name} is already there, but hidden. Show it again instead.`
      : `There is already a category called ${taken.name}.`
  );
}

export async function addCategory(
  db: Database,
  actor: Actor,
  spaceId: string,
  { kind, name, icon = null }: { kind: Kind; name: string; icon?: string | null }
): Promise<{ id: string }> {
  return db.transaction(async tx => {
    await lockSpace(tx, actor, spaceId);
    await requireFreeName(tx, spaceId, kind, name);
    const [created] = await tx
      .insert(ledgerAccount)
      .values({ spaceId, kind, name, icon })
      .returning({ id: ledgerAccount.id });
    await audit(tx, actor, { action: 'category.add', spaceId, subjectId: created!.id });
    return created!;
  });
}

async function lockCategory(tx: Transaction, actor: Actor, spaceId: string, id: string) {
  await lockSpace(tx, actor, spaceId);
  const [found] = await tx
    .select()
    .from(ledgerAccount)
    .where(
      and(
        eq(ledgerAccount.id, id),
        eq(ledgerAccount.spaceId, spaceId),
        inArray(ledgerAccount.kind, ['expense', 'income'])
      )
    )
    // Also holds back new transactions in it until this is done.
    .for('update');
  if (!found) throw new CoreError('missing', 'Category not found.');
  return found;
}

/** Bills and budgets need their category, so it can only go once they use another one. */
async function requireUnused(tx: Transaction, id: string, name: string): Promise<void> {
  const open = and(eq(bill.targetId, id), isNull(bill.archivedAt), isNotNull(bill.nextDue));
  if ((await tx.$count(bill, open)) > 0) {
    throw new CoreError('conflict', `A bill still uses ${name}. Give that bill another category first.`);
  }
  if ((await tx.$count(budget, eq(budget.categoryId, id))) > 0) {
    throw new CoreError('conflict', `There is a budget for ${name}. Remove that budget first.`);
  }
}

export async function changeCategory(
  db: Database,
  actor: Actor,
  spaceId: string,
  id: string,
  { name, hidden, icon }: { name?: string; hidden?: boolean; icon?: string | null }
): Promise<void> {
  await db.transaction(async tx => {
    const found = await lockCategory(tx, actor, spaceId, id);
    const before = await pictureOf(tx, 'category', spaceId, id);
    if (name !== undefined) await requireFreeName(tx, spaceId, found.kind as Kind, name, id);
    if (hidden) {
      if (isFallback(found)) throw new CoreError('invalid', `${found.name} always stays. You can rename it.`);
      await requireUnused(tx, id, found.name);
    }
    await tx
      .update(ledgerAccount)
      .set({ name, icon, hiddenAt: hidden === undefined ? undefined : hidden ? new Date() : null })
      .where(eq(ledgerAccount.id, id));
    await audit(tx, actor, { action: 'category.change', spaceId, subjectId: id, before });
  });
}

/** Deletes a category that was never used. One with transactions can only be hidden, or they would lose it. */
export async function removeCategory(db: Database, actor: Actor, spaceId: string, id: string): Promise<void> {
  await db.transaction(async tx => {
    const found = await lockCategory(tx, actor, spaceId, id);
    const before = await pictureOf(tx, 'category', spaceId, id);
    if (isFallback(found)) throw new CoreError('invalid', `${found.name} always stays. You can rename it.`);
    await requireUnused(tx, id, found.name);
    // Deleted transactions count too, because they can be brought back. So do bills that ended.
    const used = (await tx.$count(posting, eq(posting.accountId, id))) + (await tx.$count(bill, eq(bill.targetId, id)));
    if (used > 0) {
      throw new CoreError('conflict', `${found.name} already has transactions. Hide it instead, and they keep it.`);
    }
    await tx.delete(ledgerAccount).where(eq(ledgerAccount.id, id));
    await audit(tx, actor, { action: 'category.remove', spaceId, subjectId: id, before });
  });
}
