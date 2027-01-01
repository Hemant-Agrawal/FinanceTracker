import type { Day, DueItem, ReminderSettings } from '@richebutler/contract';
import { and, eq, isNull, lte, notInArray, sql } from 'drizzle-orm';
import { type Actor, refuseAi } from '@/core/actor';
import { LOAN_KINDS } from '@/core/asset-kinds';
import { listBudgets } from '@/core/budgets';
import { openPayments } from '@/core/bills';
import { writeEmail } from '@/core/email-templates';
import { CoreError } from '@/core/errors';
import { readFeatures } from '@/core/features';
import { notify } from '@/core/notifications';
import { expiringPoints } from '@/core/rewards';
import { addDays, daysBetween, isTimezone, localTime } from '@/core/schedule';
import type { Database, Queryable, Transaction } from '@/db/client';
import { asset, authUser, bill, billReminder, ledgerAccount, rewardPlan, spaceMember } from '@/db/schema';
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
  const features = await readFeatures(db);
  if (!features.bills && !features.investments && !features.budgets && !features.rewards) return;
  const people = await db.select({ id: authUser.id }).from(authUser).where(isNull(authUser.blockedAt));
  let failed = 0;
  for (const { id } of people) {
    try {
      await remind(db, id, options, features);
    } catch (error) {
      // One person's problem must not keep the others from being reminded.
      console.error('A reminder could not be prepared:', (error as Error).message.split('\n')[0]);
      failed++;
    }
  }
  if (failed > 0) throw new Error(`Reminders for ${failed} people could not be prepared`);
}

