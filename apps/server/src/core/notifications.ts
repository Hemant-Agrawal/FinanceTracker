import type { Notification, NotificationCategory, Page } from '@richebutler/contract';
import { and, desc, eq, inArray, isNull, not, sql } from 'drizzle-orm';
import { type Actor, refuseAi } from '@/core/actor';
import { CoreError } from '@/core/errors';
import type { Queryable } from '@/db/client';
import { authUser, notification, pushDevice, pushOutbox } from '@/db/schema';

/** These protect the login and the data, so they cannot be turned off. */
const ALWAYS_ON: NotificationCategory[] = ['security', 'backup'];

export interface NewNotification {
  category: NotificationCategory;
  /** Never put amounts or secrets here. Notifications show up in front of other people. */
  title: string;
  body?: string;
  link?: string;
  /** A second notification with the same key for the same person is ignored. */
  onceKey?: string;
}

export async function nameOf(db: Queryable, userId: string): Promise<string> {
  const [user] = await db.select({ name: authUser.name }).from(authUser).where(eq(authUser.id, userId));
  return user?.name ?? 'Someone';
}

/**
 * Call inside the same database transaction as the event, so one is never saved without the other. Returns how many
 * people really got it.
 */
export async function notify(db: Queryable, userIds: string[], item: NewNotification): Promise<number> {
  if (userIds.length === 0) return 0;
  const wanted = ALWAYS_ON.includes(item.category)
    ? undefined
    : not(sql`${item.category} = any(${authUser.mutedNotifications})`);
  const people = await db
    .select({ id: authUser.id })
    .from(authUser)
    .where(and(inArray(authUser.id, userIds), wanted));
  if (people.length === 0) return 0;
  const added = await db
    .insert(notification)
    .values(people.map(person => ({ ...item, userId: person.id })))
    .onConflictDoNothing({ target: [notification.userId, notification.onceKey] })
    .returning({ id: notification.id, userId: notification.userId });
  if (added.length === 0) return 0;
  const devices = await db
    .select({ id: pushDevice.id, userId: pushDevice.userId })
    .from(pushDevice)
    .where(
      inArray(
        pushDevice.userId,
        added.map(row => row.userId)
      )
    );
  // A job sends these soon after, so a slow push service never holds up what happened here.
  const pushes = devices.flatMap(device =>
    added.filter(row => row.userId === device.userId).map(row => ({ notificationId: row.id, deviceId: device.id }))
  );
  if (pushes.length > 0) await db.insert(pushOutbox).values(pushes);
  return added.length;
}

export interface NotificationQuery {
  unreadOnly: boolean;
  page: number;
  pageSize: number;
}

export async function listNotifications(
  db: Queryable,
  actor: Actor,
  query: NotificationQuery
): Promise<Page<Notification>> {
  const matches = and(
    eq(notification.userId, actor.userId),
    query.unreadOnly ? isNull(notification.readAt) : undefined
  );
  const total = await db.$count(notification, matches);
  const pageCount = Math.max(1, Math.ceil(total / query.pageSize));
  const page = Math.min(query.page, pageCount);
  const rows = await db
    .select()
    .from(notification)
    .where(matches)
    .orderBy(desc(notification.createdAt), desc(notification.id))
    .limit(query.pageSize)
    .offset((page - 1) * query.pageSize);
  return {
    rows: rows.map(row => ({
      id: row.id,
      category: row.category,
      title: row.title,
      body: row.body,
      link: row.link,
      createdAt: row.createdAt.toISOString(),
      read: row.readAt !== null,
    })),
    total,
    page,
    pageCount,
  };
}

export function countUnread(db: Queryable, actor: Actor): Promise<number> {
  return db.$count(notification, and(eq(notification.userId, actor.userId), isNull(notification.readAt)));
}

/** Marks one as read or unread, or all of them as read when no id is given. */
export async function setRead(db: Queryable, actor: Actor, read: boolean, id?: string): Promise<void> {
  refuseAi(actor);
  const own = eq(notification.userId, actor.userId);
  const changed = await db
    .update(notification)
    .set({ readAt: read ? new Date() : null })
    .where(id ? and(own, eq(notification.id, id)) : and(own, isNull(notification.readAt)))
    .returning({ id: notification.id });
  if (id && changed.length === 0) throw new CoreError('missing', 'Notification not found.');
}

export async function setMuted(db: Queryable, actor: Actor, muted: NotificationCategory[]): Promise<void> {
  refuseAi(actor);
  if (muted.some(category => ALWAYS_ON.includes(category))) {
    throw new CoreError('invalid', 'Security and backup notifications cannot be turned off.');
  }
  await db
    .update(authUser)
    .set({ mutedNotifications: [...new Set(muted)] })
    .where(eq(authUser.id, actor.userId));
}
