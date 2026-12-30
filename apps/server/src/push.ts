import { createECDH, hkdfSync } from 'node:crypto';
import { and, asc, eq, gt, isNull, lt, lte, notInArray, or, sql } from 'drizzle-orm';
import { sendNotification } from 'web-push';
import type { Database } from '@/db/client';
import { authSession, authUser, notification, pushDevice, pushOutbox } from '@/db/schema';

const MAX_ATTEMPTS = 6;
const TIMEOUT_MS = 10_000;
const DAY_MS = 24 * 60 * 60_000;
/** Quiet hours, in the person's own timezone. */
const WAKES_AT = 7;
const SLEEPS_AT = 22;
/** Says who sends. The same for every server, so it tells the push service nothing about this one. */
const CONTACT = 'https://github.com/Hemant-Agrawal/RicheButler';

export interface PushKeys {
  publicKey: string;
  privateKey: string;
}

/**
 * The pair of keys this server signs with. It is worked out from APP_SECRET, so there is nothing to store. With another
 * secret everyone is logged out, which removes the devices too.
 */
export function pushKeys(secret: string): PushKeys {
  const privateKey = Buffer.from(hkdfSync('sha256', secret, 'financetracker', 'web push v1', 32));
  const curve = createECDH('prime256v1');
  curve.setPrivateKey(privateKey);
  // Not read back from the curve, which drops leading zeros.
  return { publicKey: curve.getPublicKey('base64url'), privateKey: privateKey.toString('base64url') };
}

export interface PushMessage {
  title: string;
  body: string | null;
  link: string | null;
  unread: number;
}
export interface PushTarget {
  endpoint: string;
  p256dh: string;
  auth: string;
}
/** "gone" means that the browser no longer wants messages at this address. */
export type SendPush = (to: PushTarget, message: PushMessage) => Promise<'sent' | 'gone'>;

export function createPushSender(secret: string): SendPush {
  const vapidDetails = { subject: CONTACT, ...pushKeys(secret) };
  return async ({ endpoint, p256dh, auth }, message) => {
    try {
      // Encrypted for this one browser. The push service sees when something is sent, but not what.
      await sendNotification({ endpoint, keys: { p256dh, auth } }, JSON.stringify(message), {
        vapidDetails,
        TTL: DAY_MS / 1000,
        timeout: TIMEOUT_MS,
      });
      return 'sent';
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) return 'gone';
      throw error;
    }
  };
}

/** Sends what is waiting. Something already read in the app, or older than a day, is dropped instead. */
export async function sendPushes(db: Database, send: SendPush, now = new Date()): Promise<void> {
  await db.delete(pushOutbox).where(lt(pushOutbox.createdAt, new Date(now.getTime() - DAY_MS)));
  const hour = sql`extract(hour from ${now.toISOString()}::timestamptz at time zone ${authUser.timezone})`;
  // Payments come at the hour the person chose, and approvals while they talk to their assistant.
  const isTime = or(
    notInArray(notification.category, ['people', 'backup', 'updates']),
    sql`${hour} >= ${WAKES_AT} and ${hour} < ${SLEEPS_AT}`
  );
  let failed = 0;
  for (let i = 0; i < 50; i++) {
    const found = await db.transaction(async tx => {
      const [next] = await tx
        .select({ push: pushOutbox, device: pushDevice, item: notification })
        .from(pushOutbox)
        .innerJoin(pushDevice, eq(pushDevice.id, pushOutbox.deviceId))
        .innerJoin(authSession, and(eq(authSession.id, pushDevice.sessionId), gt(authSession.expiresAt, now)))
        .innerJoin(notification, eq(notification.id, pushOutbox.notificationId))
        .innerJoin(authUser, eq(authUser.id, notification.userId))
        .where(and(lte(pushOutbox.sendAfter, now), isTime))
        .orderBy(asc(pushOutbox.sendAfter), asc(pushOutbox.id))
        .limit(1)
        .for('update', { of: pushOutbox, skipLocked: true });
      if (!next) return false;
      const { push, device, item } = next;
      const own = eq(pushOutbox.id, push.id);
      if (item.readAt) {
        await tx.delete(pushOutbox).where(own);
        return true;
      }
      try {
        const unread = await tx.$count(
          notification,
          and(eq(notification.userId, item.userId), isNull(notification.readAt))
        );
        const result = await send(device, { title: item.title, body: item.body, link: item.link, unread });
        if (result === 'gone') await tx.delete(pushDevice).where(eq(pushDevice.id, device.id));
        else await tx.delete(pushOutbox).where(own);
      } catch {
        failed++;
        const attempts = push.attempts + 1;
        if (attempts >= MAX_ATTEMPTS) await tx.delete(pushOutbox).where(own);
        else {
          const sendAfter = new Date(now.getTime() + 2 ** attempts * 60_000);
          await tx.update(pushOutbox).set({ attempts, sendAfter }).where(own);
        }
      }
      return true;
    });
    if (!found) break;
  }
  // Shown to admins under background work.
  if (failed > 0) throw new Error(`${failed} phone notifications could not be sent`);
}
