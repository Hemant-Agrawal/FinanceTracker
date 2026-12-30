import { createHash, randomBytes } from 'node:crypto';
import type { CreatedLink, LinkInfo, SpaceRole } from '@richebutler/contract';
import { and, eq, gt, isNull, sql } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { isServerAdmin, requireAdmin } from '@/core/admin';
import { inviteInApp, requireContacts, takeInvitation } from '@/core/invitations';
import { nameOf, notify } from '@/core/notifications';
import { CoreError } from '@/core/errors';
import { addMember, openSpace, ownersOf, requireRole } from '@/core/spaces';
import { joinSplitting } from '@/core/splitting';
import type { Database, Queryable, Transaction } from '@/db/client';
import { newId } from '@/db/ids';
import {
  accessLink,
  authAccount,
  authPasskey,
  authSession,
  authTwoFactor,
  authUser,
  authVerification,
  space,
  splitPerson,
  ledgerAccount,
} from '@/db/schema';

/** Turns a password into a stored hash. Supplied by the login library, so there is only one method in use. */
export type HashPassword = (password: string) => Promise<string>;

export interface NewUser {
  name: string;
  email: string;
  password: string;
}

const SETUP_LOCK = 7_264_902;
export const INVITE_DAYS = 7;
export const RESET_HOURS = 2;

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export async function needsSetup(db: Queryable): Promise<boolean> {
  const [first] = await db.select({ id: authUser.id }).from(authUser).limit(1);
  return !first;
}

/** Whoever opens a new server first runs it. After that, there is only an invite. */
export async function createFirstAdmin(db: Database, user: NewUser, hash: HashPassword): Promise<void> {
  const refuseSecond = async (on: Queryable) => {
    if (!(await needsSetup(on))) throw new CoreError('conflict', 'This server is already set up. Log in instead.');
  };
  // Asked first, because hashing is slow on purpose, and anyone may send this.
  await refuseSecond(db);
  const password = await hash(user.password);
  await db.transaction(async tx => {
    // Two people submitting at once must not both become admin.
    await tx.execute(sql`SELECT pg_advisory_xact_lock(${SETUP_LOCK})`);
    await refuseSecond(tx);
    const userId = await insertUser(tx, user, password, 'admin');
    await audit(tx, { userId, via: 'app' }, { action: 'server.setup', subjectId: userId });
  });
}

async function insertUser(
  tx: Transaction,
  user: NewUser,
  passwordHash: string,
  role: 'admin' | 'member',
  mustChangePassword = false
): Promise<string> {
  const id = newId();
  const added = await tx
    .insert(authUser)
    .values({ id, name: user.name, email: user.email.toLowerCase(), role, mustChangePassword })
    .onConflictDoNothing({ target: authUser.email })
    .returning({ id: authUser.id });
  if (added.length === 0) {
    throw new CoreError('conflict', 'This email already has a login. Log in first, then open the invite again.');
  }
  await tx
    .insert(authAccount)
    .values({ id: newId(), userId: id, accountId: id, providerId: 'credential', password: passwordHash });
  const spaceId = await openSpace(tx, id, 'private', 'Private');
  // Everyone has a wallet, so it is there from the start.
  await tx.insert(ledgerAccount).values({ spaceId, name: 'Cash', kind: 'cash' });
  return id;
}

/**
 * An admin makes a login for someone, with a password that only works once. It is shown to the admin a single time, and
 * the person has to choose their own before they can do anything else.
 */
export async function createLogin(
  db: Database,
  actor: Actor,
  person: { name: string; email: string },
  hash: HashPassword
): Promise<{ password: string }> {
  await requireAdmin(db, actor);
  const password = randomBytes(12).toString('base64url');
  const passwordHash = await hash(password);
  await db.transaction(async tx => {
    await requireAdmin(tx, actor);
    const [same] = await tx
      .select({ id: authUser.id })
      .from(authUser)
      .where(eq(authUser.email, person.email.toLowerCase()));
    if (same) throw new CoreError('conflict', 'This email already has a login.');
    const userId = await insertUser(tx, { ...person, password }, passwordHash, 'member', true);
    await audit(tx, actor, { action: 'user.create', subjectId: userId });
  });
  return { password };
}

