import type { EmailSettings, EmailSetup } from '@richebutler/contract';
import { and, eq, isNull, ne, sql } from 'drizzle-orm';
import { audit, type Actor } from '@/core/actor';
import { requireAdmin } from '@/core/admin';
import { CoreError } from '@/core/errors';
import { isLocalHost } from '@/core/file-reader';
import { nameOf, notify } from '@/core/notifications';
import type { FieldCipher } from '@/core/secrets';
import type { Database, Queryable } from '@/db/client';
import { authUser, emailOutbox, serverSetting } from '@/db/schema';
import type { SendEmail, SmtpServer } from '@/email';

// An admin sets up the mail server in the app. SMTP_URL and SMTP_FROM on the server still work, for those who had them
// before, until something is saved here.

const SETTING = 'email';
/** Ties the encrypted password to its place, see secrets.ts. */
const PASSWORD_PLACE = 'server_setting:email';

interface Stored extends EmailSettings {
  /** Encrypted. */
  password: string | null;
}

/** What the settings of the server itself say about email. */
export interface ServerEmail {
  SMTP_URL?: string;
  SMTP_FROM?: string;
  APP_URL?: string;
}

/** Everything needed to send an email whose links work. */
export interface Mail {
  send: SendEmail;
  /** Where its links lead. */
  appUrl: string;
}
/** Asked each time, so a change in the app counts at once. Empty while email is off. */
export type LoadMail = () => Promise<Mail | null>;
/** Makes the way to one mail server. Lives outside the core, see email.ts. */
export type ConnectMail = (server: SmtpServer | string, from: string) => SendEmail;

async function stored(db: Queryable): Promise<Stored | null> {
  const [found] = await db.select().from(serverSetting).where(eq(serverSetting.key, SETTING));
  return (found?.value as Stored | undefined) ?? null;
}

/** For everything that sends email. What was saved in the app wins over the settings of the server. */
export async function loadMail(
  db: Queryable,
  cipher: FieldCipher,
  connect: ConnectMail,
  server: ServerEmail
): Promise<Mail | null> {
  const saved = await stored(db);
  if (!saved) {
    const { SMTP_URL, SMTP_FROM, APP_URL } = server;
    return SMTP_URL && SMTP_FROM && APP_URL ? { send: connect(SMTP_URL, SMTP_FROM), appUrl: APP_URL } : null;
  }
  if (!saved.isOn) return null;
  let password: string | null;
  try {
    password = saved.password && cipher.decrypt(saved.password, PASSWORD_PLACE);
  } catch {
    // The sign-in page asks for this too, and has to work anyway.
    console.error('The password of the mail server cannot be read. Enter it again under Email and status.');
    return null;
  }
  return { send: connect({ ...saved, password }, saved.from), appUrl: server.APP_URL ?? saved.address };
}

/** The settings of the server as a start for the form. Their password stays where it is. */
function fromServer({ SMTP_URL, SMTP_FROM, APP_URL }: ServerEmail): EmailSetup['settings'] {
  if (!SMTP_URL || !SMTP_FROM) return null;
  const url = new URL(SMTP_URL);
  const isTls = url.protocol === 'smtps:';
  return {
    isOn: true,
    host: url.hostname.replace(/^\[|\]$/g, ''),
    port: Number(url.port) || (isTls ? 465 : 587),
    security: isTls ? 'tls' : 'starttls',
    ignoreCertificate: false,
    user: decodeURIComponent(url.username),
    from: SMTP_FROM,
    address: APP_URL ?? '',
    hasPassword: false,
  };
}

export async function getEmailSetup(db: Queryable, actor: Actor, server: ServerEmail): Promise<EmailSetup> {
  await requireAdmin(db, actor);
  const fixedAddress = server.APP_URL ?? null;
  const saved = await stored(db);
  if (!saved) {
    const settings = fromServer(server);
    return { source: settings && 'server', settings, fixedAddress };
  }
  const { password, ...settings } = saved;
  return { source: 'app', settings: { ...settings, hasPassword: password !== null }, fixedAddress };
}

const ADDRESS = /^[^\s<>@,;]+@[^\s<>@,;]+$/;
const NAMED = /^[^<>\r\n]*<[^\s<>@,;]+@[^\s<>@,;]+>$/;

function checked(input: EmailSettings, server: ServerEmail): EmailSettings {
  const host = input.host.replace(/^\[|\]$/g, '').toLowerCase();
  if (!/^[\p{L}\p{N}.:_-]+$/u.test(host)) {
    throw new CoreError('invalid', 'Enter only the name of the mail server, such as smtp.example.com.');
  }
  // Rented servers answer here with their own keys.
  if (/^169\.254\.|^fe80:/i.test(host)) throw new CoreError('invalid', 'This address cannot be used.');
  // These emails hold links that open a login.
  if (input.security === 'none' && !isLocalHost(host)) {
    throw new CoreError('invalid', 'Outside your own network, the connection to the mail server has to be encrypted.');
  }
  if (input.ignoreCertificate && !isLocalHost(host)) {
    throw new CoreError('invalid', 'Outside your own network, the certificate of the mail server has to be valid.');
  }
  if (!ADDRESS.test(input.from) && !NAMED.test(input.from)) {
    throw new CoreError('invalid', 'Enter the sender as money@example.com, or RicheButler <money@example.com>.');
  }
  return { ...input, host, address: server.APP_URL ?? checkedLinkAddress(input.address) };
}

