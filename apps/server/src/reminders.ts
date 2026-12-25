import type { Day, DueItem, ReminderSettings } from '@financetracker/contract';
import { and, eq, isNull, sql } from 'drizzle-orm';
import { type Actor, refuseAi } from '@/core/actor';
import { openPayments } from '@/core/bills';
import { CoreError } from '@/core/errors';
import { readFeatures } from '@/core/features';
import { notify } from '@/core/notifications';
import { addDays, daysBetween, isTimezone, localTime } from '@/core/schedule';
import type { Database, Queryable } from '@/db/client';
import { authUser, bill, billReminder, spaceMember } from '@/db/schema';
import { queueEmail } from '@/outbox';

export async function setReminderSettings(db: Queryable, actor: Actor, settings: ReminderSettings): Promise<void> {
  refuseAi(actor);
  if (!isTimezone(settings.timezone)) throw new CoreError('invalid', 'Unknown timezone.');
  await db
    .update(authUser)
    .set({
      timezone: settings.timezone,
      reminderHour: settings.hour,
      reminderEmail: settings.email,
      reminderAmounts: settings.showAmounts,
    })
    .where(eq(authUser.id, actor.userId));
}

/**
 * Names the reminder a payment is due for today: once ahead of time, once on the day, then once a week while late.
 * Because it stays the same until the next one, a day when the server was off does not lose a reminder.
 */
export function stageOf(dueDate: Day, today: Day, remindDaysBefore: number): string | null {
  const days = daysBetween(today, dueDate);
  if (days > remindDaysBefore) return null;
  if (days > 0) return `${dueDate}:before`;
  if (days === 0) return `${dueDate}:today`;
  return `${dueDate}:late${Math.floor((-days - 1) / 7)}`;
}

function describe(item: DueItem, today: Day): string {
  const days = daysBetween(today, item.dueDate);
  if (days === 0) return `${item.name} is due today`;
  if (days === 1) return `${item.name} is due tomorrow`;
  if (days > 1) return `${item.name} is due in ${days} days`;
  return `${item.name} is ${-days} ${days === -1 ? 'day' : 'days'} late`;
}

const rupees = (paise: number) =>
  `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(paise / 100)}`;

interface Options {
  appUrl: string;
  /** Whether the server can send email at all. */
  emailReady: boolean;
  now?: Date;
}

/** Sends each person one summary a day, at their own hour. Nothing due means no message. */
export async function sendReminders(db: Database, options: Options): Promise<void> {
  if (!(await readFeatures(db)).bills) return;
  const people = await db.select({ id: authUser.id }).from(authUser).where(isNull(authUser.blockedAt));
  let failed = 0;
  for (const { id } of people) {
    try {
      await remind(db, id, options);
    } catch (error) {
      // One person's problem must not keep the others from being reminded.
      console.error('A reminder could not be prepared:', (error as Error).message.split('\n')[0]);
      failed++;
    }
  }
  if (failed > 0) throw new Error(`Reminders for ${failed} people could not be prepared`);
}

async function remind(db: Database, userId: string, { appUrl, emailReady, now = new Date() }: Options): Promise<void> {
  await db.transaction(async tx => {
    const [user] = await tx.select().from(authUser).where(eq(authUser.id, userId)).for('update', { skipLocked: true });
    if (!user) return;
    const { day: today, hour } = localTime(now, user.timezone);
    if (hour < user.reminderHour || user.lastSummaryOn === today) return;
    await tx.update(authUser).set({ lastSummaryOn: today }).where(eq(authUser.id, userId));
    if (user.mutedNotifications.includes('bills')) return;

    // Bills this person looks after: their own, and unassigned ones in spaces they own.
    const mine = await tx
      .select({ id: bill.id, remindDaysBefore: bill.remindDaysBefore, stage: billReminder.stage })
      .from(bill)
      .innerJoin(spaceMember, and(eq(spaceMember.spaceId, bill.spaceId), eq(spaceMember.userId, userId)))
      .leftJoin(billReminder, and(eq(billReminder.billId, bill.id), eq(billReminder.userId, userId)))
      .where(
        and(
          isNull(bill.archivedAt),
          sql`(${bill.responsibleId} = ${userId} or (${bill.responsibleId} is null and ${spaceMember.role} = 'owner'))`
        )
      );
    if (mine.length === 0) return;
    const furthest = Math.max(...mine.map(item => item.remindDaysBefore));
    const payments = await openPayments(tx, { userId, via: 'app' }, 'all', addDays(today, furthest));

    const items: DueItem[] = [];
    for (const payment of payments.filter(item => item.isNext)) {
      const watched = mine.find(item => item.id === payment.billId);
      const stage = watched && stageOf(payment.dueDate, today, watched.remindDaysBefore);
      if (!stage || stage === watched.stage) continue;
      items.push(payment);
      await tx
        .insert(billReminder)
        .values({ billId: payment.billId, userId, stage })
        .onConflictDoUpdate({ target: [billReminder.billId, billReminder.userId], set: { stage } });
    }
    if (items.length === 0) return;

    const title = items.length === 1 ? describe(items[0]!, today) : `${items.length} payments need you`;
    const warn = (item: DueItem) => (item.shortBy > 0 ? `${item.account} may not have enough` : null);
    const lines = items.map(item => [items.length > 1 && describe(item, today), warn(item)].filter(Boolean).join('. '));
    const body = lines
      .filter(Boolean)
      .map(line => `${line}.`)
      .join(' ');
    await notify(tx, [userId], {
      category: 'bills',
      title,
      ...(body && { body }),
      link: '/bills',
      onceKey: `bills:${today}`,
    });

    if (!emailReady || !user.reminderEmail) return;
    const list = items.map(item => {
      const amount = user.reminderAmounts ? `, ${rupees(item.amount)}` : '';
      const short = warn(item);
      return `- ${describe(item, today)}${amount}${short ? `. ${short}` : ''}`;
    });
    const link = new URL('/bills', appUrl).href;
    const settings = new URL('/settings', appUrl).href;
    await queueEmail(tx, {
      to: user.email,
      subject: title,
      text: `${list.join('\n')}\n\nMark them as paid: ${link}\nChange or stop these emails: ${settings}\n`,
    });
  });
}