/** Replaces the password an admin handed over. Works only once, and logs out every device that used the old one. */
export async function chooseOwnPassword(
  db: Database,
  actor: Actor,
  password: string,
  hash: HashPassword
): Promise<void> {
  refuseAi(actor);
  const passwordHash = await hash(password);
  await db.transaction(async tx => {
    const [changed] = await tx
      .update(authUser)
      .set({ mustChangePassword: false })
      .where(and(eq(authUser.id, actor.userId), eq(authUser.mustChangePassword, true)))
      .returning({ id: authUser.id });
    if (!changed) throw new CoreError('conflict', 'You already have your own password. Change it under Settings.');
    await tx
      .update(authAccount)
      .set({ password: passwordHash, updatedAt: new Date() })
      .where(and(eq(authAccount.userId, actor.userId), eq(authAccount.providerId, 'credential')));
    await tx.delete(authSession).where(eq(authSession.userId, actor.userId));
    await audit(tx, actor, { action: 'user.password', subjectId: actor.userId });
  });
}

/**
 * Admins may invite new people, with or without a space. Owners who are not admins may only invite
 * people who already have a login here.
 */
export async function createInvite(
  db: Database,
  actor: Actor,
  appUrl: string,
  target?: { spaceId: string; role: SpaceRole; personId?: string }
): Promise<CreatedLink> {
  refuseAi(actor);
  return db.transaction(async tx => {
    const isAdmin = await isServerAdmin(tx, actor);
    if (target) {
      await checkTarget(tx, actor, target);
    } else if (!isAdmin) {
      throw new CoreError('forbidden', 'Only server admins can invite new people.');
    }
    const link = await insertLink(tx, appUrl, INVITE_DAYS * 24, {
      kind: 'invite',
      createdBy: actor.userId,
      allowsSignup: isAdmin,
      spaceId: target?.spaceId,
      spaceRole: target?.role,
      personId: target?.personId,
    });
    await audit(tx, actor, {
      action: 'invite.create',
      spaceId: target?.spaceId,
      ...(target && { detail: { role: target.role } }),
    });
    return link;
  });
}

/** For an admin, or `cli` when run on the server itself. */
export async function createResetLink(
  db: Database,
  actor: Actor | 'cli',
  appUrl: string,
  email: string
): Promise<CreatedLink> {
  if (actor !== 'cli') refuseAi(actor);
  return db.transaction(async tx => {
    if (actor !== 'cli' && !(await isServerAdmin(tx, actor))) {
      throw new CoreError('forbidden', 'Only server admins can create reset links.');
    }
    const [user] = await tx
      .select({ id: authUser.id })
      .from(authUser)
      .where(eq(authUser.email, email.trim().toLowerCase()));
    if (!user) throw new CoreError('missing', 'No one here uses that email.');
    const createdBy = actor === 'cli' ? null : actor.userId;
    const link = await insertLink(tx, appUrl, RESET_HOURS, { kind: 'reset', createdBy, userId: user.id });
    await audit(tx, actor, { action: 'reset.create', subjectId: user.id });
    if (actor === 'cli' || actor.userId !== user.id) {
      const who = actor === 'cli' ? 'Someone with access to the server' : await nameOf(tx, actor.userId);
      await notify(tx, [user.id], {
        category: 'security',
        title: 'A password reset link was made for you',
        body: `${who} made it. If you did not ask for it, talk to them.`,
      });
    }
    return link;
  });
}

export async function insertLink(
  tx: Transaction,
  appUrl: string,
  hours: number,
  values: Omit<typeof accessLink.$inferInsert, 'tokenHash' | 'expiresAt'>
): Promise<CreatedLink> {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + hours * 3_600_000);
  await tx.insert(accessLink).values({ ...values, tokenHash: hashToken(token), expiresAt });
  // After the #, so browsers never send the token to the server log or to other sites.
  const url = new URL(values.kind === 'invite' ? '/join' : '/reset', appUrl);
  url.hash = token;
  return { url: url.href, expiresAt: expiresAt.toISOString() };
}

