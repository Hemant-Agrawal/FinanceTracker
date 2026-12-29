import type { ConnectionRequest } from '@richebutler/contract';
import { and, desc, eq, or } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { CoreError } from '@/core/errors';
import { endTrust } from '@/core/handover';
import { nameOf, notify } from '@/core/notifications';
import type { Database, Queryable } from '@/db/client';
import { authUser, connection, connectionRequest } from '@/db/schema';

const MAX_OPEN = 20;

const emailOf = async (db: Queryable, userId: string) =>
  (await db.select({ email: authUser.email }).from(authUser).where(eq(authUser.id, userId)))[0]!.email;

/**
 * Asks someone to connect, by email. The answer is the same whether or not that email has a login, so nobody can find out
 * who uses this server. A request also reaches someone whose login is made later.
 */
export async function askToConnect(db: Database, actor: Actor, email: string): Promise<void> {
  refuseAi(actor);
  const address = email.trim().toLowerCase();
  await db.transaction(async tx => {
    // One at a time for each person, so the limit holds.
    await tx.select({ id: authUser.id }).from(authUser).where(eq(authUser.id, actor.userId)).for('update');
    if (address === (await emailOf(tx, actor.userId))) throw new CoreError('invalid', 'That is your own email.');
    if ((await tx.$count(connectionRequest, eq(connectionRequest.fromId, actor.userId))) >= MAX_OPEN) {
      throw new CoreError('conflict', `You have ${MAX_OPEN} open requests. Take one back first.`);
    }
    const added = await tx
      .insert(connectionRequest)
      .values({ fromId: actor.userId, email: address })
      .onConflictDoNothing()
      .returning({ id: connectionRequest.id });
    if (added.length === 0) return;
    await audit(tx, actor, { action: 'connection.ask', subjectId: added[0]!.id });
    const [person] = await tx.select({ id: authUser.id }).from(authUser).where(eq(authUser.email, address));
    if (!person) return;
    await notify(tx, [person.id], {
      category: 'people',
      title: `${await nameOf(tx, actor.userId)} wants to connect with you`,
      link: '/people',
    });
  });
}

/** Requests from and to this person. An own request looks the same for every email. */
export async function listConnectionRequests(db: Queryable, actor: Actor): Promise<ConnectionRequest[]> {
  refuseAi(actor);
  const email = await emailOf(db, actor.userId);
  const rows = await db
    .select({ request: connectionRequest, name: authUser.name, from: authUser.email })
    .from(connectionRequest)
    .innerJoin(authUser, eq(authUser.id, connectionRequest.fromId))
    .where(or(eq(connectionRequest.fromId, actor.userId), eq(connectionRequest.email, email)))
    .orderBy(desc(connectionRequest.createdAt));
  return rows.map(({ request, name, from }) => {
    const isMine = request.fromId === actor.userId;
    return { id: request.id, isMine, name: isMine ? null : name, email: isMine ? request.email : from };
  });
}

export async function answerConnection(db: Database, actor: Actor, id: string, accept: boolean): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    const email = await emailOf(tx, actor.userId);
    const [request] = await tx
      .delete(connectionRequest)
      .where(and(eq(connectionRequest.id, id), eq(connectionRequest.email, email)))
      .returning();
    if (!request) throw new CoreError('missing', 'This request is no longer open.');
    await audit(tx, actor, { action: accept ? 'connection.accept' : 'connection.decline', subjectId: request.fromId });
    if (!accept) return;
    await tx
      .insert(connection)
      .values([
        { userId: actor.userId, friendId: request.fromId },
        { userId: request.fromId, friendId: actor.userId },
      ])
      .onConflictDoNothing();
    // Both may have asked each other.
    await tx
      .delete(connectionRequest)
      .where(
        and(eq(connectionRequest.fromId, actor.userId), eq(connectionRequest.email, await emailOf(tx, request.fromId)))
      );
    await notify(tx, [request.fromId], {
      category: 'people',
      title: `You and ${await nameOf(tx, actor.userId)} are connected`,
      link: '/people',
    });
  });
}

export async function takeBackRequest(db: Database, actor: Actor, id: string): Promise<void> {
  refuseAi(actor);
  const removed = await db
    .delete(connectionRequest)
    .where(and(eq(connectionRequest.id, id), eq(connectionRequest.fromId, actor.userId)))
    .returning({ id: connectionRequest.id });
  if (removed.length === 0) throw new CoreError('missing', 'This request is no longer open.');
}

/** Ends a connection for both. Spaces and groups they share stay as they are. */
export async function disconnect(db: Database, actor: Actor, friendId: string): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    const removed = await tx
      .delete(connection)
      .where(
        or(
          and(eq(connection.userId, actor.userId), eq(connection.friendId, friendId)),
          and(eq(connection.userId, friendId), eq(connection.friendId, actor.userId))
        )
      )
      .returning({ userId: connection.userId });
    if (removed.length === 0) throw new CoreError('missing', 'You are not connected.');
    await endTrust(tx, actor.userId, friendId);
    await audit(tx, actor, { action: 'connection.end', subjectId: friendId });
  });
}
