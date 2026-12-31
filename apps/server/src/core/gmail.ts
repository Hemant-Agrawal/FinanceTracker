import { createHash, randomBytes } from 'node:crypto';
import type { GmailConnection, MailedStatement, StatementDoubt } from '@richebutler/contract';
import { and, desc, eq, inArray, isNull, like, lt, or } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import {
  BANK_DOMAINS,
  headerOf,
  pdfOf,
  readMail,
  senderOf,
  STATEMENT_DOMAINS,
  textsOf,
  type Mail,
} from '@/core/bank-mail';
import { importCas, previewCas } from '@/core/cas-import';
import { isDematCas } from '@/core/demat';
import { importDemat, previewDemat, readDemat } from '@/core/demat-import';
import { CoreError } from '@/core/errors';
import { readFeatures, requireFeature } from '@/core/features';
import { receiveMail, referenceIn } from '@/core/messages';
import { notify } from '@/core/notifications';
import { localTime } from '@/core/schedule';
import type { FieldCipher } from '@/core/secrets';
import { listSpaces } from '@/core/spaces';
import type { Database, Queryable, Transaction } from '@/db/client';
import {
  authUser,
  gmailConnection,
  gmailStatement,
  holding,
  holdingEntry,
  holdingImport,
  notification,
} from '@/db/schema';

// Reads payments and investment statements out of someone's own Gmail. They make the Google client themselves, so no
// company stands between them and Google. The permission only allows reading. No mail is stored, only the payment.

/** Google refused for good: the person took the permission back, or it ran out. */
export class AccessEnded extends Error {}

interface GoogleClient {
  clientId: string;
  clientSecret: string;
}

/** Asks Google. Lives outside the core, see gmail-api.ts. */
export interface Gmail {
  /** Turns the code from Google's page into a lasting token. */
  exchange(client: GoogleClient, code: string, verifier: string): Promise<{ refreshToken: string; token: string }>;
  open(client: GoogleClient, refreshToken: string): Promise<string>;
  addressOf(token: string): Promise<string>;
  list(token: string, search: string, page?: string): Promise<{ ids: string[]; next?: string }>;
  get(token: string, id: string): Promise<Mail>;
  file(token: string, mailId: string, fileId: string): Promise<Buffer>;
  revoke(refreshToken: string): Promise<void>;
}

export const GMAIL_SCOPE = 'https://www.googleapis.com/auth/gmail.readonly';
/** Google sends people back to their own computer. Nothing answers there, so they copy the address into the app. */
export const RETURN_ADDRESS = 'http://127.0.0.1:47227/';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
/** Mail can show up a little late. What was read already is noticed. */
const OVERLAP = 60 * MINUTE;
/** So that one run never takes too long. The next goes on from there. */
const MOST_MAILS = 200;
const MOST_PAGES = 20;
const BUSY = 15 * MINUTE;
const MAX_FILE = 15_000_000;

/** Ties the encrypted values to their row, see secrets.ts. */
export const gmailPlace = (id: string) => `gmail_connection:${id}`;

interface Secrets {
  clientSecret: string;
  /** Only until Google agreed. */
  verifier?: string;
  state?: string;
  refreshToken?: string;
}

const own = (actor: Actor) => eq(gmailConnection.userId, actor.userId);
const random = () => randomBytes(32).toString('base64url');

async function connectionOf(db: Queryable, actor: Actor) {
  refuseAi(actor);
  const [found] = await db.select().from(gmailConnection).where(own(actor));
  return found ?? null;
}
type Connection = NonNullable<Awaited<ReturnType<typeof connectionOf>>>;

const secretsOf = (cipher: FieldCipher, connection: Connection) =>
  JSON.parse(cipher.decrypt(connection.data, gmailPlace(connection.id))) as Secrets;

export async function getGmail(db: Queryable, actor: Actor): Promise<GmailConnection | null> {
  const found = await connectionOf(db, actor);
  return found && { email: found.email, lastSyncAt: found.lastSyncAt?.toISOString() ?? null, problem: found.problem };
}

