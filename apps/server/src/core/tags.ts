import type { SpaceFilter, Tag } from '@richebutler/contract';
import { and, asc, eq, inArray, isNull, notExists, sql, type SQL } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { CoreError } from '@/core/errors';
import { requireRole, visibleSpaces } from '@/core/spaces';
import type { Database, Queryable, Transaction } from '@/db/client';
import { ledgerTransaction, tag, transactionTag } from '@/db/schema';
import { pictureOf } from '@/core/picture';

const same = (name: string) => name.toLowerCase();

/** One spelling for each. A # in front is how some people type them. */
export function cleaned(names: string[]): string[] {
  const kept = new Map<string, string>();
  for (const name of names) {
    const text = name.replace(/\s+/g, ' ').replace(/^#+/, '').trim();
    if (text && !kept.has(same(text))) kept.set(same(text), text);
  }
  return [...kept.values()];
}

/** Transactions with any of these, in capitals or not. */
export function withTag(db: Queryable, names: string[]): SQL {
  const found = db
    .select({ id: transactionTag.transactionId })
    .from(transactionTag)
    .innerJoin(tag, eq(tag.id, transactionTag.tagId))
    .where(inArray(sql`lower(${tag.name})`, names.map(same)));
  return inArray(ledgerTransaction.id, found);
}

export async function tagsOf(db: Queryable, ids: string[]): Promise<Map<string, string[]>> {
  const tags = new Map<string, string[]>();
  if (ids.length === 0) return tags;
  const rows = await db
    .select({ id: transactionTag.transactionId, name: tag.name })
    .from(transactionTag)
    .innerJoin(tag, eq(tag.id, transactionTag.tagId))
    .where(inArray(transactionTag.transactionId, ids))
    .orderBy(asc(sql`lower(${tag.name})`));
  for (const { id, name } of rows) tags.set(id, [...(tags.get(id) ?? []), name]);
  return tags;
}

/** One change of tags at a time per space, so the same name is not made twice, or removed while it is being used. */
const lock = (tx: Transaction, spaceId: string) =>
  tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`tags ${spaceId}`}, 0))`);

/** Those that nothing uses any more only get in the way when choosing one. */
const forgetUnused = (tx: Transaction, spaceId: string) =>
  tx.delete(tag).where(
    and(
      eq(tag.spaceId, spaceId),
      notExists(
        tx
          .select({ one: sql`1` })
          .from(transactionTag)
          .where(eq(transactionTag.tagId, tag.id))
      )
    )
  );

/** Gives a transaction exactly these. The caller has checked that the person may change it. */
export async function writeTags(tx: Transaction, spaceId: string, transactionId: string, names: string[]) {
  const wanted = cleaned(names);
  await lock(tx, spaceId);
  await tx.delete(transactionTag).where(eq(transactionTag.transactionId, transactionId));
  if (wanted.length > 0) {
    await tx
      .insert(tag)
      .values(wanted.map(name => ({ spaceId, name })))
      .onConflictDoNothing();
    const rows = await tx
      .select({ id: tag.id })
      .from(tag)
      .where(and(eq(tag.spaceId, spaceId), inArray(sql`lower(${tag.name})`, wanted.map(same))));
    await tx.insert(transactionTag).values(rows.map(row => ({ transactionId, tagId: row.id })));
  }
  await forgetUnused(tx, spaceId);
}

/** Also for transactions whose other parts are fixed, such as imported, shared or checked ones. */
export async function setTags(db: Queryable, actor: Actor, id: string, names: string[]): Promise<void> {
  await db.transaction(async tx => {
    const spaceId = await spaceOf(tx, actor, id, 'editor');
    const before = await pictureOf(tx, 'transaction', spaceId, id);
    await writeTags(tx, spaceId, id, names);
    await audit(tx, actor, { action: 'transaction.tag', spaceId, subjectId: id, before });
  });
}

/** The space of a transaction, for someone who may look at or change it. */
export async function spaceOf(
  db: Queryable,
  actor: Actor,
  transactionId: string,
  needed: 'viewer' | 'editor'
): Promise<string> {
  const missing = () => new CoreError('missing', 'Transaction not found.');
  const [found] = await db
    .select({ spaceId: ledgerTransaction.spaceId })
    .from(ledgerTransaction)
    .where(and(eq(ledgerTransaction.id, transactionId), isNull(ledgerTransaction.voidedAt)));
  if (!found) throw missing();
  await requireRole(db, actor, found.spaceId, 'viewer').catch(() => {
    throw missing();
  });
  if (needed === 'editor') await requireRole(db, actor, found.spaceId, 'editor');
  return found.spaceId;
}

export async function listTags(db: Queryable, actor: Actor, filter: SpaceFilter): Promise<Tag[]> {
  const spaceIds = await visibleSpaces(db, actor, filter);
  if (spaceIds.length === 0) return [];
  return db
    .select({
      id: tag.id,
      spaceId: tag.spaceId,
      name: tag.name,
      count: sql<number>`count(${ledgerTransaction.id})`.mapWith(Number),
    })
    .from(tag)
    .leftJoin(transactionTag, eq(transactionTag.tagId, tag.id))
    .leftJoin(
      ledgerTransaction,
      and(eq(ledgerTransaction.id, transactionTag.transactionId), isNull(ledgerTransaction.voidedAt))
    )
    .where(inArray(tag.spaceId, spaceIds))
    .groupBy(tag.id)
    .orderBy(asc(sql`lower(${tag.name})`), asc(tag.id));
}

async function lockTag(tx: Transaction, actor: Actor, id: string) {
  refuseAi(actor);
  const missing = () => new CoreError('missing', 'Tag not found.');
  const [found] = await tx.select().from(tag).where(eq(tag.id, id));
  if (!found) throw missing();
  await requireRole(tx, actor, found.spaceId, 'viewer').catch(() => {
    throw missing();
  });
  await requireRole(tx, actor, found.spaceId, 'editor');
  await lock(tx, found.spaceId);
  return found;
}

/** With a name that is already there, the two become one. */
export async function renameTag(db: Database, actor: Actor, id: string, name: string): Promise<void> {
  const [next] = cleaned([name]);
  if (!next) throw new CoreError('invalid', 'Enter a tag.');
  await db.transaction(async tx => {
    const found = await lockTag(tx, actor, id);
    const before = await pictureOf(tx, 'tag', found.spaceId, id);
    const [twin] = await tx
      .select({ id: tag.id })
      .from(tag)
      .where(and(eq(tag.spaceId, found.spaceId), sql`lower(${tag.name}) = ${same(next)}`, sql`${tag.id} <> ${id}`));
    if (twin) {
      await tx.execute(sql`
        insert into ${transactionTag} (transaction_id, tag_id)
        select transaction_id, ${twin.id}::uuid from ${transactionTag} where tag_id = ${id}
        on conflict do nothing`);
      await tx.delete(tag).where(eq(tag.id, id));
    }
    await tx
      .update(tag)
      .set({ name: next })
      .where(eq(tag.id, twin?.id ?? id));
    await audit(tx, actor, { action: 'tag.change', spaceId: found.spaceId, subjectId: twin?.id ?? id, before });
  });
}

/** The transactions stay. They only lose the tag. */
export async function removeTag(db: Database, actor: Actor, id: string): Promise<void> {
  await db.transaction(async tx => {
    const found = await lockTag(tx, actor, id);
    const before = await pictureOf(tx, 'tag', found.spaceId, id);
    await tx.delete(tag).where(eq(tag.id, id));
    await audit(tx, actor, { action: 'tag.remove', spaceId: found.spaceId, subjectId: id, before });
  });
}
