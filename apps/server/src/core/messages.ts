import { createHash, randomBytes } from 'node:crypto';
import type { MessageKey, NewMessageKey, WaitingMessage } from '@richebutler/contract';
import {
  and,
  asc,
  between,
  count,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  lt,
  ne,
  not,
  notExists,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { forgetBankBalance, noteBankBalance } from '@/core/bank-balances';
import { readBalance } from '@/core/bank-balance';
import { readMessage, type BankMessage } from '@/core/bank-message';
import { RUPEE } from '@/core/currency';
import { CoreError, LOCKED } from '@/core/errors';
import { readFeatures, requireFeature } from '@/core/features';
import { suggestFor } from '@/core/imports';
import { ownAmount, writableAccount, writeEntry } from '@/core/ledger';
import { notify } from '@/core/notifications';
import { addDays, localTime } from '@/core/schedule';
import { listSpaces } from '@/core/spaces';
import type { Database, Queryable, Transaction } from '@/db/client';
import { authUser, bankMessage, ledgerAccount, ledgerTransaction, messageKey, posting } from '@/db/schema';
import { pictureOf } from '@/core/picture';

const MAX_KEYS = 10;
const ACCOUNT_KINDS = ['bank', 'cash', 'card', 'other'] as const;

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

// Phones that pass on messages

export async function addMessageKey(db: Database, actor: Actor, appUrl: string, name: string): Promise<NewMessageKey> {
  refuseAi(actor);
  await requireFeature(db, 'messages');
  if ((await db.$count(messageKey, eq(messageKey.userId, actor.userId))) >= MAX_KEYS) {
    throw new CoreError('invalid', 'Remove a phone you no longer use first.');
  }
  const token = `fm_${randomBytes(32).toString('base64url')}`;
  return db.transaction(async tx => {
    const [created] = await tx
      .insert(messageKey)
      .values({ userId: actor.userId, name, tokenHash: hashToken(token) })
      .returning({ id: messageKey.id });
    await audit(tx, actor, { action: 'message_key.add', subjectId: created!.id });
    await notify(tx, [actor.userId], {
      category: 'security',
      title: `${name} may now pass on bank messages`,
      body: 'It can add payments, and see nothing. If this was not you, remove it and change your password.',
      link: '/messages',
    });
    return { id: created!.id, token, url: new URL('/bank-messages', appUrl).href };
  });
}

export async function listMessageKeys(db: Queryable, actor: Actor): Promise<MessageKey[]> {
  refuseAi(actor);
  const rows = await db
    .select()
    .from(messageKey)
    .where(eq(messageKey.userId, actor.userId))
    .orderBy(desc(messageKey.createdAt), desc(messageKey.id));
  return rows.map(row => ({
    id: row.id,
    name: row.name,
    createdAt: row.createdAt.toISOString(),
    lastUsedAt: row.lastUsedAt?.toISOString() ?? null,
  }));
}

export async function removeMessageKey(db: Database, actor: Actor, id: string): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    const gone = await tx
      .delete(messageKey)
      .where(and(eq(messageKey.id, id), eq(messageKey.userId, actor.userId)))
      .returning({ id: messageKey.id });
    if (gone.length === 0) throw new CoreError('missing', 'Phone not found.');
    await audit(tx, actor, { action: 'message_key.remove', subjectId: id });
  });
}

/** Who a key belongs to. Empty for unknown keys, blocked people, and while the feature is off. */
export async function openMessageKey(db: Queryable, token: string): Promise<{ id: string; actor: Actor } | null> {
  const [found] = await db
    .select({ id: messageKey.id, userId: messageKey.userId })
    .from(messageKey)
    .innerJoin(authUser, eq(authUser.id, messageKey.userId))
    .where(and(eq(messageKey.tokenHash, hashToken(token)), isNull(authUser.blockedAt)));
  if (!found || !(await readFeatures(db)).messages) return null;
  await db.update(messageKey).set({ lastUsedAt: new Date() }).where(eq(messageKey.id, found.id));
  return { id: found.id, actor: { userId: found.userId, via: 'app' } };
}

// Messages

export interface Received {
  /** known: it was already there. noted: only a balance. ignored: not a payment, or not understood. */
  status: 'added' | 'waiting' | 'known' | 'noted' | 'ignored';
}