/** The first step: remembers the Google client, and gives back the page on which the person agrees. */
export async function startGmail(
  db: Database,
  cipher: FieldCipher,
  actor: Actor,
  input: GoogleClient
): Promise<{ url: string }> {
  refuseAi(actor);
  await requireFeature(db, 'gmail');
  const secrets = { clientSecret: input.clientSecret, verifier: random(), state: random() };
  await db.transaction(async tx => {
    const before = await connectionOf(tx, actor);
    if (before?.email && before.problem !== 'ended') {
      throw new CoreError('conflict', 'Gmail is connected already. Disconnect it first.');
    }
    const [row] = await tx
      .insert(gmailConnection)
      .values({ userId: actor.userId, clientId: input.clientId, data: '' })
      .onConflictDoUpdate({ target: gmailConnection.userId, set: { clientId: input.clientId } })
      .returning({ id: gmailConnection.id });
    const data = cipher.encrypt(JSON.stringify(secrets), gmailPlace(row!.id));
    await tx.update(gmailConnection).set({ data }).where(eq(gmailConnection.id, row!.id));
  });
  const query = new URLSearchParams({
    client_id: input.clientId,
    redirect_uri: RETURN_ADDRESS,
    response_type: 'code',
    scope: GMAIL_SCOPE,
    access_type: 'offline',
    prompt: 'consent',
    state: secrets.state,
    code_challenge: createHash('sha256').update(secrets.verifier).digest('base64url'),
    code_challenge_method: 'S256',
  });
  return { url: `https://accounts.google.com/o/oauth2/v2/auth?${query}` };
}

/** The second step: takes the address Google led to, which holds a code that works once. */
export async function finishGmail(
  db: Database,
  cipher: FieldCipher,
  gmail: Gmail,
  actor: Actor,
  address: string,
  now = new Date()
): Promise<void> {
  await requireFeature(db, 'gmail');
  const connection = await connectionOf(db, actor);
  const secrets = connection && secretsOf(cipher, connection);
  if (!connection || !secrets?.verifier) throw new CoreError('conflict', 'Start again with the first step.');
  let answer: URLSearchParams;
  try {
    answer = new URL(address).searchParams;
  } catch {
    throw new CoreError('invalid', 'Copy the whole address, from http up to its end.');
  }
  if (answer.get('error')) throw new CoreError('invalid', 'Google was not allowed to connect. Try again and agree.');
  const code = answer.get('code');
  if (!code) throw new CoreError('invalid', 'Copy the whole address, from http up to its end.');
  // Someone else could send a link that connects their mailbox to this login.
  if (answer.get('state') !== secrets.state) {
    throw new CoreError('invalid', 'This address belongs to an earlier try. Start again with the first step.');
  }
  const client = { clientId: connection.clientId, clientSecret: secrets.clientSecret };
  const { refreshToken, token } = await gmail.exchange(client, code, secrets.verifier);
  const email = await gmail.addressOf(token);
  const data = cipher.encrypt(
    JSON.stringify({ clientSecret: secrets.clientSecret, refreshToken } satisfies Secrets),
    gmailPlace(connection.id)
  );
  await db.transaction(async tx => {
    // The same mailbox goes on where it stopped. A new one starts today: what is older is part of the balances.
    const isSame = connection.email === email;
    await tx
      .update(gmailConnection)
      .set({
        data,
        email,
        problem: null,
        busyUntil: null,
        ...(!isSame && { startedAt: now, checkedUntil: now, lastSyncAt: null }),
      })
      .where(eq(gmailConnection.id, connection.id));
    await audit(tx, actor, { action: 'gmail.connect', subjectId: connection.id });
    await notify(tx, [actor.userId], {
      category: 'security',
      title: 'Gmail was connected',
      body: 'Payments are read from the mail of your banks. If this was not you, disconnect it and change your password.',
      link: '/gmail',
    });
  });
}

/** Payments that were read stay. */
export async function removeGmail(db: Database, cipher: FieldCipher, gmail: Gmail, actor: Actor): Promise<void> {
  const connection = await connectionOf(db, actor);
  if (!connection) throw new CoreError('missing', 'Gmail is not connected.');
  await db.transaction(async tx => {
    await tx.delete(gmailConnection).where(eq(gmailConnection.id, connection.id));
    await tx
      .delete(gmailStatement)
      .where(and(eq(gmailStatement.userId, actor.userId), inArray(gmailStatement.status, ['found', 'held'])));
    await audit(tx, actor, { action: 'gmail.disconnect', subjectId: connection.id });
  });
  // Already forgotten here. Should Google not answer, the person can still remove it there.
  try {
    const { refreshToken } = secretsOf(cipher, connection);
    if (refreshToken) await gmail.revoke(refreshToken);
  } catch {
    // Nothing more can be done from here.
  }
}