const usable = (token: string, kind?: LinkInfo['kind']) =>
  and(
    eq(accessLink.tokenHash, hashToken(token)),
    isNull(accessLink.usedAt),
    gt(accessLink.expiresAt, sql`now()`),
    kind && eq(accessLink.kind, kind)
  );

const EXPIRED = 'This link has expired or was already used. Ask for a new one.';

export async function describeLink(db: Queryable, token: string): Promise<LinkInfo> {
  const [link] = await db
    .select({ kind: accessLink.kind, spaceName: space.name, allowsSignup: accessLink.allowsSignup })
    .from(accessLink)
    .leftJoin(space, eq(space.id, accessLink.spaceId))
    .where(usable(token));
  if (!link) throw new CoreError('missing', EXPIRED);
  return link;
}

/** Marks a link as used. Only one of two simultaneous attempts can succeed. */
async function useLink(tx: Transaction, token: string, kind: LinkInfo['kind']) {
  const [link] = await tx.update(accessLink).set({ usedAt: new Date() }).where(usable(token, kind)).returning();
  if (!link) throw new CoreError('missing', EXPIRED);
  return link;
}

async function reportJoin(tx: Transaction, spaceId: string, userId: string): Promise<void> {
  const [joined] = await tx.select({ name: space.name, kind: space.kind }).from(space).where(eq(space.id, spaceId));
  const owners = (await ownersOf(tx, spaceId)).filter(id => id !== userId);
  const title = `${await nameOf(tx, userId)} joined ${joined!.name}`;
  const link = joined!.kind === 'group' ? `/splitting/${spaceId}` : '/settings';
  await notify(tx, owners, { category: 'people', title, link });
}

/** Creates a login from an invite. */
export async function joinWithInvite(db: Database, token: string, user: NewUser, hash: HashPassword): Promise<void> {
  // Checked before hashing, so a made-up token cannot be used to keep the server busy.
  const { allowsSignup } = await describeLink(db, token);
  if (!allowsSignup) throw new CoreError('forbidden', 'This invite is for people who already have a login here.');
  const password = await hash(user.password);
  await db.transaction(async tx => {
    const link = await useLink(tx, token, 'invite');
    const userId = await insertUser(tx, user, password, 'member');
    if (link.spaceId && link.spaceRole) {
      await addMember(tx, link.spaceId, userId, link.spaceRole);
      await joinSplitting(tx, link.spaceId, userId, link.personId);
      await reportJoin(tx, link.spaceId, userId);
    } else if (link.createdBy) {
      await notify(tx, [link.createdBy], { category: 'people', title: `${user.name} joined with your invite` });
    }
    await audit(
      tx,
      { userId, via: 'app' },
      { action: 'user.join', spaceId: link.spaceId ?? undefined, subjectId: userId }
    );
  });
}

/** Adds someone who is already logged in to the invite's space. */
export async function acceptInvite(db: Database, actor: Actor, token: string): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => enter(tx, actor, await useLink(tx, token, 'invite')));
}

/** Says yes to an invitation that was sent in the app. */
export async function acceptInvitation(db: Database, actor: Actor, id: string): Promise<void> {
  await db.transaction(async tx => enter(tx, actor, await takeInvitation(tx, actor, id)));
}

/** Asks someone already known to join a space. Owners only. */
export async function inviteContact(
  db: Database,
  actor: Actor,
  target: { spaceId: string; role: SpaceRole; personId?: string; userId: string }
): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    await checkTarget(tx, actor, target);
    await requireContacts(tx, actor, [target.userId]);
    await inviteInApp(tx, actor, target.userId, target);
  });
}

