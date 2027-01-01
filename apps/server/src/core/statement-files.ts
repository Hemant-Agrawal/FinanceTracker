import { createHash } from 'node:crypto';
import type { FilePassword, FilePasswordInput, StatementFile } from '@richebutler/contract';
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { safeName, typeOf } from '@/core/attachments';
import { CoreError } from '@/core/errors';
import { writableAccount } from '@/core/ledger';
import type { FieldCipher } from '@/core/secrets';
import { requireRole, visibleSpaces } from '@/core/spaces';
import type { Database, Queryable, Transaction } from '@/db/client';
import { newId } from '@/db/ids';
import {
  filePassword,
  holdingImport,
  importBatch,
  importRow,
  ledgerAccount,
  ledgerTransaction,
  statementFile,
  statementFileAccount,
} from '@/db/schema';

// The files that statements were imported from, exactly as they came, and the passwords that open them. Both belong to
// the person who sent them, whatever account they are for: a statement also shows an address, a PAN and full numbers.

export const MOST_STATEMENT_BYTES = 15 * 1024 * 1024;
/** For all statements of one person, so that nobody fills the disk of the server. */
const MOST_OF_PERSON = 2 * 1024 * 1024 * 1024;
const MOST_PASSWORDS = 50;

/** Where these are saved. Part of their encryption. */
export const statementPlace = (id: string) => `statement_file:${id}`;
export const passwordPlace = (id: string) => `file_password:${id}`;

const missing = () => new CoreError('missing', 'File not found.');

/** What a file is, told by its content. A name can say anything. */
function kindOf(data: Buffer): string | null {
  const known = typeOf(data);
  if (known) return known;
  // Some banks put a few bytes in front.
  if (data.subarray(0, 1024).includes('%PDF-')) return 'application/pdf';
  const start = data.subarray(0, 8).toString('hex');
  if (start.startsWith('504b0304')) return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  if (start === 'd0cf11e0a1b11ae1') return 'application/vnd.ms-excel';
  // Text in two bytes per letter starts with a mark. Any other text has no zeros.
  return /^(fffe|feff)/.test(start) || !data.subarray(0, 4096).includes(0) ? 'text/csv' : null;
}

/** The import, or the account whose value was read from the file. */
export type StatementLink = { import: string } | { holdings: string } | { account: string };

/** Finds what the file is for. Only whoever imported it can add the file to it. */
async function find(tx: Transaction, actor: Actor, link: StatementLink) {
  if ('account' in link) {
    const { id } = await writableAccount(tx, actor, link.account);
    return { accountId: id, fileId: null, table: null };
  }
  const table = 'import' in link ? importBatch : holdingImport;
  const [found] = await tx
    .select({ accountId: table.accountId, fileId: table.fileId, spaceId: table.spaceId })
    .from(table)
    .where(and(eq(table.id, 'import' in link ? link.import : link.holdings), eq(table.createdBy, actor.userId)))
    .for('update');
  const gone = () => new CoreError('missing', 'Import not found.');
  if (!found) throw gone();
  await requireRole(tx, actor, found.spaceId, 'editor').catch(() => {
    throw gone();
  });
  return { ...found, table };
}

/** Keeps the original after its rows were imported. Sending the same file again keeps it once. */
export async function keepStatement(
  db: Database,
  cipher: FieldCipher,
  actor: Actor,
  link: StatementLink,
  { name, data }: { name: string; data: Buffer }
): Promise<{ id: string }> {
  refuseAi(actor);
  if (data.length === 0) throw new CoreError('invalid', 'This file is empty.');
  const type = kindOf(data);
  if (!type) throw new CoreError('invalid', 'Choose a CSV, Excel or PDF file, or a picture.');
  const fingerprint = createHash('sha256').update(data).digest('base64url');
  return db.transaction(async tx => {
    // One at a time per person, so the limit holds and the same file is not kept twice.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`statements ${actor.userId}`}, 0))`);
    const { accountId, fileId, table } = await find(tx, actor, link);
    if (fileId) return { id: fileId };
    const own = eq(statementFile.ownerId, actor.userId);
    let [file] = await tx
      .select({ id: statementFile.id })
      .from(statementFile)
      .where(and(own, eq(statementFile.fingerprint, fingerprint)));
    if (!file) {
      const [used] = await tx
        .select({ bytes: sql<number>`coalesce(sum(${statementFile.size}), 0)`.mapWith(Number) })
        .from(statementFile)
        .where(own);
      if (used!.bytes + data.length > MOST_OF_PERSON) {
        throw new CoreError('invalid', 'There is no room for more statements. Delete some you no longer need.');
      }
      file = { id: newId() };
      await tx.insert(statementFile).values({
        id: file.id,
        ownerId: actor.userId,
        name: safeName(name),
        type,
        size: data.length,
        isLocked: type === 'application/pdf' && data.includes('/Encrypt'),
        fingerprint,
        data: cipher.encryptBytes(data, statementPlace(file.id)),
      });
      await audit(tx, actor, { action: 'statement.add', subjectId: file.id });
    }
    if (accountId) {
      await tx.insert(statementFileAccount).values({ fileId: file.id, accountId }).onConflictDoNothing();
    }
    if (table) {
      const id = 'import' in link ? link.import : 'holdings' in link ? link.holdings : '';
      await tx.update(table).set({ fileId: file.id }).where(eq(table.id, id));
    }
    return file;
  });
}