// Looking for new mail

const searchFrom = (domains: string[], since: Date) =>
  `from:(${domains.join(' OR ')}) after:${Math.floor(since.getTime() / 1000)}`;
/** The ending names old and new addresses alike, so mail of the registrars is not read as mail of a bank. */
const searchStatements = (since: Date) => `${searchFrom(STATEMENT_DOMAINS, since)} has:attachment filename:pdf`;
const isStatement = (mail: Mail) => /consolidated account statement|\be?cas\b/i.test(headerOf(mail, 'Subject'));

async function idsOf(gmail: Gmail, token: string, search: string): Promise<string[]> {
  const ids: string[] = [];
  let page: string | undefined;
  for (let count = 0; count < MOST_PAGES; count++) {
    const found = await gmail.list(token, search, page);
    ids.push(...found.ids);
    page = found.next;
    if (!page) return ids.reverse();
  }
  // Going on would leave out the oldest, and never come back for them.
  throw new Error('Too much mail at once');
}

const arrived = (mail: Mail, now: Date) => {
  const time = Number(mail.internalDate);
  return time > 0 && time <= now.getTime() ? new Date(time) : now;
};

/** Reads what came since the last time. Returns whether anything waits for the person now that did not before. */
async function readNew(db: Database, gmail: Gmail, token: string, connection: Connection, now: Date) {
  const actor: Actor = { userId: connection.userId, via: 'app' };
  const [user] = await db.select().from(authUser).where(eq(authUser.id, connection.userId));
  const isFirst = !connection.lastSyncAt;
  const seen = (connection.checkedUntil ?? now).getTime() - OVERLAP;
  const since = new Date(Math.max(seen, connection.startedAt?.getTime() ?? 0));
  let waiting = 0;

  const statements = await idsOf(gmail, token, searchStatements(isFirst ? new Date(now.getTime() - 60 * DAY) : since));
  const newest = new Map<string, { mail: Mail; receivedAt: Date; isGenuine: boolean }>();
  for (const id of await unseen(db, connection.userId, statements)) {
    const mail = await gmail.get(token, id);
    const sender = senderOf(mail, STATEMENT_DOMAINS);
    if (!sender || !isStatement(mail) || !pdfOf(mail)) continue;
    newest.set(sender.domain, { mail, receivedAt: arrived(mail, now), isGenuine: sender.isGenuine });
  }
  // Only the newest of each sender. The ones before say nothing more.
  for (const [sender, { mail, receivedAt, isGenuine }] of newest) {
    await db.transaction(async tx => {
      const [saved] = await tx
        .insert(gmailStatement)
        .values({
          userId: connection.userId,
          mailId: mail.id,
          sender,
          receivedAt,
          status: isGenuine ? 'found' : 'held',
          doubts: isGenuine ? [] : ['sender'],
        })
        .onConflictDoNothing()
        .returning({ id: gmailStatement.id });
      if (!saved) return;
      waiting++;
      if (!isGenuine) return;
      await tx
        .update(gmailStatement)
        .set({ status: 'ignored' })
        .where(
          and(
            eq(gmailStatement.userId, connection.userId),
            eq(gmailStatement.sender, sender),
            eq(gmailStatement.status, 'found'),
            lt(gmailStatement.receivedAt, receivedAt)
          )
        );
    });
  }

  const ids = await idsOf(gmail, token, searchFrom(BANK_DOMAINS, since));
  let checkedUntil = now;
  for (const id of ids.slice(0, MOST_MAILS)) {
    const mail = await gmail.get(token, id);
    const receivedAt = arrived(mail, now);
    // The next run begins exactly there. With the overlap it would read the same ones again, and never get further.
    if (ids.length > MOST_MAILS) checkedUntil = new Date(receivedAt.getTime() + OVERLAP);
    const sender = senderOf(mail, BANK_DOMAINS);
    const message = sender && readMail(mail, localTime(receivedAt, user!.timezone).day);
    if (!message) continue;
    const reference = textsOf(mail).map(referenceIn).find(Boolean) ?? null;
    const { status } = await receiveMail(db, actor, { id, message, reference, isGenuine: sender.isGenuine });
    if (status === 'waiting') waiting++;
  }
  await db.transaction(async tx => {
    await tx
      .update(gmailConnection)
      .set({ checkedUntil, lastSyncAt: now, problem: null })
      .where(eq(gmailConnection.id, connection.id));
    if (waiting > 0) await announce(tx, connection.userId);
  });
}