async function checkTarget(
  tx: Transaction,
  actor: Actor,
  target: { spaceId: string; personId?: string }
): Promise<void> {
  const { kind } = await requireRole(tx, actor, target.spaceId, 'owner');
  if (kind === 'private') throw new CoreError('invalid', 'A private space cannot be shared.');
  if (!target.personId) return;
  const [person] = await tx
    .select({ userId: splitPerson.userId })
    .from(splitPerson)
    .where(and(eq(splitPerson.id, target.personId), eq(splitPerson.spaceId, target.spaceId)));
  if (!person) throw new CoreError('missing', 'Person not found.');
  if (person.userId) throw new CoreError('conflict', 'This person already has a login here.');
}

async function enter(tx: Transaction, actor: Actor, link: typeof accessLink.$inferSelect): Promise<void> {
  if (!link.spaceId || !link.spaceRole) {
    throw new CoreError('invalid', 'You already have a login here. This invite is for someone new.');
  }
  if (await addMember(tx, link.spaceId, actor.userId, link.spaceRole)) {
    await joinSplitting(tx, link.spaceId, actor.userId, link.personId);
    await reportJoin(tx, link.spaceId, actor.userId);
  }
  await audit(tx, actor, { action: 'member.join', spaceId: link.spaceId, subjectId: actor.userId });
}

/** Sets a new password and logs the person out everywhere. */
export async function resetPassword(
  db: Database,
  token: string,
  newPassword: string,
  hash: HashPassword
): Promise<void> {
  if ((await describeLink(db, token)).kind !== 'reset') throw new CoreError('missing', EXPIRED);
  const password = await hash(newPassword);
  await db.transaction(async tx => {
    const { userId } = await useLink(tx, token, 'reset');
    if (!userId) throw new CoreError('missing', EXPIRED);
    // Others that were asked for before would otherwise still open this login.
    await tx
      .update(accessLink)
      .set({ usedAt: new Date() })
      .where(and(eq(accessLink.kind, 'reset'), eq(accessLink.userId, userId), isNull(accessLink.usedAt)));
    await tx
      .update(authAccount)
      .set({ password, updatedAt: new Date() })
      .where(and(eq(authAccount.userId, userId), eq(authAccount.providerId, 'credential')));
    await tx.update(authUser).set({ mustChangePassword: false }).where(eq(authUser.id, userId));
    // Devices that were trusted to skip the two-factor code have to enter one again.
    await tx.delete(authVerification).where(eq(authVerification.value, userId));
    await tx.delete(authSession).where(eq(authSession.userId, userId));
    // One could have been added by whoever is being locked out.
    await tx.delete(authPasskey).where(eq(authPasskey.userId, userId));
    await audit(tx, { userId, via: 'app' }, { action: 'user.reset', subjectId: userId });
    await notify(tx, [userId], {
      category: 'security',
      title: 'Your password was reset',
      body: 'You were logged out on every device, and passkeys were removed.',
    });
  });
}

/** For someone who lost both their authenticator app and their backup codes. Only from the server itself. */
export async function turnOffTwoFactor(db: Database, email: string): Promise<void> {
  await db.transaction(async tx => {
    const [user] = await tx
      .select({ id: authUser.id, on: authUser.twoFactorEnabled })
      .from(authUser)
      .where(eq(authUser.email, email.trim().toLowerCase()));
    if (!user) throw new CoreError('missing', 'No login has this email.');
    if (!user.on) throw new CoreError('conflict', 'This login has no two-factor codes.');
    await tx.delete(authTwoFactor).where(eq(authTwoFactor.userId, user.id));
    await tx.update(authUser).set({ twoFactorEnabled: false }).where(eq(authUser.id, user.id));
    await tx.delete(authVerification).where(eq(authVerification.value, user.id));
    await audit(tx, 'cli', { action: 'two_factor.off', subjectId: user.id });
    await notify(tx, [user.id], {
      category: 'security',
      title: 'Two-factor codes were turned off on the server',
      body: 'Set them up again under Settings.',
    });
  });
}
