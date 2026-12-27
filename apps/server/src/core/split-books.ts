import type { Paise } from '@financetracker/contract';
import { and, eq, inArray, isNull } from 'drizzle-orm';
import { audit, type Actor } from '@/core/actor';
import { RUPEE } from '@/core/currency';
import { CoreError } from '@/core/errors';
import { post, redirect, spendingCategory } from '@/core/ledger';
import type { Queryable, Transaction } from '@/db/client';
import {
  ledgerAccount,
  ledgerTransaction,
  posting,
  space,
  spaceMember,
  splitAccount,
  splitEntry,
  splitLink,
  splitPerson,
  splitShare,
} from '@/db/schema';

// How shared expenses reach people's own books. Everyone with a login has one account per group in their private space.
// Their share is spent from it, and what they really paid is moved into it. So its balance is what the group owes them,
// or below zero, what they owe.

/** People of a space who can log in and still belong to it. Books of someone who left stay as they are. */
export async function activePeople(db: Queryable, spaceId: string) {
  return db
    .select({ id: splitPerson.id, userId: spaceMember.userId })
    .from(splitPerson)
    .innerJoin(
      spaceMember,
      and(eq(spaceMember.spaceId, splitPerson.spaceId), eq(spaceMember.userId, splitPerson.userId))
    )
    .where(eq(splitPerson.spaceId, spaceId));
}

export async function privateSpaceOf(db: Queryable, userId: string): Promise<string> {
  const [found] = await db
    .select({ id: space.id })
    .from(space)
    .innerJoin(spaceMember, eq(spaceMember.spaceId, space.id))
    .where(and(eq(spaceMember.userId, userId), eq(space.kind, 'private')));
  return found!.id;
}

/** The person's own account for one group. Made when it is first needed. */
export async function ownAccount(tx: Transaction, groupId: string, userId: string) {
  const spaceId = await privateSpaceOf(tx, userId);
  const [found] = await tx
    .select({ id: splitAccount.accountId })
    .from(splitAccount)
    .where(and(eq(splitAccount.spaceId, groupId), eq(splitAccount.userId, userId)));
  if (found) return { spaceId, accountId: found.id };
  const [group] = await tx.select({ name: space.name }).from(space).where(eq(space.id, groupId));
  for (let attempt = 1; ; attempt++) {
    const name = `Splitting: ${group!.name}${attempt > 1 ? ` ${attempt}` : ''}`;
    const [created] = await tx
      .insert(ledgerAccount)
      .values({ spaceId, name, kind: 'other' })
      .onConflictDoNothing()
      .returning({ id: ledgerAccount.id });
    if (!created) continue;
    await tx.insert(splitAccount).values({ spaceId: groupId, userId, accountId: created.id });
    return { spaceId, accountId: created.id };
  }
}

async function undo(tx: Transaction, links: { id: string; transactionId: string | null }[]): Promise<void> {
  if (links.length === 0) return;
  const ids = links.flatMap(link => link.transactionId ?? []);
  await tx.delete(splitLink).where(
    inArray(
      splitLink.id,
      links.map(link => link.id)
    )
  );
  if (ids.length > 0) {
    await tx.update(ledgerTransaction).set({ voidedAt: new Date() }).where(inArray(ledgerTransaction.id, ids));
  }
}

export type Entry = typeof splitEntry.$inferSelect;

/** Writes one person's share into their books, replacing an earlier one. */
async function landShare(tx: Transaction, actor: Actor, entry: Entry, userId: string, amount: Paise): Promise<void> {
  const own = await ownAccount(tx, entry.spaceId, userId);
  const { date, description } = entry;
  const category = await spendingCategory(tx, own.spaceId, entry.category);
  const details = { spaceId: own.spaceId, date, description, type: 'expense' as const };
  const transactionId = await post(tx, actor, details, own.accountId, category, -amount);
  await tx.insert(splitLink).values({ entryId: entry.id, userId, part: 'share', transactionId });
  await audit(tx, actor, { action: 'split.land', spaceId: own.spaceId, subjectId: transactionId });
}

/** What someone really paid or received for an entry. Empty when no money of theirs changed hands. */
export async function moneyOf(tx: Queryable, entry: Entry, personId: string): Promise<Paise | null> {
  if (entry.paidById === personId) return -entry.amount;
  if (entry.kind !== 'payment') return null;
  const [received] = await tx
    .select({ amount: splitShare.amount })
    .from(splitShare)
    .where(and(eq(splitShare.entryId, entry.id), eq(splitShare.personId, personId)));
  return received?.amount ?? null;
}

/** Records in someone's books that money left or reached one of their accounts. Without an account, only marks it as done. */
export async function landMoney(
  tx: Transaction,
  actor: Actor,
  entry: Entry,
  userId: string,
  amount: Paise,
  accountId: string | null
): Promise<void> {
  let transactionId: string | null = null;
  if (accountId) {
    const own = await ownAccount(tx, entry.spaceId, userId);
    const [account] = await tx
      .select({ kind: ledgerAccount.kind, currency: ledgerAccount.currency })
      .from(ledgerAccount)
      .where(and(eq(ledgerAccount.id, accountId), eq(ledgerAccount.spaceId, own.spaceId)));
    if (!account || !['bank', 'cash', 'card', 'other'].includes(account.kind) || accountId === own.accountId) {
      throw new CoreError('invalid', 'Choose a bank account, card or cash of your private space.');
    }
    if (account.currency !== RUPEE) {
      throw new CoreError(
        'invalid',
        'Shared expenses are kept in rupees. Add it as your own expense first, then split it.'
      );
    }
    const [from, to] = amount < 0 ? [accountId, own.accountId] : [own.accountId, accountId];
    const { date, description } = entry;
    const details = { spaceId: own.spaceId, date, description, type: 'transfer' as const };
    transactionId = await post(tx, actor, details, from, to, -Math.abs(amount));
    await audit(tx, actor, { action: 'split.land', spaceId: own.spaceId, subjectId: transactionId });
  }
  await tx.insert(splitLink).values({ entryId: entry.id, userId, part: 'money', transactionId });
}

