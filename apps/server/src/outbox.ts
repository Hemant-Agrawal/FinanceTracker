import { asc, eq, lte } from 'drizzle-orm';
import type { Database, Queryable } from '@/db/client';
import { emailOutbox } from '@/db/schema';
import type { SendEmail } from '@/email';

const MAX_ATTEMPTS = 8;

/** Saves an email in the same database transaction as the event it is about. A job sends it soon after. */
export async function queueEmail(db: Queryable, email: { to: string; subject: string; text: string }): Promise<void> {
  await db.insert(emailOutbox).values(email);
}

/** Sends what is waiting. A failed email is tried again later, with longer and longer pauses, for about 4 hours. */
export async function sendQueued(db: Database, sendEmail: SendEmail | null, now = new Date()): Promise<void> {
  if (!sendEmail) return;
  let failed = 0;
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
      } catch {
        failed++;
        const attempts = email.attempts + 1;
        if (attempts >= MAX_ATTEMPTS) await tx.delete(emailOutbox).where(own);
        else {
          const sendAfter = new Date(now.getTime() + 2 ** attempts * 60_000);
          await tx.update(emailOutbox).set({ attempts, sendAfter }).where(own);
        }
      }
      return true;
    });
    if (!found) break;
  }
  // Shown to admins under background work.
  if (failed > 0) throw new Error(`${failed} emails could not be sent`);
}
