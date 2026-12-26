import type { Contact, Invitation, SpaceRole } from '@financetracker/contract';
import { and, desc, eq, gt, isNull, ne, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { CoreError } from '@/core/errors';
import { nameOf, notify } from '@/core/notifications';
import type { Database, Queryable, Transaction } from '@/db/client';
import { accessLink, authUser, connection, space, spaceMember } from '@/db/schema';

/** People this person is connected to, or shares a family or group with. Nobody else on the server is ever listed. */
export async function listContacts(db: Queryable, actor: Actor): Promise<Contact[]> {
  refuseAi(actor);
  const mine = alias(spaceMember, 'mine');
  const columns = { id: authUser.id, name: authUser.name, email: authUser.email };
  const connected = await db
    .select(columns)
    .from(connection)
    .innerJoin(authUser, eq(authUser.id, connection.friendId))
    .where(and(eq(connection.userId, actor.userId), isNull(authUser.blockedAt)));
  const together = await db
    .selectDistinct(columns)
    .from(mine)
    .innerJoin(space, and(eq(space.id, mine.spaceId), ne(space.kind, 'private')))
    .innerJoin(spaceMember, eq(spaceMember.spaceId, mine.spaceId))
    .innerJoin(authUser, eq(authUser.id, spaceMember.userId))
    .where(and(eq(mine.userId, actor.userId), ne(authUser.id, actor.userId), isNull(authUser.blockedAt)));
  return [...new Map([...connected, ...together].map(person => [person.id, person])).values()]
    .map(person => ({ ...person, connected: connected.some(friend => friend.id === person.id) }))
    .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}

/** The chosen contacts. Refuses anyone the person does not know, with the same words as for someone who is not there. */
export async function requireContacts(db: Queryable, actor: Actor, ids: string[]): Promise<Contact[]> {
  if (ids.length === 0) return [];
  const known = await listContacts(db, actor);
  return [...new Set(ids)].map(id => {
    const found = known.find(contact => contact.id === id);
    if (!found) throw new CoreError('missing', 'Person not found.');
    return found;
  });
}

const open = and(eq(accessLink.kind, 'invite'), isNull(accessLink.usedAt), gt(accessLink.expiresAt, sql`now()`));

const INVITE_DAYS = 30;

/** Asks someone with a login to join. They see it in the app, and decide there. */
export async function inviteInApp(
  tx: Transaction,
  actor: Actor,
  userId: string,
  target: { spaceId: string; role: SpaceRole; personId?: string }
): Promise<void> {
  const { spaceId, role, personId } = target;
  const joined = await tx.$count(spaceMember, and(eq(spaceMember.spaceId, spaceId), eq(spaceMember.userId, userId)));
  if (joined > 0) throw new CoreError('conflict', 'This person is already in it.');
  // A new invitation replaces an older one, so there is only ever one to answer.
  await tx
    .update(accessLink)
    .set({ usedAt: new Date() })
    .where(and(open, eq(accessLink.spaceId, spaceId), eq(accessLink.invitedUserId, userId)));
  await tx.insert(accessLink).values({
    kind: 'invite',
    // Never shown to anyone, so this invitation can only be answered in the app.
    tokenHash: sql`encode(sha256(gen_random_uuid()::text::bytea), 'hex')`,
    createdBy: actor.userId,
    spaceId,
    spaceRole: role,
    personId,
    invitedUserId: userId,
    expiresAt: new Date(Date.now() + INVITE_DAYS * 86_400_000),
  });
  const [found] = await tx.select({ name: space.name }).from(space).where(eq(space.id, spaceId));
  await notify(tx, [userId], {
    category: 'people',
    title: `${await nameOf(tx, actor.userId)} invited you to ${found!.name}`,
    link: '/people',
  });
  await audit(tx, actor, { action: 'invite.create', spaceId, subjectId: userId, detail: { role } });
}

/** Invitations waiting for this person's answer. */
export async function listInvitations(db: Queryable, actor: Actor): Promise<Invitation[]> {
  refuseAi(actor);
  const rows = await db
    .select({
      id: accessLink.id,
      spaceName: space.name,
      kind: space.kind,
      role: accessLink.spaceRole,
      invitedBy: authUser.name,
    })
    .from(accessLink)
    .innerJoin(space, eq(space.id, accessLink.spaceId))
    .innerJoin(authUser, eq(authUser.id, accessLink.createdBy))
    .where(and(open, eq(accessLink.invitedUserId, actor.userId)))
    .orderBy(desc(accessLink.createdAt));
  return rows.map(row => ({ ...row, kind: row.kind as Invitation['kind'], role: row.role! }));
}

/** Uses up an invitation. Only the invited person can, and only once. */
export async function takeInvitation(tx: Transaction, actor: Actor, id: string) {
  refuseAi(actor);
  const [link] = await tx
    .update(accessLink)
    .set({ usedAt: new Date() })
    .where(and(open, eq(accessLink.id, id), eq(accessLink.invitedUserId, actor.userId)))
    .returning();
  if (!link) throw new CoreError('missing', 'This invitation is no longer open.');
  return link;
}

export async function declineInvitation(db: Database, actor: Actor, id: string): Promise<void> {
  await db.transaction(async tx => {
    const link = await takeInvitation(tx, actor, id);
    const [target] = await tx.select({ name: space.name }).from(space).where(eq(space.id, link.spaceId!));
    if (link.createdBy) {
      const title = `${await nameOf(tx, actor.userId)} did not join ${target!.name}`;
      await notify(tx, [link.createdBy], { category: 'people', title });
    }
    await audit(tx, actor, { action: 'invite.decline', spaceId: link.spaceId!, subjectId: actor.userId });
  });
}

/** Who was asked to take over which name, so the group can show it. */
export async function invitedPeople(db: Queryable, spaceId: string): Promise<Set<string>> {
  const rows = await db
    .select({ personId: accessLink.personId })
    .from(accessLink)
    .where(and(open, eq(accessLink.spaceId, spaceId)));
  return new Set(rows.flatMap(row => row.personId ?? []));
}
