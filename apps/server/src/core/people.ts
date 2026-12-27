import type { OpenLink, Person, ServerRole } from '@financetracker/contract';
import { and, asc, desc, eq, gt, isNull, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { audit, type Actor, refuseAi } from '@/core/actor';
import { requireAdmin } from '@/core/admin';
import { CoreError } from '@/core/errors';
import { nameOf, notify } from '@/core/notifications';
import type { Database, Queryable, Transaction } from '@/db/client';
import { accessLink, authSession, authUser } from '@/db/schema';

/** Who has a login here. Says nothing about their spaces or money. */
export async function listPeople(db: Queryable, actor: Actor): Promise<Person[]> {
  await requireAdmin(db, actor);
  const rows = await db.select().from(authUser).orderBy(asc(authUser.name), asc(authUser.id));
  return rows.map(row => ({
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    blocked: row.blockedAt !== null,
    twoFactor: row.twoFactorEnabled,
    joinedAt: row.createdAt.toISOString(),
  }));
}

/** Locks the working admins, so two of them cannot remove each other at the same moment. */
async function lockAdmins(tx: Transaction, actor: Actor): Promise<string[]> {
  refuseAi(actor);
  const admins = await tx
    .select({ id: authUser.id })
    .from(authUser)
    .where(and(eq(authUser.role, 'admin'), isNull(authUser.blockedAt)))
    .orderBy(asc(authUser.id))
    .for('update');
  const ids = admins.map(admin => admin.id);
  if (!ids.includes(actor.userId)) throw new CoreError('forbidden', 'Only server admins can do this.');
  return ids;
}

export async function setServerRole(db: Database, actor: Actor, userId: string, role: ServerRole): Promise<void> {
  await db.transaction(async tx => {
    const admins = await lockAdmins(tx, actor);
    if (role === 'member' && admins.length === 1 && admins[0] === userId) {
      throw new CoreError('conflict', 'Make someone else an admin first.');
    }
    const changed = await tx
      .update(authUser)
      .set({ role })
      .where(eq(authUser.id, userId))
      .returning({ id: authUser.id });
    if (changed.length === 0) throw new CoreError('missing', 'Person not found.');
    await audit(tx, actor, { action: 'user.role', subjectId: userId, detail: { role } });
    if (userId === actor.userId) return;
    const title = role === 'admin' ? 'You are now a server admin' : 'You are no longer a server admin';
    await notify(tx, [userId], { category: 'security', title, body: `Changed by ${await nameOf(tx, actor.userId)}.` });
  });
}

/** Blocking logs the person out everywhere. Nothing they own is deleted or handed to anyone. */
export async function setBlocked(db: Database, actor: Actor, userId: string, blocked: boolean): Promise<void> {
  await db.transaction(async tx => {
    await lockAdmins(tx, actor);
    // This also means at least one working admin is always left: the one doing it.
    if (userId === actor.userId) throw new CoreError('conflict', 'You cannot block yourself.');
    const changed = await tx
      .update(authUser)
      .set({ blockedAt: blocked ? new Date() : null })
      .where(eq(authUser.id, userId))
      .returning({ id: authUser.id });
    if (changed.length === 0) throw new CoreError('missing', 'Person not found.');
    if (blocked) await tx.delete(authSession).where(eq(authSession.userId, userId));
    await audit(tx, actor, { action: blocked ? 'user.block' : 'user.unblock', subjectId: userId });
  });
}

const stillOpen = and(isNull(accessLink.usedAt), gt(accessLink.expiresAt, sql`now()`));

/** Links that create or change logins. Invites that only add someone to a family space are that owner's business. */
const aboutLogins = sql`(${accessLink.allowsSignup} or ${accessLink.kind} = 'reset')`;

export async function listOpenLinks(db: Queryable, actor: Actor): Promise<OpenLink[]> {
  await requireAdmin(db, actor);
  const creator = alias(authUser, 'creator');
  const target = alias(authUser, 'target');
  const rows = await db
    .select({
      id: accessLink.id,
      kind: accessLink.kind,
      forName: target.name,
      createdBy: creator.name,
      createdAt: accessLink.createdAt,
      expiresAt: accessLink.expiresAt,
    })
    .from(accessLink)
    .leftJoin(creator, eq(creator.id, accessLink.createdBy))
    .leftJoin(target, eq(target.id, accessLink.userId))
    .where(and(stillOpen, aboutLogins))
    .orderBy(desc(accessLink.createdAt), desc(accessLink.id));
  return rows.map(row => ({
    ...row,
    createdAt: row.createdAt.toISOString(),
    expiresAt: row.expiresAt.toISOString(),
  }));
}

export async function cancelLink(db: Database, actor: Actor, id: string): Promise<void> {
  await db.transaction(async tx => {
    await requireAdmin(tx, actor);
    const cancelled = await tx
      .delete(accessLink)
      .where(and(eq(accessLink.id, id), stillOpen, aboutLogins))
      .returning({ kind: accessLink.kind });
    if (cancelled.length === 0) throw new CoreError('missing', 'This link was already used, cancelled or has expired.');
    await audit(tx, actor, { action: `${cancelled[0]!.kind}.cancel`, subjectId: id });
  });
}