async function unseen(db: Queryable, userId: string, ids: string[]): Promise<string[]> {
  if (ids.length === 0) return [];
  const seen = await db
    .select({ id: gmailStatement.mailId })
    .from(gmailStatement)
    .where(and(eq(gmailStatement.userId, userId), inArray(gmailStatement.mailId, ids)));
  return ids.filter(id => !seen.some(row => row.id === id));
}

const REVIEW = '/review';

/** One unread message is enough, however much waits. */
async function announce(tx: Transaction, userId: string): Promise<void> {
  const unread = and(eq(notification.userId, userId), eq(notification.link, REVIEW), isNull(notification.readAt));
  if ((await tx.$count(notification, unread)) > 0) return;
  await notify(tx, [userId], {
    category: 'approvals',
    title: 'Something from your mail waits for you',
    body: 'Look at it under To check.',
    link: REVIEW,
  });
}

/** Empty while the person has not agreed yet. */
async function tokenFor(cipher: FieldCipher, gmail: Gmail, connection: Connection): Promise<string | null> {
  try {
    const { clientSecret, refreshToken } = secretsOf(cipher, connection);
    return refreshToken ? await gmail.open({ clientId: connection.clientId, clientSecret }, refreshToken) : null;
  } catch (error) {
    // The client was deleted at Google, or the server has another APP_SECRET. Only connecting again helps.
    throw error instanceof CoreError ? new AccessEnded('The access cannot be used') : error;
  }
}

/** Looks through one mailbox, unless that is happening already. Returns false then. */
async function syncOne(
  db: Database,
  cipher: FieldCipher,
  gmail: Gmail,
  userId: string,
  now: Date
): Promise<Connection['problem'] | 'busy'> {
  const isFree = or(isNull(gmailConnection.busyUntil), lt(gmailConnection.busyUntil, now));
  const [connection] = await db
    .update(gmailConnection)
    .set({ busyUntil: new Date(now.getTime() + BUSY) })
    .where(and(eq(gmailConnection.userId, userId), isFree))
    .returning();
  if (!connection) return 'busy';
  const only = eq(gmailConnection.id, connection.id);
  try {
    const token = await tokenFor(cipher, gmail, connection);
    if (!token) return null;
    await readNew(db, gmail, token, connection, now);
    return null;
  } catch (error) {
    const problem = error instanceof AccessEnded ? 'ended' : 'unreachable';
    // Never what Google said, which can hold parts of a mail.
    console.error('Gmail could not be read:', error instanceof Error ? error.name : 'unknown reason');
    await db.transaction(async tx => {
      await tx.update(gmailConnection).set({ problem }).where(only);
      if (problem !== 'ended' || connection.problem === 'ended') return;
      await notify(tx, [userId], {
        category: 'approvals',
        title: 'Gmail has to be connected again',
        body: 'Google ended the access, so no new payments are read from your mail.',
        link: '/gmail',
      });
    });
    return problem;
  } finally {
    await db.update(gmailConnection).set({ busyUntil: null }).where(only);
  }
}

/** Run every few minutes. One mailbox that fails holds up no other. */
export async function syncGmail(db: Database, cipher: FieldCipher, gmail: Gmail, now = new Date()): Promise<void> {
  if (!(await readFeatures(db)).gmail) return;
  const people = await db
    .select({ userId: gmailConnection.userId, email: gmailConnection.email, problem: gmailConnection.problem })
    .from(gmailConnection)
    .innerJoin(authUser, eq(authUser.id, gmailConnection.userId))
    .where(isNull(authUser.blockedAt));
  for (const { userId, email, problem } of people) {
    if (email && problem !== 'ended') await syncOne(db, cipher, gmail, userId, now);
  }
}