type Link = typeof splitLink.$inferSelect;

/**
 * Keeps an expense that was split later in line. While shared, its money goes into the group. Once the shared expense is
 * deleted, it is the person's own expense again. Returns whether it still counts as the money they paid.
 */
async function landAdopted(tx: Transaction, entry: Entry, link: Link): Promise<boolean> {
  const own = await ownAccount(tx, entry.spaceId, link.userId);
  const id = link.transactionId!;
  if (entry.voidedAt) {
    const targetId = await spendingCategory(tx, own.spaceId, entry.category);
    await redirect(tx, id, { type: 'expense', targetId });
    return true;
  }
  const [current] = await tx
    .select({ date: ledgerTransaction.date, voidedAt: ledgerTransaction.voidedAt, amount: posting.amount })
    .from(ledgerTransaction)
    .innerJoin(posting, and(eq(posting.transactionId, ledgerTransaction.id), eq(posting.position, 0)))
    .where(eq(ledgerTransaction.id, id));
  const [payer] = await tx
    .select({ userId: splitPerson.userId })
    .from(splitPerson)
    .where(eq(splitPerson.id, entry.paidById));
  const isSame = current!.date === entry.date && -current!.amount === entry.amount && payer!.userId === link.userId;
  if (!isSame && !current!.voidedAt) {
    throw new CoreError(
      'conflict',
      'The amount, date and payer come from a transaction that was already there. To change them, delete this and add it again.'
    );
  }
  if (current!.voidedAt) {
    // It was deleted on its own while the shared expense was gone.
    await tx.delete(splitLink).where(eq(splitLink.id, link.id));
    return false;
  }
  await redirect(tx, id, { type: 'transfer', targetId: own.accountId });
  return true;
}

/** Uses an expense that is already in someone's books as the money they paid. */
export async function adoptMoney(tx: Transaction, entry: Entry, userId: string, transactionId: string): Promise<void> {
  const own = await ownAccount(tx, entry.spaceId, userId);
  await redirect(tx, transactionId, { type: 'transfer', targetId: own.accountId });
  await tx.insert(splitLink).values({ entryId: entry.id, userId, part: 'money', transactionId, adopted: true });
}

/**
 * Brings everyone's books in line with an entry, after it was added, changed or deleted. Money that was recorded from an
 * account is recorded again from the same one, with the new amount and date.
 */
export async function landEntry(tx: Transaction, actor: Actor, entry: Entry): Promise<void> {
  const people = await activePeople(tx, entry.spaceId);
  if (people.length === 0) return;
  const links = await tx
    .select()
    .from(splitLink)
    .where(
      and(
        eq(splitLink.entryId, entry.id),
        inArray(
          splitLink.userId,
          people.map(person => person.userId)
        )
      )
    );
  const adopted = links.find(link => link.adopted);
  const keptBy = adopted && (await landAdopted(tx, entry, adopted)) ? adopted.userId : null;
  const own = links.filter(link => link !== adopted);
  const paid: { userId: string; accountId: string | null }[] = [];
  for (const link of own.filter(item => item.part === 'money')) {
    const group = await ownAccount(tx, entry.spaceId, link.userId);
    const sides = link.transactionId
      ? await tx
          .select({ accountId: posting.accountId })
          .from(posting)
          .where(eq(posting.transactionId, link.transactionId))
      : [];
    paid.push({
      userId: link.userId,
      accountId: sides.find(side => side.accountId !== group.accountId)?.accountId ?? null,
    });
  }
  if (entry.voidedAt) {
    // The links stay, so bringing the entry back still knows which account the money came from.
    const ids = own.flatMap(link => link.transactionId ?? []);
    if (ids.length > 0) {
      await tx.update(ledgerTransaction).set({ voidedAt: new Date() }).where(inArray(ledgerTransaction.id, ids));
    }
    return;
  }
  await undo(tx, own);

  const shares = await tx.select().from(splitShare).where(eq(splitShare.entryId, entry.id));
  for (const { id, userId } of people) {
    const share = entry.kind === 'expense' && shares.find(item => item.personId === id);
    if (share) await landShare(tx, actor, entry, userId, share.amount);
    const before = userId === keptBy ? undefined : paid.find(item => item.userId === userId);
    const amount = before ? await moneyOf(tx, entry, id) : null;
    if (before && amount !== null) await landMoney(tx, actor, entry, userId, amount, before.accountId);
  }
}

/** Takes back what someone recorded about their own money. */
export async function forgetMoney(tx: Transaction, entryId: string, userId: string): Promise<boolean> {
  const links = await tx
    .select()
    .from(splitLink)
    .where(and(eq(splitLink.entryId, entryId), eq(splitLink.userId, userId), eq(splitLink.part, 'money')));
  if (links.some(link => link.adopted)) {
    throw new CoreError('conflict', 'You split this from your own expense. Delete the shared expense to undo that.');
  }
  await undo(tx, links);
  return links.length > 0;
}

/** Everything of a space again, for someone who just joined or came back. */
export async function landAll(tx: Transaction, actor: Actor, spaceId: string): Promise<void> {
  const entries = await tx
    .select()
    .from(splitEntry)
    .where(and(eq(splitEntry.spaceId, spaceId), isNull(splitEntry.voidedAt)));
  for (const entry of entries) await landEntry(tx, actor, entry);
}