async function remind(
  db: Database,
  userId: string,
  options: Options,
  features: Record<'bills' | 'investments' | 'budgets' | 'rewards', boolean>
): Promise<void> {
  const { appUrl, emailReady, now = new Date() } = options;
  await db.transaction(async tx => {
    const [user] = await tx.select().from(authUser).where(eq(authUser.id, userId)).for('update', { skipLocked: true });
    if (!user) return;
    const { day: today, hour } = localTime(now, user.timezone);
    if (hour < user.reminderHour || user.lastSummaryOn === today) return;
    // Each of these is sent only once, so it is safe to come by here again.
    if (features.investments && !user.mutedNotifications.includes('bills')) {
      await remindOfMaturity(tx, user, today, options);
    }
    if (features.budgets && !user.mutedNotifications.includes('bills')) await warnOfBudgets(tx, userId, today);
    if (features.rewards && !user.mutedNotifications.includes('bills')) await remindOfPoints(tx, user, today, options);
    // The day stays open, so that bills are still summed up when they are turned on again today.
    if (!features.bills) return;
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
    for (const payment of payments.filter(item => item.isNext && item.kind !== 'income')) {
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
    const words = await writeEmail(tx, 'reminder', { title, list: list.join('\n'), link, settings });
    await queueEmail(tx, { to: user.email, ...words });
  });
}

/** Once when a budget is nearly used, and once when it is passed. Every month starts again. */
async function warnOfBudgets(tx: Transaction, userId: string, today: Day): Promise<void> {
  const month = today.slice(0, 7);
  for (const item of await listBudgets(tx, { userId, via: 'app' }, 'all', today)) {
    const room = item.amount + item.carried;
    const used = room > 0 ? item.spent / room : item.spent > 0 ? Infinity : 0;
    if (used < 0.8) continue;
    const what = `${item.category ?? 'Spending'}${item.isShared ? ` in ${item.spaceName}` : ''}`;
    await notify(tx, [userId], {
      category: 'bills',
      title: used > 1 ? `${what} is over budget this month` : `${what} is close to its budget`,
      link: '/budgets',
      onceKey: `budget:${item.id}:${month}:${used > 1 ? 'over' : 'close'}`,
    });
  }
}

const POINTS_DAYS = 30;

/** Tells owners once, a month before points of a card expire. */
async function remindOfPoints(
  tx: Transaction,
  user: typeof authUser.$inferSelect,
  today: Day,
  { appUrl, emailReady }: Options
): Promise<void> {
  const cards = await tx
    .select({ id: ledgerAccount.id, name: ledgerAccount.name })
    .from(rewardPlan)
    .innerJoin(ledgerAccount, eq(ledgerAccount.id, rewardPlan.accountId))
    .innerJoin(
      spaceMember,
      and(
        eq(spaceMember.spaceId, ledgerAccount.spaceId),
        eq(spaceMember.userId, user.id),
        eq(spaceMember.role, 'owner')
      )
    )
    .where(eq(rewardPlan.kind, 'points'));
  const lines: string[] = [];
  const ids = cards.map(card => card.id);
  for (const { accountId, on } of await expiringPoints(tx, ids, today, addDays(today, POINTS_DAYS))) {
    const title = `Points of ${cards.find(card => card.id === accountId)!.name} expire on ${on}`;
    const added = await notify(tx, [user.id], {
      category: 'bills',
      title,
      body: 'Use them before that day, and mark them as used here.',
      link: '/cards',
      onceKey: `points:${accountId}:${on}`,
    });
    if (added > 0) lines.push(title);
  }
  if (lines.length === 0 || !emailReady || !user.reminderEmail) return;
  await queueEmail(tx, {
    to: user.email,
    subject: lines.length === 1 ? lines[0]! : 'Points of your cards expire soon',
    text: `${lines.map(line => `- ${line}`).join('\n')}\n\nSee them: ${new URL('/rewards', appUrl).href}\nChange or stop these emails: ${new URL('/settings', appUrl).href}\n`,
  });
}

const MATURITY_DAYS = 7;

/** Tells owners a week before a deposit matures, on the day, and then once a week until it is closed. */
async function remindOfMaturity(
  tx: Transaction,
  user: typeof authUser.$inferSelect,
  today: Day,
  { appUrl, emailReady }: Options
): Promise<void> {
  const maturing = await tx
    .select({ id: asset.accountId, name: ledgerAccount.name, maturesOn: asset.maturesOn })
    .from(asset)
    .innerJoin(ledgerAccount, eq(ledgerAccount.id, asset.accountId))
    .innerJoin(
      spaceMember,
      and(
        eq(spaceMember.spaceId, ledgerAccount.spaceId),
        eq(spaceMember.userId, user.id),
        eq(spaceMember.role, 'owner')
      )
    )
    .where(
      and(
        isNull(asset.closedOn),
        // A loan that ends pays nothing out.
        notInArray(asset.kind, LOAN_KINDS),
        lte(asset.maturesOn, addDays(today, MATURITY_DAYS))
      )
    );
  const lines: string[] = [];
  for (const { id, name, maturesOn } of maturing) {
    const days = daysBetween(today, maturesOn!);
    let title = `${name} matured on ${maturesOn}`;
    if (days === 0) title = `${name} matures today`;
    else if (days > 0) title = `${name} matures in ${days} ${days === 1 ? 'day' : 'days'}`;
    const added = await notify(tx, [user.id], {
      category: 'bills',
      title,
      body: 'Mark it as closed when the money is back, or change its date if you renewed it.',
      link: '/investments',
      onceKey: `asset:${id}:${stageOf(maturesOn!, today, MATURITY_DAYS)}`,
    });
    if (added > 0) lines.push(title);
  }
  if (lines.length === 0 || !emailReady || !user.reminderEmail) return;
  const link = new URL('/investments', appUrl).href;
  const settings = new URL('/settings', appUrl).href;
  await queueEmail(tx, {
    to: user.email,
    subject: lines.length === 1 ? lines[0]! : `${lines.length} investments mature`,
    text: `${lines.map(line => `- ${line}`).join('\n')}\n\nSee them: ${link}\nChange or stop these emails: ${settings}\n`,
  });
}