/** An email is read anywhere, and knows nothing about where its reader opens the app. */
function checkedLinkAddress(text: string): string {
  const url = URL.canParse(text) ? new URL(text) : null;
  if (!url || !/^https?:$/.test(url.protocol) || url.username || url.password) {
    throw new CoreError('invalid', 'Enter the whole address people open, such as https://money.example.com.');
  }
  return url.origin;
}

/** In words an admin can act on. What the mail server said is left out, because it can hold anything. */
export function whyNotSent(error: unknown): CoreError {
  const code = String((error as { code?: unknown } | null)?.code ?? 'unknown reason');
  console.error('A test email failed:', code);
  if (code === 'EAUTH' || code === 'ENOAUTH')
    return new CoreError('invalid', 'The mail server refused the user name or password.');
  if (code === 'EENVELOPE' || code === 'EMESSAGE')
    return new CoreError('invalid', 'The mail server refused the sender, or your own address.');
  if (code === 'ETLS' || code === 'ESOCKET')
    return new CoreError('invalid', 'No secure connection to the mail server. Check the port and the encryption.');
  if (['ECONNECTION', 'ECONNREFUSED', 'ETIMEDOUT', 'EDNS'].includes(code))
    return new CoreError('invalid', 'The mail server does not answer. Check its name and the port.');
  return new CoreError('invalid', 'The email could not be sent. Check the settings, and that the server can reach it.');
}

/** Only ever goes to the admin who asks, so it cannot be used to send mail to others. */
export async function sendTest(db: Queryable, actor: Actor, send: SendEmail): Promise<void> {
  await requireAdmin(db, actor);
  const [me] = await db.select({ email: authUser.email }).from(authUser).where(eq(authUser.id, actor.userId));
  try {
    await send({ to: [me!.email], subject: 'RicheButler test', text: 'Email from your server works.\n' });
  } catch (error) {
    throw whyNotSent(error);
  }
}

/** Other admins hear of it, because links that open a login go through this mail server. */
async function record(tx: Queryable, actor: Actor, action: string, title: string, host?: string): Promise<void> {
  await audit(tx, actor, { action, ...(host && { detail: { to: host } }) });
  const others = await tx
    .select({ id: authUser.id })
    .from(authUser)
    .where(and(eq(authUser.role, 'admin'), isNull(authUser.blockedAt), ne(authUser.id, actor.userId)));
  await notify(
    tx,
    others.map(admin => admin.id),
    { category: 'security', title, link: '/admin/status' }
  );
}

/**
 * Saves the mail server once it has taken a test email to the admin. Without a password, the saved one is kept. Turned
 * off, nothing is tried, so an admin can also do that while the mail server is down.
 */
export async function setEmailSettings(
  db: Database,
  cipher: FieldCipher,
  connect: ConnectMail,
  server: ServerEmail,
  actor: Actor,
  { password: typed, ...input }: EmailSettings & { password?: string }
): Promise<void> {
  await requireAdmin(db, actor);
  const settings = checked(input, server);
  const before = await stored(db);
  // A saved password only ever goes to the server and login it was entered for, and never with less protection.
  const isSame =
    before?.host === settings.host &&
    before.port === settings.port &&
    before.user === settings.user &&
    before.security === settings.security &&
    before.ignoreCertificate === settings.ignoreCertificate;
  const kept = isSame && before.password ? cipher.decrypt(before.password, PASSWORD_PLACE) : null;
  const password = settings.user ? typed || kept : null;
  if (settings.isOn && settings.user && !password)
    throw new CoreError('invalid', 'Enter the password of the mail server.');
  if (settings.isOn) await sendTest(db, actor, connect({ ...settings, password }, settings.from));

  const value: Stored = { ...settings, password: password && cipher.encrypt(password, PASSWORD_PLACE) };
  await db.transaction(async tx => {
    await tx
      .insert(serverSetting)
      .values({ key: SETTING, value })
      .onConflictDoUpdate({ target: serverSetting.key, set: { value, updatedAt: new Date() } });
    // Reminders that wait would otherwise arrive long after, when email is turned on again.
    if (!settings.isOn) await tx.delete(emailOutbox);
    const name = await nameOf(tx, actor.userId);
    await record(tx, actor, 'email.change', `${name} changed how this server sends email`, settings.host);
  });
}

/** Forgets what was saved in the app. Settings of the server count again, if there are any. */
export async function removeEmailSettings(db: Database, server: ServerEmail, actor: Actor): Promise<void> {
  await db.transaction(async tx => {
    await requireAdmin(tx, actor);
    const removed = await tx
      .delete(serverSetting)
      .where(eq(serverSetting.key, SETTING))
      .returning({ key: serverSetting.key });
    if (removed.length === 0) return;
    if (!server.SMTP_URL) await tx.delete(emailOutbox);
    const name = await nameOf(tx, actor.userId);
    await record(tx, actor, 'email.remove', `${name} changed how this server sends email`);
  });
}

/** Saves the password again after APP_SECRET changed. One that cannot be read is dropped, so an admin enters it again. */
export async function moveEmailPassword(db: Queryable, from: FieldCipher | null, to: FieldCipher): Promise<void> {
  await db.execute(sql`LOCK TABLE ${serverSetting} IN SHARE ROW EXCLUSIVE MODE`);
  const saved = await stored(db);
  if (!saved?.password || to.canRead(saved.password, PASSWORD_PLACE)) return;
  const password = from?.canRead(saved.password, PASSWORD_PLACE)
    ? to.encrypt(from.decrypt(saved.password, PASSWORD_PLACE), PASSWORD_PLACE)
    : null;
  await db
    .update(serverSetting)
    .set({ value: { ...saved, password, isOn: saved.isOn && password !== null } satisfies Stored })
    .where(eq(serverSetting.key, SETTING));
}