/** Takes one message in. The text is read and then forgotten. Only a fingerprint stays, to notice it a second time. */
export async function receiveMessage(db: Database, actor: Actor, text: string, now = new Date()): Promise<Received> {
  return db.transaction(async tx => {
    // One at a time for each person, because phones like to send the same message twice at once.
    const [user] = await tx.select().from(authUser).where(eq(authUser.id, actor.userId)).for('update');
    const { day: today } = localTime(now, user!.timezone);
    const message = readMessage(text, today);
    const printed = readBalance(text, today);
    if (!message) {
      const about = printed && accountFor(await usableAccounts(tx, actor), printed.ending);
      if (!about) return { status: 'ignored' };
      await noteBankBalance(tx, about, { ...printed, at: now });
      return { status: 'noted' };
    }
    const plain = text.replace(/\s+/g, ' ').trim().toLowerCase();
    return takeIn(tx, actor, {
      ...message,
      source: 'phone',
      fingerprint: fingerprintOf(`${message.date}|${plain}`),
      reference: referenceIn(plain),
      doubt: null,
      balance: printed?.balance ?? null,
      createdAt: now,
    });
  });
}

const fingerprintOf = (text: string) => createHash('sha256').update(text).digest('base64url');

/** The bank's own number for a payment, as a fingerprint. UPI and IMPS always have one of 12 digits. */
export function referenceIn(text: string): string | null {
  const number = /\b(?:upi|imps|ref|reference|refno|rrn|utr|txn|transaction)\b[^\d]{0,40}(\d{12})\b/i.exec(text)?.[1];
  return number ? fingerprintOf(`payment ${number}`) : null;
}

/** Mail of a bank, already read. `isGenuine` says whether Google confirmed the sender. */
export async function receiveMail(
  db: Database,
  actor: Actor,
  mail: { id: string; message: BankMessage; reference: string | null; isGenuine: boolean }
): Promise<Received> {
  return db.transaction(async tx => {
    await tx.select({ id: authUser.id }).from(authUser).where(eq(authUser.id, actor.userId)).for('update');
    return takeIn(tx, actor, {
      ...mail.message,
      source: 'gmail',
      fingerprint: fingerprintOf(`gmail|${mail.id}`),
      reference: mail.reference,
      doubt: mail.isGenuine ? null : 'sender',
      // Old mail can be read long after newer payments, so only text messages say what is left.
      balance: null,
      createdAt: new Date(),
    });
  });
}

type Saved = typeof bankMessage.$inferSelect;
type Incoming = BankMessage & Pick<Saved, 'source' | 'fingerprint' | 'reference' | 'doubt' | 'balance' | 'createdAt'>;

async function takeIn(tx: Transaction, actor: Actor, message: Incoming): Promise<Received> {
  const [saved] = await tx
    .insert(bankMessage)
    .values({ ...message, userId: actor.userId, status: 'waiting' })
    .onConflictDoNothing()
    .returning();
  if (!saved) return { status: 'known' };
  const accountId = accountFor(await usableAccounts(tx, actor), message.ending);
  return accountId ? land(tx, actor, saved, accountId) : { status: 'waiting' };
}

async function usableAccounts(db: Queryable, actor: Actor) {
  const spaces = (await listSpaces(db, actor)).filter(space => space.role !== 'viewer').map(space => space.id);
  return db
    .select({ id: ledgerAccount.id, endings: ledgerAccount.endings })
    .from(ledgerAccount)
    .where(
      and(
        inArray(ledgerAccount.spaceId, spaces),
        inArray(ledgerAccount.kind, [...ACCOUNT_KINDS]),
        eq(ledgerAccount.currency, RUPEE)
      )
    );
}

/** The one account with these last digits that the person may add to. Two that fit are no answer. */
function accountFor(accounts: { id: string; endings: string[] }[], ending: string | null): string | null {
  if (!ending) return null;
  // Some banks write three digits and some four.
  const fits = accounts.filter(account => account.endings.some(own => own.endsWith(ending) || ending.endsWith(own)));
  return fits.length === 1 ? fits[0]!.id : null;
}

/** Two numbers of the bank that differ are two payments, however alike they look. */
const isOtherPayment = (message: Saved) =>
  message.reference ? sql`${bankMessage.reference} <> ${message.reference}` : sql`false`;

