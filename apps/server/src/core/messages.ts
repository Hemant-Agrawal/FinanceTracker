import { createHash, randomBytes } from 'node:crypto';
import type { MessageKey, NewMessageKey, WaitingMessage } from '@richebutler/contract';
import { and, asc, between, desc, eq, inArray, isNull, notExists, sql } from 'drizzle-orm';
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
      const about = printed && (await accountFor(tx, actor, printed.ending));
      if (!about) return { status: 'ignored' };
      await noteBankBalance(tx, about, { ...printed, at: now });
      return { status: 'noted' };
    }
    const plain = text.replace(/\s+/g, ' ').trim().toLowerCase();
    const fingerprint = createHash('sha256').update(`${message.date}|${plain}`).digest('base64url');
    const [saved] = await tx
      .insert(bankMessage)
      .values({
        ...message,
        balance: printed?.balance ?? null,
        userId: actor.userId,
        fingerprint,
        status: 'waiting',
        createdAt: now,
      })
      .onConflictDoNothing()
      .returning({ id: bankMessage.id });
    if (!saved) return { status: 'known' };
    const accountId = await accountFor(tx, actor, message.ending);
    return accountId ? land(tx, actor, saved.id, message, accountId) : { status: 'waiting' };
  });
}

/** The one account with these last digits that the person may add to. Two that fit are no answer. */
async function accountFor(tx: Transaction, actor: Actor, ending: string | null): Promise<string | null> {
  if (!ending) return null;
  const spaces = (await listSpaces(tx, actor)).filter(space => space.role !== 'viewer').map(space => space.id);
  const accounts = await tx
    .select({ id: ledgerAccount.id, endings: ledgerAccount.endings })
    .from(ledgerAccount)
    .where(
      and(
        inArray(ledgerAccount.spaceId, spaces),
        inArray(ledgerAccount.kind, [...ACCOUNT_KINDS]),
        eq(ledgerAccount.currency, RUPEE)
      )
    );
  // Some banks write three digits and some four.
  const fits = accounts.filter(account => account.endings.some(own => own.endsWith(ending) || ending.endsWith(own)));
  return fits.length === 1 ? fits[0]!.id : null;
}

/** Turns a message into a transaction, unless the person already wrote the same payment down. */
async function land(
  tx: Transaction,
  actor: Actor,
  id: string,
  message: BankMessage,
  accountId: string
): Promise<Received> {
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
        notExists(
          tx
            .select({ one: sql`1` })
            .from(bankMessage)
            .where(eq(bankMessage.transactionId, ledgerTransaction.id))
        )
      )
    )
    .orderBy(asc(ledgerTransaction.createdAt))
    .limit(1);
  const done = async (transactionId: string) => {
    const [{ balance, at }] = (await tx
      .update(bankMessage)
      .set({ status: 'added', transactionId })
      .where(eq(bankMessage.id, id))
      .returning({ balance: bankMessage.balance, at: bankMessage.createdAt })) as [
      { balance: number | null; at: Date },
    ];
    if (balance !== null) await noteBankBalance(tx, accountId, { date: message.date, balance, at });
  };
  if (same) {
    await done(same.id);
    return { status: 'known' };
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
  return db
    .select({
      id: bankMessage.id,
      date: bankMessage.date,
      amount: bankMessage.amount,
      payee: bankMessage.payee,
      ending: bankMessage.ending,
    })
    .from(bankMessage)
    .where(and(eq(bankMessage.userId, actor.userId), eq(bankMessage.status, 'waiting')))
    .orderBy(desc(bankMessage.date), desc(bankMessage.id))
    .limit(200);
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
    const { status } = await land(tx, actor, id, chosen, accountId);
    if (status === 'waiting') throw new CoreError('conflict', LOCKED);
    if (!chosen.ending) return { count: 1 };
    const [row] = await tx.select().from(ledgerAccount).where(eq(ledgerAccount.id, accountId)).for('update');
    const endings = [...new Set([...row!.endings, chosen.ending])];
    await tx.update(ledgerAccount).set({ endings }).where(eq(ledgerAccount.id, accountId));
    const alike = (await listWaiting(tx, actor)).filter(item => item.ending === chosen.ending);
    let count = 1;
    for (const item of alike) {
      const { status: next } = await land(tx, actor, item.id, item, accountId);
      if (next !== 'waiting') count++;
    }
    return { count };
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
