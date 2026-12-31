import type { CreatedLink, SpaceRole } from '@richebutler/contract';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { createInvite, createResetLink, insertLink, INVITE_DAYS, RESET_HOURS } from '@/core/access';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { isServerAdmin } from '@/core/admin';
import { CoreError } from '@/core/errors';
import { nameOf } from '@/core/notifications';
import type { Database } from '@/db/client';
import { accessLink, authUser, space } from '@/db/schema';
import type { Email, SendEmail } from '@/email';

// These emails hold a link that opens a login. They are sent at once and not through the outbox, because that would
// keep the link readable in the database, where otherwise only its hash is.

/** Each login gets at most this many links an hour from the sign-in page, so nobody can flood a mailbox. */
const RESETS_PER_HOUR = 3;

/** False when it did not work. The link is still good, so it can be handed over in another way. */
async function trySending(sendEmail: SendEmail, email: Email): Promise<boolean> {
  try {
    await sendEmail(email);
    return true;
  } catch (error) {
    // Never the email itself, because it holds the link.
    console.error('An email with a link failed:', (error as { code?: string }).code ?? 'unknown reason');
    return false;
  }
}

const resetEmail = (to: string, reason: string, url: string): Email => ({
  to: [to],
  subject: 'Choose a new RicheButler password',
  text: `${reason}\n\nChoose a new password here:\n${url}\n\nThe link works once, for ${RESET_HOURS} hours. If you did not expect this, ignore this email. Your password stays the same.\n`,
});

/** Makes an invite and, when an address is given, sends it there. Only admins may have the server write to strangers. */
export async function sendInvite(
  db: Database,
  actor: Actor,
  appUrl: string,
  sendEmail: SendEmail | null,
  { target, email }: { target?: { spaceId: string; role: SpaceRole; personId?: string }; email?: string }
): Promise<CreatedLink> {
  if (!email) return createInvite(db, actor, appUrl, target);
  refuseAi(actor);
  if (!(await isServerAdmin(db, actor))) {
    throw new CoreError('forbidden', 'Only server admins can send invites by email.');
  }
  if (!sendEmail) throw new CoreError('invalid', 'Email is not set up. Add SMTP_URL and SMTP_FROM on the server.');
  const link = await createInvite(db, actor, appUrl, target);
  const [joining] = target ? await db.select({ name: space.name }).from(space).where(eq(space.id, target.spaceId)) : [];
  const title = `${await nameOf(db, actor.userId)} invited you to ${joining ? `${joining.name} in RicheButler` : 'RicheButler'}`;
  const text = `${title}, a money manager on their own server.\n\nJoin here:\n${link.url}\n\nThe link works once, for ${INVITE_DAYS} days. If you do not know who this is from, ignore this email.\n`;
  return { ...link, emailed: await trySending(sendEmail, { to: [email], subject: title, text }) };
}

/** A reset link made by an admin. It also goes to the person by email, when that is set up and they are not blocked. */
export async function sendResetLink(
  db: Database,
  actor: Actor,
  appUrl: string,
  sendEmail: SendEmail | null,
  email: string
): Promise<CreatedLink> {
  const link = await createResetLink(db, actor, appUrl, email);
  if (!sendEmail) return link;
  const [person] = await db
    .select({ email: authUser.email })
    .from(authUser)
    .where(and(eq(authUser.email, email.trim().toLowerCase()), isNull(authUser.blockedAt)));
  if (!person) return link;
  const reason = `${await nameOf(db, actor.userId)} made a link for you to choose a new RicheButler password.`;
  return { ...link, emailed: await trySending(sendEmail, resetEmail(person.email, reason, link.url)) };
}

/**
 * Someone at the sign-in page forgot their password. Says nothing about whether the email has a login, not even by an
 * error. Whoever calls this must answer without waiting for it, because the time it takes would tell.
 */
export async function requestReset(db: Database, appUrl: string, sendEmail: SendEmail, email: string): Promise<void> {
  const made = await db.transaction(async tx => {
    // Locked, so requests at the same time cannot get past the limit.
    const [user] = await tx
      .select({ id: authUser.id, email: authUser.email })
      .from(authUser)
      .where(and(eq(authUser.email, email.trim().toLowerCase()), isNull(authUser.blockedAt)))
      .for('update');
    if (!user) return null;
    const own = and(eq(accessLink.kind, 'reset'), eq(accessLink.userId, user.id), eq(accessLink.createdBy, user.id));
    const recent = await tx.$count(accessLink, and(own, gt(accessLink.createdAt, new Date(Date.now() - 3_600_000))));
    if (recent >= RESETS_PER_HOUR) return null;
    const link = await insertLink(tx, appUrl, RESET_HOURS, { kind: 'reset', createdBy: user.id, userId: user.id });
    await audit(tx, { userId: user.id, via: 'app' }, { action: 'reset.ask', subjectId: user.id });
    return { to: user.email, url: link.url };
  });
  if (!made) return;
  const reason = 'Someone asked for a new password for your RicheButler login.';
  await trySending(sendEmail, resetEmail(made.to, reason, made.url));
}