/** The payment, when it is already there: typed by hand, imported, or announced in the other way. */
async function findSame(tx: Transaction, message: Saved, accountId: string): Promise<string | null> {
  if (message.reference) {
    const [told] = await tx
      .select({ id: bankMessage.transactionId })
      .from(bankMessage)
      .where(
        and(
          eq(bankMessage.userId, message.userId),
          eq(bankMessage.reference, message.reference),
          eq(bankMessage.amount, message.amount),
          isNotNull(bankMessage.transactionId)
        )
      )
      .limit(1);
    if (told) return told.id;
  }
  const told = eq(bankMessage.transactionId, ledgerTransaction.id);
  const messages = (which: SQL | undefined) =>
    tx
      .select({ one: sql`1` })
      .from(bankMessage)
      .where(and(told, which));
  const [same] = await tx
    .select({ id: ledgerTransaction.id })
    .from(ledgerTransaction)
    .innerJoin(posting, eq(posting.transactionId, ledgerTransaction.id))
    .where(
      and(
        eq(posting.accountId, accountId),
        eq(ownAmount, message.amount),
        between(ledgerTransaction.date, addDays(message.date, -1), addDays(message.date, 1)),
        isNull(ledgerTransaction.voidedAt),
        // One text message and one mail belong to a payment. A second of the same sort is another one.
        notExists(messages(or(eq(bankMessage.source, message.source), isOtherPayment(message)))),
        // Both ways give the day of the bank, so only what a person wrote may be a day off.
        or(eq(ledgerTransaction.date, message.date), notExists(messages(undefined)))
      )
    )
    .orderBy(asc(ledgerTransaction.createdAt))
    .limit(1);
  return same?.id ?? null;
}

/** Smaller payments are never held for their size. */
const LARGE = 10_000_00;
const TIMES_LARGER = 3;
/** With fewer payments than this, nobody can say what is usual. */
const ENOUGH_HISTORY = 10;

/** What makes a payment from a mail wait for a yes. */
async function doubtAbout(tx: Transaction, message: Saved, accountId: string): Promise<Saved['doubt']> {
  if (message.source !== 'gmail') return null;
  const alike = and(
    eq(bankMessage.userId, message.userId),
    eq(bankMessage.source, 'gmail'),
    eq(bankMessage.date, message.date),
    eq(bankMessage.amount, message.amount),
    message.ending ? eq(bankMessage.ending, message.ending) : undefined,
    ne(bankMessage.id, message.id),
    ne(bankMessage.status, 'ignored'),
    // When either number is missing, nobody can tell them apart.
    not(sql`coalesce(${isOtherPayment(message)}, false)`)
  );
  if ((await tx.$count(bankMessage, alike)) > 0) return 'repeat';
  if (-message.amount < LARGE) return null;
  const [usual] = await tx
    .select({ count: count(), largest: sql<string | null>`max(-${ownAmount})` })
    .from(posting)
    .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, posting.transactionId))
    .where(
      and(
        eq(posting.accountId, accountId),
        lt(ownAmount, 0),
        isNull(ledgerTransaction.voidedAt),
        between(ledgerTransaction.date, addDays(message.date, -180), message.date)
      )
    );
  const isUnusual = usual!.count >= ENOUGH_HISTORY && -message.amount > Number(usual!.largest) * TIMES_LARGER;
  return isUnusual ? 'large' : null;
}

/** Turns a message into a transaction, unless the payment is already there. `isApproved`: a person said yes to it. */
async function land(
  tx: Transaction,
  actor: Actor,
  message: Saved,
  accountId: string,
  isApproved = false
): Promise<Received> {
  const { id } = message;
  // Before anything else, so a forged mail is never taken for the word of the bank.
  if (message.doubt && !isApproved) return { status: 'waiting' };
  const done = async (transactionId: string) => {
    await tx.update(bankMessage).set({ status: 'added', transactionId }).where(eq(bankMessage.id, id));
    const { date, balance, createdAt: at } = message;
    if (balance !== null) await noteBankBalance(tx, accountId, { date, balance, at });
  };
  const same = await findSame(tx, message, accountId);
  if (same) {
    await done(same);
    return { status: 'known' };
  }
  const doubt = isApproved ? null : await doubtAbout(tx, message, accountId);
  if (doubt) {
    await tx.update(bankMessage).set({ doubt }).where(eq(bankMessage.id, id));
    return { status: 'waiting' };
  }
  const account = await writableAccount(tx, actor, accountId);
  const [row] = await tx
    .select({ lockedUntil: ledgerAccount.lockedUntil })
    .from(ledgerAccount)
    .where(eq(ledgerAccount.id, accountId));
  // The payment must not get lost, so it waits until the person has unlocked the account or leaves it out.
  if (row!.lockedUntil && message.date <= row!.lockedUntil) return { status: 'waiting' };
  const { category, description, byRule } = await suggestFor(tx, actor, account.spaceId, message);
  const entry = {
    type: message.amount < 0 ? ('expense' as const) : ('income' as const),
    accountId,
    amount: Math.abs(message.amount),
    date: message.date,
    description,
    category,
  };
  // Only the person's own rules are trusted. Anything else is shown to them once.
  await done(await writeEntry(tx, actor, entry, { addedBy: 'message', needsReview: !byRule }));
  return { status: 'added' };
}