/** The same at once, for someone who does not want to wait. */
export async function syncMine(
  db: Database,
  cipher: FieldCipher,
  gmail: Gmail,
  actor: Actor,
  now = new Date()
): Promise<void> {
  await requireFeature(db, 'gmail');
  const connection = await connectionOf(db, actor);
  if (!connection?.email) throw new CoreError('missing', 'Gmail is not connected.');
  const problem = await syncOne(db, cipher, gmail, actor.userId, now);
  if (problem === 'busy') throw new CoreError('conflict', 'Your mail is being read right now. Wait a minute.');
  if (problem === 'ended') throw new CoreError('conflict', 'Google ended the access. Connect Gmail again.');
  if (problem) throw new CoreError('conflict', 'Gmail cannot be reached right now. Try again later.');
}

// Investment statements. The browser opens them, because only that device knows the password.

export async function listMailedStatements(db: Queryable, actor: Actor): Promise<MailedStatement[]> {
  refuseAi(actor);
  const rows = await db
    .select()
    .from(gmailStatement)
    .where(and(eq(gmailStatement.userId, actor.userId), inArray(gmailStatement.status, ['found', 'held'])))
    .orderBy(desc(gmailStatement.receivedAt), desc(gmailStatement.id));
  return rows.map(({ id, sender, receivedAt, status, doubts }) => ({
    id,
    sender,
    receivedAt: receivedAt.toISOString(),
    status: status as MailedStatement['status'],
    doubts,
  }));
}

async function openStatement(db: Queryable, actor: Actor, id: string) {
  refuseAi(actor);
  const [found] = await db
    .select()
    .from(gmailStatement)
    .where(
      and(
        eq(gmailStatement.id, id),
        eq(gmailStatement.userId, actor.userId),
        inArray(gmailStatement.status, ['found', 'held'])
      )
    );
  if (!found) throw new CoreError('missing', 'This statement is no longer waiting.');
  return found;
}

/** Fetches the PDF from Gmail and passes it on. It is still protected by its password, and nothing of it is kept. */
export async function fetchStatement(
  db: Database,
  cipher: FieldCipher,
  gmail: Gmail,
  actor: Actor,
  id: string
): Promise<Buffer> {
  await requireFeature(db, 'gmail');
  const statement = await openStatement(db, actor, id);
  const connection = await connectionOf(db, actor);
  try {
    const token = connection && (await tokenFor(cipher, gmail, connection));
    if (!token) throw new CoreError('missing', 'Gmail is not connected.');
    const part = pdfOf(await gmail.get(token, statement.mailId));
    if (!part || (part.body?.size ?? 0) > MAX_FILE)
      throw new CoreError('missing', 'The mail has no statement any more.');
    return await gmail.file(token, statement.mailId, part.body!.attachmentId!);
  } catch (error) {
    if (error instanceof CoreError) throw error;
    if (error instanceof AccessEnded) {
      throw new CoreError('conflict', 'Google ended the access. Connect Gmail again.');
    }
    throw new CoreError('conflict', 'Gmail cannot be reached right now. Try again later.');
  }
}

/** A person imported it by hand, or does not want it. */
export async function closeStatement(db: Database, actor: Actor, id: string, imported: boolean): Promise<void> {
  const { id: found } = await openStatement(db, actor, id);
  await db
    .update(gmailStatement)
    .set({ status: imported ? 'done' : 'ignored' })
    .where(eq(gmailStatement.id, found));
}

/** `imports` are the ones it made, so the file can be kept with them. */
export interface StatementReading {
  status: 'imported' | 'held';
  doubts: StatementDoubt[];
  imports: string[];
}

/** The only fund account that statements went into before. Two are no answer. */
async function fundAccountOf(tx: Transaction, spaces: string[]): Promise<string | null> {
  const used = await tx
    .selectDistinct({ id: holdingImport.accountId })
    .from(holdingImport)
    .where(and(eq(holdingImport.kind, 'fund'), inArray(holdingImport.spaceId, spaces)));
  return used.length === 1 ? used[0]!.id : null;
}