/** After an import was undone. Its file goes too, unless it is also there for something else. */
export async function releaseFile(
  tx: Transaction,
  actor: Actor,
  { fileId, accountId }: { fileId: string | null; accountId: string | null }
): Promise<void> {
  if (!fileId) return;
  const usedBy = async (account?: string) => {
    const batches = and(eq(importBatch.fileId, fileId), account ? eq(importBatch.accountId, account) : undefined);
    const holdings = and(eq(holdingImport.fileId, fileId), account ? eq(holdingImport.accountId, account) : undefined);
    return (await tx.$count(importBatch, batches)) + (await tx.$count(holdingImport, holdings));
  };
  if (accountId && (await usedBy(accountId)) === 0) {
    await tx
      .delete(statementFileAccount)
      .where(and(eq(statementFileAccount.fileId, fileId), eq(statementFileAccount.accountId, accountId)));
  }
  const accounts = await tx.$count(statementFileAccount, eq(statementFileAccount.fileId, fileId));
  if (accounts + (await usedBy()) > 0) return;
  // Someone else of the family may undo the import, but the file is not theirs to delete.
  await tx.delete(statementFile).where(and(eq(statementFile.id, fileId), eq(statementFile.ownerId, actor.userId)));
}

/** The newest first. With an account, only what is for that one. */
export async function listStatements(db: Queryable, actor: Actor, accountId?: string): Promise<StatementFile[]> {
  refuseAi(actor);
  const { id, name, type, size, isLocked, createdAt } = statementFile;
  const forAccount = db
    .select({ id: statementFileAccount.fileId })
    .from(statementFileAccount)
    .where(eq(statementFileAccount.accountId, accountId ?? id));
  const files = await db
    .select({ id, name, type, size, isLocked, createdAt })
    .from(statementFile)
    .where(and(eq(statementFile.ownerId, actor.userId), accountId ? inArray(id, forAccount) : undefined))
    .orderBy(desc(createdAt), desc(id));
  if (files.length === 0) return [];
  const ids = files.map(file => file.id);
  const spaces = await visibleSpaces(db, actor, 'all');
  const accounts = await db
    .select({ fileId: statementFileAccount.fileId, id: ledgerAccount.id, name: ledgerAccount.name })
    .from(statementFileAccount)
    .innerJoin(ledgerAccount, eq(ledgerAccount.id, statementFileAccount.accountId))
    // Someone who left a family keeps their file, but not a look at the accounts there.
    .where(and(inArray(statementFileAccount.fileId, ids), inArray(ledgerAccount.spaceId, spaces)))
    .orderBy(asc(ledgerAccount.name));
  const days = await db
    .select({
      fileId: importBatch.fileId,
      from: sql<string | null>`min(${ledgerTransaction.date})`,
      to: sql<string | null>`max(${ledgerTransaction.date})`,
    })
    .from(importBatch)
    .innerJoin(importRow, eq(importRow.batchId, importBatch.id))
    .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, importRow.transactionId))
    .where(inArray(importBatch.fileId, ids))
    .groupBy(importBatch.fileId);
  const ends = await db
    .select({ fileId: holdingImport.fileId, to: sql<string | null>`max(${holdingImport.periodTo})` })
    .from(holdingImport)
    .where(inArray(holdingImport.fileId, ids))
    .groupBy(holdingImport.fileId);
  return files.map(file => {
    const span = days.find(item => item.fileId === file.id);
    return {
      ...file,
      createdAt: file.createdAt.toISOString(),
      accounts: accounts.filter(item => item.fileId === file.id).map(item => ({ id: item.id, name: item.name })),
      from: span?.from ?? null,
      to: span?.to ?? ends.find(item => item.fileId === file.id)?.to ?? null,
    };
  });
}