export async function listWaiting(db: Queryable, actor: Actor): Promise<WaitingMessage[]> {
  refuseAi(actor);
  const rows = await db
    .select({
      id: bankMessage.id,
      date: bankMessage.date,
      amount: bankMessage.amount,
      payee: bankMessage.payee,
      ending: bankMessage.ending,
      doubt: bankMessage.doubt,
    })
    .from(bankMessage)
    .where(and(eq(bankMessage.userId, actor.userId), eq(bankMessage.status, 'waiting')))
    .orderBy(desc(bankMessage.date), desc(bankMessage.id))
    .limit(200);
  if (rows.length === 0) return [];
  const accounts = await usableAccounts(db, actor);
  return rows.map(row => ({ ...row, accountId: accountFor(accounts, row.ending) }));
}

async function ownWaiting(tx: Transaction, actor: Actor, id: string) {
  refuseAi(actor);
  const [found] = await tx
    .select()
    .from(bankMessage)
    .where(and(eq(bankMessage.id, id), eq(bankMessage.userId, actor.userId), eq(bankMessage.status, 'waiting')))
    .for('update');
  if (!found) throw new CoreError('missing', 'This message is no longer waiting.');
  return found;
}

/** Says which account a message is about. Its last digits are remembered, and others with the same ones follow. */
export async function placeMessage(
  db: Database,
  actor: Actor,
  id: string,
  accountId: string
): Promise<{ count: number }> {
  return db.transaction(async tx => {
    const chosen = await ownWaiting(tx, actor, id);
    const account = await writableAccount(tx, actor, accountId);
    if (account.currency !== RUPEE || !(ACCOUNT_KINDS as readonly string[]).includes(account.kind)) {
      throw new CoreError('invalid', 'Choose a bank account, card or cash in rupees.');
    }
    const { status } = await land(tx, actor, chosen, accountId, true);
    if (status === 'waiting') throw new CoreError('conflict', LOCKED);
    if (!chosen.ending) return { count: 1 };
    const [row] = await tx.select().from(ledgerAccount).where(eq(ledgerAccount.id, accountId)).for('update');
    const endings = [...new Set([...row!.endings, chosen.ending])];
    await tx.update(ledgerAccount).set({ endings }).where(eq(ledgerAccount.id, accountId));
    const alike = await tx
      .select()
      .from(bankMessage)
      .where(
        and(
          eq(bankMessage.userId, actor.userId),
          eq(bankMessage.status, 'waiting'),
          eq(bankMessage.ending, chosen.ending)
        )
      )
      .orderBy(asc(bankMessage.createdAt), asc(bankMessage.id));
    let placed = 1;
    for (const item of alike) {
      const { status: next } = await land(tx, actor, item, accountId);
      if (next !== 'waiting') placed++;
    }
    return { count: placed };
  });
}

export async function ignoreMessage(db: Database, actor: Actor, id: string): Promise<void> {
  await db.transaction(async tx => {
    await ownWaiting(tx, actor, id);
    await tx.update(bankMessage).set({ status: 'ignored' }).where(eq(bankMessage.id, id));
  });
}

/** The last digits by which bank messages name an account. */
export async function setEndings(db: Database, actor: Actor, accountId: string, endings: string[]): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    const { spaceId } = await writableAccount(tx, actor, accountId);
    const before = await pictureOf(tx, 'account', spaceId, accountId);
    await tx
      .update(ledgerAccount)
      .set({ endings: [...new Set(endings)] })
      .where(eq(ledgerAccount.id, accountId));
    await forgetBankBalance(tx, accountId);
    await audit(tx, actor, { action: 'account.endings', spaceId, subjectId: accountId, before });
  });
}