/** The account that holds this demat account since an earlier statement. */
async function dematAccountOf(tx: Transaction, spaces: string[], ending: string): Promise<string | null> {
  const used = await tx
    .selectDistinct({ id: holding.accountId })
    .from(holding)
    .innerJoin(holdingEntry, eq(holdingEntry.holdingId, holding.id))
    .where(and(inArray(holding.spaceId, spaces), like(holdingEntry.key, `demat:${ending}:%`)));
  return ending && used.length === 1 ? used[0]!.id : null;
}

/**
 * Imports a statement by itself, when it only carries on what is here. Anything new, missing or odd waits for a yes, and
 * then nothing of it is imported. The person sees it on the usual page for importing.
 */
export async function readStatement(
  db: Database,
  actor: Actor,
  secret: string,
  id: string,
  rows: string[]
): Promise<StatementReading> {
  await requireFeature(db, 'gmail');
  return db.transaction(async tx => {
    // One at a time, because two open windows both try.
    await tx.select({ id: authUser.id }).from(authUser).where(eq(authUser.id, actor.userId)).for('update');
    const statement = await openStatement(tx, actor, id);
    if (statement.status === 'held') return { status: 'held', doubts: statement.doubts, imports: [] };
    const spaces = (await listSpaces(tx, actor)).filter(space => space.role !== 'viewer').map(space => space.id);
    // The importers begin a transaction of their own, which here becomes a part of this one.
    const inner = tx as unknown as Database;
    const doubts = new Set<StatementDoubt>();
    const steps: ((db: Database) => Promise<{ id: string }>)[] = [];

    const addFunds = async () => {
      const accountId = await fundAccountOf(tx, spaces);
      if (!accountId) return void doubts.add('account');
      const { schemes } = await previewCas(inner, actor, secret, { accountId, rows });
      const known = await tx.select({ isin: holding.isin }).from(holding).where(eq(holding.accountId, accountId));
      for (const scheme of schemes) {
        if (scheme.problem) doubts.add('differs');
        else if (!known.some(item => item.isin === scheme.isin)) doubts.add('new');
      }
      if (schemes.length === 0) doubts.add('unread');
      const indexes = schemes.map(scheme => scheme.index);
      steps.push(part => importCas(part, actor, secret, { accountId, rows, indexes }));
    };
    if (isDematCas(rows)) {
      const { demats, folios, unread } = await readDemat(tx, actor, rows);
      if (unread.length > 0 || demats.length + folios.count === 0) doubts.add('unread');
      for (const { ending } of demats) {
        const accountId = await dematAccountOf(tx, spaces, ending);
        if (!accountId) {
          doubts.add('account');
          continue;
        }
        const { items } = await previewDemat(inner, actor, { accountId, rows, ending });
        for (const item of items) {
          if (item.status === 'new') doubts.add('new');
          else if (item.status === 'differs') doubts.add('differs');
          else if (item.units === 0) doubts.add('gone');
        }
        steps.push(part => importDemat(part, actor, { accountId, rows, ending }));
      }
      if (folios.count > 0) await addFunds();
    } else await addFunds();

    let imports: string[] = [];
    if (doubts.size === 0) {
      try {
        // All parts or none.
        await tx.transaction(async trial => {
          const made: string[] = [];
          for (const step of steps) made.push((await step(trial as unknown as Database)).id);
          imports = made;
        });
      } catch (error) {
        if (!(error instanceof CoreError)) throw error;
        doubts.add('differs');
      }
    }
    const found = [...doubts];
    if (found.length === 0) {
      await notify(tx, [actor.userId], {
        category: 'approvals',
        title: 'An investment statement from your mail was imported',
        body: 'It fitted what was here. You can undo it on the page for importing.',
        link: isDematCas(rows) ? '/investments/demat' : '/investments/statement',
      });
    }
    const status = found.length === 0 ? 'imported' : 'held';
    await tx
      .update(gmailStatement)
      .set({ status: found.length === 0 ? 'done' : 'held', doubts: found })
      .where(eq(gmailStatement.id, id));
    return { status, doubts: found, imports };
  });
}