/** The file that a transaction came from, for whoever sent it. */
export async function statementOf(
  db: Queryable,
  actor: Actor,
  transactionId: string
): Promise<Pick<StatementFile, 'id' | 'name' | 'isLocked'> | null> {
  refuseAi(actor);
  const [found] = await db
    .select({ id: statementFile.id, name: statementFile.name, isLocked: statementFile.isLocked })
    .from(importRow)
    .innerJoin(importBatch, eq(importBatch.id, importRow.batchId))
    .innerJoin(statementFile, eq(statementFile.id, importBatch.fileId))
    .where(and(eq(importRow.transactionId, transactionId), eq(statementFile.ownerId, actor.userId)))
    .orderBy(desc(importRow.created), desc(importBatch.createdAt))
    .limit(1);
  return found ?? null;
}

export async function readStatementFile(
  db: Queryable,
  cipher: FieldCipher,
  actor: Actor,
  id: string
): Promise<{ name: string; type: string; data: Buffer }> {
  refuseAi(actor);
  const [found] = await db
    .select({ name: statementFile.name, type: statementFile.type, data: statementFile.data })
    .from(statementFile)
    .where(and(eq(statementFile.id, id), eq(statementFile.ownerId, actor.userId)));
  if (!found) throw missing();
  return { ...found, data: cipher.decryptBytes(found.data, statementPlace(id)) };
}

/** What was imported from it stays. */
export async function removeStatement(db: Database, actor: Actor, id: string): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    const gone = await tx
      .delete(statementFile)
      .where(and(eq(statementFile.id, id), eq(statementFile.ownerId, actor.userId)))
      .returning({ id: statementFile.id });
    if (gone.length === 0) throw missing();
    await audit(tx, actor, { action: 'statement.remove', subjectId: id });
  });
}

type Secret = Pick<FilePasswordInput, 'password' | 'hint'>;

async function secretsOf(db: Queryable, cipher: FieldCipher, actor: Actor) {
  refuseAi(actor);
  const rows = await db.select().from(filePassword).where(eq(filePassword.ownerId, actor.userId));
  return rows
    .map(({ id, label, data, savedAt }) => {
      try {
        return { id, label, savedAt, ...(JSON.parse(cipher.decrypt(data, passwordPlace(id))) as Secret) };
      } catch {
        // One unreadable entry must not hide all the others.
        return { id, label, savedAt, password: null, hint: null };
      }
    })
    .sort((a, b) => a.label.localeCompare(b.label));
}

/** Without the passwords themselves. */
export async function listPasswords(db: Queryable, cipher: FieldCipher, actor: Actor): Promise<FilePassword[]> {
  return (await secretsOf(db, cipher, actor)).map(({ id, label, hint, password, savedAt }) => ({
    id,
    label,
    hint,
    hasPassword: password !== null,
    savedAt: savedAt.toISOString(),
  }));
}

/** For the browser, which tries them on a protected file, and to show one to its owner. */
export async function openPasswords(
  db: Queryable,
  cipher: FieldCipher,
  actor: Actor
): Promise<{ id: string; password: string }[]> {
  return (await secretsOf(db, cipher, actor)).flatMap(({ id, password }) =>
    password === null ? [] : [{ id, password }]
  );
}

/** One with the same name is replaced, because banks change how they make their passwords. */
export async function savePassword(
  db: Database,
  cipher: FieldCipher,
  actor: Actor,
  { label, password, hint }: FilePasswordInput
): Promise<{ id: string }> {
  refuseAi(actor);
  const secret: Secret = { password: password || null, hint: hint || null };
  if (!secret.password && !secret.hint) throw new CoreError('invalid', 'Enter the password, or a hint for it.');
  return db.transaction(async tx => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`statements ${actor.userId}`}, 0))`);
    const known = await secretsOf(tx, cipher, actor);
    const before = known.find(item => item.label.toLowerCase() === label.toLowerCase());
    if (!before && known.length >= MOST_PASSWORDS) {
      throw new CoreError('invalid', `You can save up to ${MOST_PASSWORDS} passwords. Delete some you no longer need.`);
    }
    const id = before?.id ?? newId();
    // What is not given stays, so a new password does not lose the hint.
    const both: Secret = {
      password: secret.password ?? before?.password ?? null,
      hint: secret.hint ?? before?.hint ?? null,
    };
    const data = cipher.encrypt(JSON.stringify(both), passwordPlace(id));
    await tx
      .insert(filePassword)
      .values({ id, ownerId: actor.userId, label, data })
      .onConflictDoUpdate({ target: filePassword.id, set: { label, data, savedAt: new Date() } });
    await audit(tx, actor, { action: 'file_password.save', subjectId: id });
    return { id };
  });
}

export async function removePassword(db: Database, actor: Actor, id: string): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    const gone = await tx
      .delete(filePassword)
      .where(and(eq(filePassword.id, id), eq(filePassword.ownerId, actor.userId)))
      .returning({ id: filePassword.id });
    if (gone.length === 0) throw new CoreError('missing', 'Password not found.');
    await audit(tx, actor, { action: 'file_password.remove', subjectId: id });
  });
}
