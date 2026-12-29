import type { PushDevice } from '@richebutler/contract';
import { and, eq, or } from 'drizzle-orm';
import { type Actor, refuseAi } from '@/core/actor';
import { CoreError } from '@/core/errors';
import type { Database, Queryable } from '@/db/client';
import { authSession, pushDevice } from '@/db/schema';

/**
 * The services browsers use to wake a phone. The browser names the address, and this server then calls it. Without this
 * list, anyone with a login could make the server call other computers in its own network.
 */
const SERVICES = [
  /^fcm\.googleapis\.com$/,
  /^([\w-]+\.)*push\.apple\.com$/,
  /^([\w-]+\.)*push\.services\.mozilla\.com$/,
  /^([\w-]+\.)*notify\.windows\.com$/,
];

export function isPushService(address: string): boolean {
  if (!URL.canParse(address)) return false;
  const { protocol, hostname, port, username, password } = new URL(address);
  if (protocol !== 'https:' || port || username || password) return false;
  return SERVICES.some(service => service.test(hostname));
}

/** Belongs to one login on one device, so logging out or ending that login also ends its notifications. */
export async function addPushDevice(
  db: Database,
  actor: Actor,
  sessionId: string,
  { endpoint, p256dh, auth }: PushDevice
): Promise<void> {
  refuseAi(actor);
  if (!isPushService(endpoint)) {
    throw new CoreError('invalid', 'This browser uses a notification service that is not supported.');
  }
  await db.transaction(async tx => {
    // Two open tabs report the same browser at the same moment, so one waits for the other.
    const [session] = await tx
      .select({ id: authSession.id })
      .from(authSession)
      .where(and(eq(authSession.id, sessionId), eq(authSession.userId, actor.userId)))
      .for('update');
    if (!session) throw new CoreError('missing', 'This login has ended. Log in again.');
    // The same browser again, maybe with a new address, or with another person who logged in on it.
    await tx.delete(pushDevice).where(or(eq(pushDevice.sessionId, sessionId), eq(pushDevice.endpoint, endpoint)));
    await tx.insert(pushDevice).values({ userId: actor.userId, sessionId, endpoint, p256dh, auth });
  });
}

export async function removePushDevice(db: Queryable, actor: Actor, sessionId: string): Promise<void> {
  refuseAi(actor);
  await db.delete(pushDevice).where(and(eq(pushDevice.sessionId, sessionId), eq(pushDevice.userId, actor.userId)));
}
