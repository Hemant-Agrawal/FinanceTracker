import { and, asc, eq, gte, lte, sql, type SQL } from 'drizzle-orm';
import type { Database, Queryable } from '@/db/client';
import { emailOutbox } from '@/db/schema';
import { isServerProblem, type SendEmail } from '@/email';

const MAX_ATTEMPTS = 8;

/** Saves an email in the same database transaction as the event it is about. A job sends it soon after. */
export async function queueEmail(db: Queryable, email: { to: string; subject: string; text: string }): Promise<void> {
  await db.insert(emailOutbox).values(email);
}

/** Counts a failed try for everything that is due, or only for `which`. After the last try, an email is given up. */
async function postpone(db: Queryable, now: Date, which?: SQL): Promise<void> {
  const due = and(lte(emailOutbox.sendAfter, now), which);
  await db.delete(emailOutbox).where(and(due, gte(emailOutbox.attempts, MAX_ATTEMPTS - 1)));
  await db
    .update(emailOutbox)
    .set({
      attempts: sql`${emailOutbox.attempts} + 1`,
      sendAfter: sql`${now.toISOString()}::timestamptz + interval '1 minute' * power(2, ${emailOutbox.attempts} + 1)`,
    })
    .where(due);
}

/** Sends what is waiting. A failed email is tried again later, with longer and longer pauses, for about 4 hours. */
export async function sendQueued(db: Database, sendEmail: SendEmail | null, now = new Date()): Promise<void> {
  if (!sendEmail) return;
  let failed = 0;
  let isDown = false;
  for (let i = 0; i < 50; i++) {
    const found = await db.transaction(async tx => {
      const [email] = await tx
        .select()
        .from(emailOutbox)
        .where(lte(emailOutbox.sendAfter, now))
        .orderBy(asc(emailOutbox.sendAfter), asc(emailOutbox.id))
        .limit(1)
        .for('update', { skipLocked: true });
      if (!email) return false;
      const own = eq(emailOutbox.id, email.id);
      try {
        await sendEmail({ to: [email.to], subject: email.subject, text: email.text });
        await tx.delete(emailOutbox).where(own);
      } catch (error) {
        failed++;
        isDown = isServerProblem(error);
        await postpone(tx, now, own);
      }
      return true;
    });
    if (!found) break;
    if (isDown) {
      // Trying each of the others would only wait again and again. They get their next try together with this one.
      await postpone(db, now);
      break;
    }
  }
  // Shown to admins under background work.
  if (failed > 0) throw new Error(`${failed} emails could not be sent`);
}
