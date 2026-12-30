import type { Paise } from '@richebutler/contract';
import { and, eq, inArray, isNull } from 'drizzle-orm';
import { audit, type Actor } from '@/core/actor';
import { RUPEE } from '@/core/currency';
import { CoreError } from '@/core/errors';
import { isMoney, otherIncome, post, redirect, sidesOf, spendingCategory } from '@/core/ledger';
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

// How shared expenses reach people's own books. Money paid for others has to go somewhere, or a balance would be wrong. So
// everyone with a login has one place per group in their private space: their share is spent from it, and what they really
// paid is moved into it. Its balance is what the group owes them, or below zero, what they owe. It is a row like an
// account, marked with `forSplitting`, and is never shown as one.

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

/** The person's place for one group. Made when it is first needed. */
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
      .values({ spaceId, name, kind: 'other', forSplitting: true })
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
  if (entry.kind === 'payment') return landLinked(tx, entry, link, own);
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

/**
 * The same for a payment between people that came with a bank statement. The bank's day can be another one, so only the
 * amount and the person have to stay.
 */
async function landLinked(
  tx: Transaction,
  entry: Entry,
  link: Link,
  own: { spaceId: string; accountId: string }
): Promise<boolean> {
  const id = link.transactionId!;
  if (entry.voidedAt) {
    await release(tx, own.spaceId, id);
    return true;
  }
  const [current] = await tx.select().from(ledgerTransaction).where(eq(ledgerTransaction.id, id));
  const me = (await activePeople(tx, entry.spaceId)).find(person => person.userId === link.userId);
  const amount = me ? await moneyOf(tx, entry, me.id) : null;
  const bank = await bankSide(tx, id, own.accountId);
  if (current!.voidedAt) {
    await tx.delete(splitLink).where(eq(splitLink.id, link.id));
    return false;
  }
  if (amount === null || bank.amount !== amount) {
    throw new CoreError(
      'conflict',
      'The amount and the people come from a transaction that was already there. To change them, delete this and add it again.'
    );
  }
  await settleWith(tx, own, id, bank);
  return true;
}

/** The side of a transaction that is a real account of the person: what it gained, or below zero, lost. */
async function bankSide(tx: Transaction, id: string, placeId: string) {
  const sides = await tx
    .select({ accountId: posting.accountId, amount: posting.amount, kind: ledgerAccount.kind })
    .from(posting)
    .innerJoin(ledgerAccount, eq(ledgerAccount.id, posting.accountId))
    .where(eq(posting.transactionId, id));
  return sides.find(side => side.accountId !== placeId && isMoney(side.kind))!;
}

/** Makes it money moved to or from the group. The account, day, amount and what the bank wrote stay as they are. */
async function settleWith(
  tx: Transaction,
  own: { spaceId: string; accountId: string },
  id: string,
  bank: { accountId: string; amount: Paise }
): Promise<void> {
  const [from, to] = bank.amount < 0 ? [bank.accountId, own.accountId] : [own.accountId, bank.accountId];
  const amount = Math.abs(bank.amount);
  await rewrite(tx, own.spaceId, id, 'transfer', from, to, -amount);
}

/** Makes it ordinary income or spending again. */
async function release(tx: Transaction, spaceId: string, id: string): Promise<void> {
  const [current] = await tx.select().from(ledgerTransaction).where(eq(ledgerTransaction.id, id));
  if (current!.type !== 'transfer') return;
  const sides = await tx
    .select({ accountId: posting.accountId, amount: posting.amount, isPlace: ledgerAccount.forSplitting })
    .from(posting)
    .innerJoin(ledgerAccount, eq(ledgerAccount.id, posting.accountId))
    .where(eq(posting.transactionId, id));
  const bank = sides.find(side => !side.isPlace)!;
  const isIncome = bank.amount > 0;
  const category = isIncome ? await otherIncome(tx, spaceId) : await spendingCategory(tx, spaceId, '');
  await rewrite(tx, spaceId, id, isIncome ? 'income' : 'expense', bank.accountId, category, bank.amount);
}

async function rewrite(
  tx: Transaction,
  spaceId: string,
  id: string,
  type: 'transfer' | 'income' | 'expense',
  from: string,
  to: string,
  amount: Paise
): Promise<void> {
  await tx.update(ledgerTransaction).set({ type, needsReview: false }).where(eq(ledgerTransaction.id, id));
  await tx.delete(posting).where(eq(posting.transactionId, id));
  const targets = [{ accountId: to, amount: Math.abs(amount) }];
  await tx.insert(posting).values(sidesOf(spaceId, id, from, targets, amount, { from: null, to: null }));
}

/** Uses a bank transaction that is already in someone's books as the payment they made or received. */
export async function linkMoney(tx: Transaction, entry: Entry, userId: string, transactionId: string): Promise<void> {
  const own = await ownAccount(tx, entry.spaceId, userId);
  await settleWith(tx, own, transactionId, await bankSide(tx, transactionId, own.accountId));
  await tx.insert(splitLink).values({ entryId: entry.id, userId, part: 'money', transactionId, adopted: true });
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
  const adopted = links.filter(link => link.adopted);
  if (adopted.length > 0) {
    const [entry] = await tx.select().from(splitEntry).where(eq(splitEntry.id, entryId));
    if (entry!.kind !== 'payment') {
      throw new CoreError('conflict', 'You split this from your own expense. Delete the shared expense to undo that.');
    }
    // It was there before, so it stays, as ordinary income or spending.
    for (const link of adopted) await release(tx, await privateSpaceOf(tx, userId), link.transactionId!);
  }
  await undo(
    tx,
    links.map(link => (link.adopted ? { id: link.id, transactionId: null } : link))
  );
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
