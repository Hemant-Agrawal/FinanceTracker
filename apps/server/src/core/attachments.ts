import type { Attachment } from '@richebutler/contract';
import { asc, eq, sql } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { CoreError } from '@/core/errors';
import { spaceOf } from '@/core/tags';
import type { Database, Queryable } from '@/db/client';
import { attachment, ledgerTransaction } from '@/db/schema';

export const MOST_BYTES = 5 * 1024 * 1024;
const MOST_FILES = 10;
/** For all files of one space, so that nobody fills the disk of the server. */
const MOST_IN_SPACE = 2 * 1024 * 1024 * 1024;

type FileType = (typeof attachment.$inferSelect)['type'];

/** Told by how the file starts. What the browser or the name says could be anything. */
export function typeOf(data: Buffer): FileType | null {
  const starts = (hex: string, at = 0) => data.subarray(at, at + hex.length / 2).toString('hex') === hex;
  if (starts('ffd8ff')) return 'image/jpeg';
  if (starts('89504e470d0a1a0a')) return 'image/png';
  if (starts('52494646') && starts('57454250', 8)) return 'image/webp';
  if (starts('255044462d')) return 'application/pdf';
  return null;
}

/** Without folders, and without anything that means something to a computer. */
export const safeName = (name: string) =>
  name
    .replace(/[\u0000-\u001f\u007f"\\/:*?<>|\u202a-\u202e\u2066-\u2069]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100) || 'File';

export async function listAttachments(db: Queryable, actor: Actor, transactionId: string): Promise<Attachment[]> {
  await spaceOf(db, actor, transactionId, 'viewer');
  const { id, name, type, size, createdAt } = attachment;
  const rows = await db
    .select({ id, name, type, size, createdAt })
    .from(attachment)
    .where(eq(attachment.transactionId, transactionId))
    .orderBy(asc(attachment.createdAt), asc(attachment.id));
  return rows.map(row => ({ ...row, createdAt: row.createdAt.toISOString() }));
}

export async function addAttachment(
  db: Database,
  actor: Actor,
  transactionId: string,
  { name, data }: { name: string; data: Buffer }
): Promise<{ id: string }> {
  refuseAi(actor);
  if (data.length === 0) throw new CoreError('invalid', 'This file is empty.');
  if (data.length > MOST_BYTES) throw new CoreError('invalid', 'A file can have up to 5 MB.');
  const type = typeOf(data);
  if (!type) throw new CoreError('invalid', 'Choose a picture (JPG, PNG or WebP) or a PDF.');
  return db.transaction(async tx => {
    const spaceId = await spaceOf(tx, actor, transactionId, 'editor');
    // One at a time per space, so the limits hold when several arrive together.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`files ${spaceId}`}, 0))`);
    if ((await tx.$count(attachment, eq(attachment.transactionId, transactionId))) >= MOST_FILES) {
      throw new CoreError('invalid', `A transaction can have up to ${MOST_FILES} files.`);
    }
    const [used] = await tx
      .select({ bytes: sql<number>`coalesce(sum(${attachment.size}), 0)`.mapWith(Number) })
      .from(attachment)
      .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, attachment.transactionId))
      .where(eq(ledgerTransaction.spaceId, spaceId));
    if (used!.bytes + data.length > MOST_IN_SPACE) {
      throw new CoreError('invalid', 'This space has no room for more files. Remove some you no longer need.');
    }
    const [created] = await tx
      .insert(attachment)
      .values({ transactionId, name: safeName(name), type, size: data.length, data, createdBy: actor.userId })
      .returning({ id: attachment.id });
    await audit(tx, actor, { action: 'file.add', spaceId, subjectId: transactionId });
    return created!;
  });
}

const missing = () => new CoreError('missing', 'File not found.');

async function find(db: Queryable, actor: Actor, id: string, needed: 'viewer' | 'editor') {
  const [found] = await db.select().from(attachment).where(eq(attachment.id, id));
  if (!found) throw missing();
  const spaceId = await spaceOf(db, actor, found.transactionId, needed).catch((error: unknown) => {
    // Someone who may look, but not change, should hear that.
    throw error instanceof CoreError && error.kind === 'forbidden' ? error : missing();
  });
  return { ...found, spaceId };
}

export const readAttachment = (db: Queryable, actor: Actor, id: string) => find(db, actor, id, 'viewer');

export async function removeAttachment(db: Database, actor: Actor, id: string): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    const { spaceId, transactionId } = await find(tx, actor, id, 'editor');
    await tx.delete(attachment).where(eq(attachment.id, id));
    await audit(tx, actor, { action: 'file.remove', spaceId, subjectId: transactionId });
  });
}
