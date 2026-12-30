import type {
  FriendEntry,
  Day,
  Friend,
  MoneyMatch,
  Page,
  Paise,
  SharedEntry,
  SplitGroup,
  SplitGroupDetail,
  SplitInput,
  SplitPerson,
} from '@richebutler/contract';
import { and, asc, desc, eq, inArray, isNull, ne, sql, or } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { CoreError } from '@/core/errors';
import { requireFeature } from '@/core/features';
import { invitedPeople, inviteInApp, requireContacts } from '@/core/invitations';
import { ownExpense } from '@/core/moves';
import { nameOf, notify } from '@/core/notifications';
import { canEdit, listSpaces, openSpace, requireRole } from '@/core/spaces';
import {
  activePeople,
  adoptMoney,
  forgetMoney,
  landAll,
  landEntry,
  landMoney,
  linkMoney,
  moneyOf,
  privateSpaceOf,
} from '@/core/split-books';
import { settle, splitAmount } from '@/core/split-math';
import type { Database, Queryable, Transaction } from '@/db/client';
import {
  authUser,
  billEvent,
  ledgerAccount,
  ledgerTransaction,
  posting,
  space,
  spaceMember,
  splitEntry,
  splitLink,
  splitPerson,
  splitShare,
} from '@/db/schema';
import { refuseFarAhead } from '@/core/day';
import { pictureOf } from '@/core/picture';

const missing = () => new CoreError('missing', 'Group not found.');
/** How far a bank's day may be from the day people settled up. */
const DAYS_APART = 10;

/** Groups and family spaces can be split in. A private space has no one to split with. */
async function requireGroup(db: Queryable, actor: Actor, spaceId: string, role: 'viewer' | 'editor' | 'owner') {
  refuseAi(actor);
  await requireFeature(db, 'splitting');
  const found = await requireRole(db, actor, spaceId, role).catch((error: unknown) => {
    throw error instanceof CoreError && error.kind === 'missing' ? missing() : error;
  });
  if (found.kind === 'private') throw missing();
  return found;
}

/** Like requireGroup, and holds back other changes to the group until this one is done. */
async function lockGroup(tx: Transaction, actor: Actor, spaceId: string, role: 'viewer' | 'editor' | 'owner') {
  const found = await requireGroup(tx, actor, spaceId, role);
  await tx.select({ id: space.id }).from(space).where(eq(space.id, spaceId)).for('update');
  return found;
}

/** What each person is owed, or below zero, owes: everything they paid less everything that was for them. */
async function balancesOf(db: Queryable, spaceIds: string[]) {
  if (spaceIds.length === 0) return [];
  const people = await db
    .select({ person: splitPerson, memberId: spaceMember.userId })
    .from(splitPerson)
    .leftJoin(
      spaceMember,
      and(eq(spaceMember.spaceId, splitPerson.spaceId), eq(spaceMember.userId, splitPerson.userId))
    )
    .where(inArray(splitPerson.spaceId, spaceIds))
    .orderBy(asc(splitPerson.createdAt), asc(sql`lower(${splitPerson.name})`), asc(splitPerson.id));
  const open = and(inArray(splitEntry.spaceId, spaceIds), isNull(splitEntry.voidedAt));
  const paid = await db
    .select({ id: splitEntry.paidById, total: sql<number>`sum(${splitEntry.amount})`.mapWith(Number) })
    .from(splitEntry)
    .where(open)
    .groupBy(splitEntry.paidById);
  const used = await db
    .select({ id: splitShare.personId, total: sql<number>`sum(${splitShare.amount})`.mapWith(Number) })
    .from(splitShare)
    .innerJoin(splitEntry, eq(splitEntry.id, splitShare.entryId))
    .where(open)
    .groupBy(splitShare.personId);
  const totalOf = (rows: { id: string; total: number }[], id: string) => rows.find(row => row.id === id)?.total ?? 0;
  return people.map(({ person, memberId }) => ({
    ...person,
    isMember: memberId !== null,
    balance: totalOf(paid, person.id) - totalOf(used, person.id),
  }));
}

/** Every group and family space of this person, with where they stand in it. */
export async function listGroups(db: Queryable, actor: Actor): Promise<SplitGroup[]> {
  refuseAi(actor);
  const spaces = await db
    .select({ id: space.id, name: space.name, kind: space.kind, role: spaceMember.role })
    .from(spaceMember)
    .innerJoin(space, eq(space.id, spaceMember.spaceId))
    .where(and(eq(spaceMember.userId, actor.userId), ne(space.kind, 'private')))
    .orderBy(sql`${space.kind} = 'group' desc`, asc(space.name), asc(space.id));
  const people = await balancesOf(
    db,
    spaces.map(item => item.id)
  );
  return spaces.map(item => {
    const own = people.filter(person => person.spaceId === item.id);
    return {
      ...item,
      kind: item.kind as SplitGroup['kind'],
      people: own.length,
      balance: own.find(person => person.userId === actor.userId)?.balance ?? 0,
    };
  });
}

export async function getGroup(db: Queryable, actor: Actor, spaceId: string): Promise<SplitGroupDetail> {
  const { kind, name, role } = await requireGroup(db, actor, spaceId, 'viewer');
  const people = await balancesOf(db, [spaceId]);
  const invited = await invitedPeople(db, spaceId);
  return {
    id: spaceId,
    name,
    kind: kind as SplitGroup['kind'],
    role,
    canEdit: canEdit(role),
    me: people.find(person => person.userId === actor.userId)?.id ?? null,
    people: people.map(({ id, name: personName, userId, isMember, balance }): SplitPerson => ({
      id,
      name: personName,
      userId,
      isMember,
      invited: !userId && invited.has(id),
      balance,
    })),
    debts: settle(people.map(person => ({ personId: person.id, balance: person.balance }))),
  };
}

/** Contacts are asked to join in the app. Until they do, they take part by name like anyone else. */
export async function createGroup(
  db: Database,
  actor: Actor,
  name: string,
  people: string[],
  contactIds: string[] = []
): Promise<{ id: string }> {
  refuseAi(actor);
  return db.transaction(tx => openGroup(tx, actor, name, people, contactIds));
}

async function openGroup(tx: Transaction, actor: Actor, name: string, people: string[], contactIds: string[]) {
  await requireFeature(tx, 'splitting');
  const contacts = await requireContacts(tx, actor, contactIds);
  const spaceId = await openSpace(tx, actor.userId, 'group', name);
  await audit(tx, actor, { action: 'space.create', spaceId });
  for (const person of people) await insertPerson(tx, spaceId, person);
  for (const contact of contacts) {
    const personId = await insertPerson(tx, spaceId, contact.name);
    await inviteInApp(tx, actor, contact.id, { spaceId, role: 'editor', personId });
  }
  return { id: spaceId };
}

/** The group with exactly these people, or a new one named after them. Lets someone split without making a group first. */
export async function groupWith(
  db: Database,
  actor: Actor,
  names: string[],
  contactIds: string[]
): Promise<{ id: string }> {
  refuseAi(actor);
  if (names.length + contactIds.length === 0) throw new CoreError('invalid', 'Choose who to split with.');
  return db.transaction(async tx => {
    // One at a time for each person, so a double press cannot make two groups.
    await tx.select({ id: authUser.id }).from(authUser).where(eq(authUser.id, actor.userId)).for('update');
    const contacts = await requireContacts(tx, actor, contactIds);
    const groups = (await listGroups(tx, actor)).filter(item => item.kind === 'group' && canEdit(item.role));
    const people = await balancesOf(
      tx,
      groups.map(item => item.id)
    );
    const wanted = [...names, ...contacts.map(contact => contact.name)].map(name => name.trim().toLowerCase()).sort();
    const same = groups.find(group => {
      const others = people.filter(person => person.spaceId === group.id && person.userId !== actor.userId);
      const found = others.map(person => person.name.trim().toLowerCase()).sort();
      // Two people can have the same name, so whoever has a login must be the very same person.
      const fits = others.every(person => !person.userId || contacts.some(contact => contact.id === person.userId));
      return fits && found.join('\n') === wanted.join('\n');
    });
    if (same) return { id: same.id };
    const title = [...contacts.map(contact => contact.name), ...names].join(', ').slice(0, 80);
    return openGroup(tx, actor, title, names, contactIds);
  });
}

/** Everyone this person splits with, and where the two of them stand over all groups together. */
/** The same person in several groups. Without a login, only the name can tell. */
const keyOf = (person: { userId: string | null; name: string }) => person.userId ?? person.name.trim().toLowerCase();

export async function listFriends(db: Queryable, actor: Actor): Promise<Friend[]> {
  const groups = await listGroups(db, actor);
  const people = await balancesOf(
    db,
    groups.map(item => item.id)
  );
  const friends = new Map<string, Friend>();
  for (const group of groups) {
    const own = people.filter(person => person.spaceId === group.id);
    const me = own.find(person => person.userId === actor.userId);
    const debts = settle(own.map(person => ({ personId: person.id, balance: person.balance })));
    for (const person of own.filter(item => item !== me)) {
      const key = keyOf(person);
      const friend = friends.get(key) ?? { key, name: person.name, userId: person.userId, balance: 0, groups: [] };
      const between = debts
        .filter(debt => [debt.from, debt.to].includes(person.id) && [debt.from, debt.to].includes(me?.id ?? ''))
        .reduce((sum, debt) => sum + (debt.from === person.id ? debt.amount : -debt.amount), 0);
      friend.balance += between;
      friend.groups.push({ id: group.id, name: group.name, balance: between });
      friends.set(key, friend);
    }
  }
  return [...friends.values()].sort((a, b) => b.balance - a.balance || a.name.localeCompare(b.name));
}

/**
 * What two people paid for each other, in every group both are in. Only groups the person belongs to are looked at. What a
 * third one paid is left out, because it changes nothing between these two.
 */
export async function listBetween(
  db: Queryable,
  actor: Actor,
  key: string,
  query: { page: number; pageSize: number }
): Promise<Page<FriendEntry>> {
  const groups = await listGroups(db, actor);
  const people = await balancesOf(
    db,
    groups.map(item => item.id)
  );
  const mine = people.filter(person => person.userId === actor.userId).map(person => person.id);
  const theirs = people
    .filter(person => person.userId !== actor.userId && keyOf(person) === key)
    .map(person => person.id);
  if (theirs.length === 0) throw new CoreError('missing', 'Friend not found.');
  if (mine.length === 0) return { rows: [], total: 0, page: 1, pageCount: 1 };
  // One of the two paid, and the other one has a share.
  const paidBy = (payers: string[], sharers: string[]) =>
    and(inArray(splitEntry.paidById, payers), inArray(splitShare.personId, sharers));
  const matches = and(isNull(splitEntry.voidedAt), or(paidBy(mine, theirs), paidBy(theirs, mine)));
  const joined = eq(splitShare.entryId, splitEntry.id);
  const [counted] = await db
    .select({ total: sql<number>`count(*)`.mapWith(Number) })
    .from(splitEntry)
    .innerJoin(splitShare, joined)
    .where(matches);
  const { total } = counted!;
  const pageCount = Math.max(1, Math.ceil(total / query.pageSize));
  const page = Math.min(query.page, pageCount);
  const rows = await db
    .select({ entry: splitEntry, share: splitShare.amount })
    .from(splitEntry)
    .innerJoin(splitShare, joined)
    .where(matches)
    .orderBy(desc(splitEntry.date), desc(splitEntry.createdAt), desc(splitEntry.id))
    .limit(query.pageSize)
    .offset((page - 1) * query.pageSize);
  return {
    rows: rows.map(({ entry, share }) => {
      const paidByMe = mine.includes(entry.paidById);
      const { id, kind, date, description, category, amount } = entry;
      const { name } = groups.find(group => group.id === entry.spaceId)!;
      return {
        id,
        kind,
        date,
        description,
        category,
        amount,
        paidByMe,
        effect: paidByMe ? share : -share,
        group: { id: entry.spaceId, name },
      };
    }),
    total,
    page,
    pageCount,
  };
}

/**
 * Only the total with each friend, for an assistant. Groups, and what was shared in them, belong to other people too and
 * stay closed. What someone owes is part of the private space, so without that one there is nothing to see.
 */
export async function listStandings(db: Queryable, actor: Actor): Promise<Pick<Friend, 'name' | 'balance'>[]> {
  await requireFeature(db, 'splitting');
  const own = (await listSpaces(db, actor)).find(item => item.kind === 'private');
  if (!own) throw new CoreError('forbidden', 'This needs access to the private space.');
  const friends = await listFriends(db, { userId: actor.userId, via: 'app' });
  return friends.filter(friend => friend.balance !== 0).map(({ name, balance }) => ({ name, balance }));
}

/** Only once nobody owes anything. What landed in people's own books stays there. */
export async function deleteGroup(db: Database, actor: Actor, spaceId: string): Promise<void> {
  await db.transaction(async tx => {
    const { kind } = await lockGroup(tx, actor, spaceId, 'owner');
    if (kind !== 'group') throw new CoreError('invalid', 'Only a group can be deleted here.');
    if ((await balancesOf(tx, [spaceId])).some(person => person.balance !== 0)) {
      throw new CoreError('conflict', 'Someone still owes money. Settle up first.');
    }
    await audit(tx, actor, { action: 'space.delete', spaceId });
    await tx.delete(space).where(eq(space.id, spaceId));
  });
}

async function insertPerson(tx: Transaction, spaceId: string, name: string): Promise<string> {
  const [same] = await tx
    .select({ id: splitPerson.id })
    .from(splitPerson)
    .where(and(eq(splitPerson.spaceId, spaceId), sql`lower(${splitPerson.name}) = lower(${name})`));
  if (same) throw new CoreError('conflict', `There is already someone called ${name} here.`);
  const [created] = await tx.insert(splitPerson).values({ spaceId, name }).returning({ id: splitPerson.id });
  return created!.id;
}

/** Adds a friend by name. They do not need a login. */
export async function addPerson(db: Database, actor: Actor, spaceId: string, name: string): Promise<{ id: string }> {
  return db.transaction(async tx => {
    await lockGroup(tx, actor, spaceId, 'editor');
    const id = await insertPerson(tx, spaceId, name);
    await audit(tx, actor, { action: 'split.person', spaceId, subjectId: id });
    return { id };
  });
}

export async function removePerson(db: Database, actor: Actor, spaceId: string, personId: string): Promise<void> {
  await db.transaction(async tx => {
    await lockGroup(tx, actor, spaceId, 'editor');
    const [person] = await tx
      .select()
      .from(splitPerson)
      .where(and(eq(splitPerson.id, personId), eq(splitPerson.spaceId, spaceId)));
    if (!person) throw new CoreError('missing', 'Person not found.');
    if (person.userId) throw new CoreError('conflict', 'This person has a login. Remove them as a member instead.');
    // Deleted entries count too, because they can be brought back.
    const paid = await tx.$count(splitEntry, eq(splitEntry.paidById, personId));
    const shared = await tx.$count(splitShare, eq(splitShare.personId, personId));
    if (paid + shared > 0) throw new CoreError('conflict', `${person.name} is part of an expense here.`);
    const before = await pictureOf(tx, 'split.person', spaceId, personId);
    await tx.delete(splitPerson).where(eq(splitPerson.id, personId));
    await audit(tx, actor, { action: 'split.person_remove', spaceId, subjectId: personId, before });
  });
}

/**
 * Called when someone joins a space. An invite made for a named friend hands over that name, with everything in it.
 * Someone who comes back gets their old place again.
 */
export async function joinSplitting(
  tx: Transaction,
  spaceId: string,
  userId: string,
  personId: string | null
): Promise<void> {
  const actor: Actor = { userId, via: 'app' };
  await tx.select({ id: space.id }).from(space).where(eq(space.id, spaceId)).for('update');
  const [before] = await tx
    .select({ id: splitPerson.id })
    .from(splitPerson)
    .where(and(eq(splitPerson.spaceId, spaceId), eq(splitPerson.userId, userId)));
  if (!before) {
    const claimed = personId
      ? await tx
          .update(splitPerson)
          .set({ userId })
          .where(and(eq(splitPerson.id, personId), eq(splitPerson.spaceId, spaceId), isNull(splitPerson.userId)))
          .returning({ id: splitPerson.id })
      : [];
    if (claimed.length === 0) {
      await tx.insert(splitPerson).values({ spaceId, userId, name: await nameOf(tx, userId) });
    }
  }
  await landAll(tx, actor, spaceId);
}

export interface EntryInput {
  date: Day;
  description: string;
  amount: Paise;
  category: string;
  paidById: string;
  split: SplitInput;
  /** Own account the money left, when the person adding this paid. */
  accountId: string | null;
  /** Own expense that is split now, instead of an account. */
  transactionId?: string | null;
}

export interface PaymentInput {
  date: Day;
  amount: Paise;
  fromId: string;
  toId: string;
  accountId: string | null;
}

async function checkPeople(tx: Transaction, spaceId: string, ids: string[]): Promise<void> {
  const wanted = [...new Set(ids)];
  const found = await tx.$count(splitPerson, and(eq(splitPerson.spaceId, spaceId), inArray(splitPerson.id, wanted)));
  if (found < wanted.length) throw new CoreError('invalid', 'Choose people of this group.');
}

type Details = Pick<
  typeof splitEntry.$inferInsert,
  'kind' | 'date' | 'description' | 'amount' | 'category' | 'paidById'
>;

/** Checks an expense or payment, and works out who it was for. */
async function prepare(tx: Transaction, spaceId: string, input: EntryInput | PaymentInput) {
  refuseFarAhead(input.date);
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0) {
    throw new CoreError('invalid', 'Enter an amount above zero.');
  }
  if ('split' in input) {
    const { date, description, amount, category, paidById } = input;
    const shares = splitAmount(amount, input.split);
    await checkPeople(tx, spaceId, [paidById, ...shares.map(share => share.personId)]);
    const details: Details = { kind: 'expense', date, description, amount, category, paidById };
    return { details, shares };
  }
  const { date, amount, fromId, toId } = input;
  if (fromId === toId) throw new CoreError('invalid', 'Choose two different people.');
  await checkPeople(tx, spaceId, [fromId, toId]);
  const details: Details = { kind: 'payment', date, description: 'Settled up', amount, category: '', paidById: fromId };
  return { details, shares: [{ personId: toId, amount }] };
}

export async function addShared(
  db: Database,
  actor: Actor,
  spaceId: string,
  input: EntryInput | PaymentInput
): Promise<{ id: string }> {
  return db.transaction(async tx => {
    const { name } = await lockGroup(tx, actor, spaceId, 'editor');
    const { details, shares } = await prepare(tx, spaceId, input);
    const [entry] = await tx
      .insert(splitEntry)
      .values({ ...details, spaceId, createdBy: actor.userId })
      .returning();
    await tx.insert(splitShare).values(shares.map(share => ({ ...share, entryId: entry!.id })));
    await landEntry(tx, actor, entry!);
    if ('split' in input && input.transactionId) await adopt(tx, actor, entry!, input.transactionId);
    else if (input.accountId) await recordOwnMoney(tx, actor, entry!, input.accountId);
    await audit(tx, actor, { action: 'split.add', spaceId, subjectId: entry!.id });

    const others = (await activePeople(tx, spaceId)).map(person => person.userId).filter(id => id !== actor.userId);
    const who = await nameOf(tx, actor.userId);
    await notify(tx, others, {
      category: 'people',
      title:
        details.kind === 'payment' ? `${who} settled up in ${name}` : `${who} added ${details.description} to ${name}`,
      link: `/splitting/${spaceId}`,
    });
    return { id: entry!.id };
  });
}

/** Finds an entry of a group someone belongs to, without telling others that it exists. */
async function lockEntry(tx: Transaction, actor: Actor, id: string, role: 'viewer' | 'editor') {
  const gone = () => new CoreError('missing', 'Shared expense not found.');
  const [seen] = await tx.select({ spaceId: splitEntry.spaceId }).from(splitEntry).where(eq(splitEntry.id, id));
  if (!seen) throw gone();
  await lockGroup(tx, actor, seen.spaceId, role).catch((error: unknown) => {
    throw error instanceof CoreError && error.kind === 'missing' ? gone() : error;
  });
  const [entry] = await tx.select().from(splitEntry).where(eq(splitEntry.id, id));
  return entry!;
}

export async function updateShared(
  db: Database,
  actor: Actor,
  id: string,
  input: EntryInput | PaymentInput
): Promise<void> {
  await db.transaction(async tx => {
    const before = await lockEntry(tx, actor, id, 'editor');
    if (before.voidedAt) throw new CoreError('missing', 'Shared expense not found.');
    const { details, shares } = await prepare(tx, before.spaceId, input);
    const old = await pictureOf(tx, 'split', before.spaceId, id);
    if (details.kind !== before.kind) throw new CoreError('invalid', 'An expense cannot become a payment.');
    const [entry] = await tx.update(splitEntry).set(details).where(eq(splitEntry.id, id)).returning();
    await tx.delete(splitShare).where(eq(splitShare.entryId, id));
    await tx.insert(splitShare).values(shares.map(share => ({ ...share, entryId: id })));
    await landEntry(tx, actor, entry!);
    await audit(tx, actor, { action: 'split.change', spaceId: before.spaceId, subjectId: id, before: old });
  });
}

/** Deletes an entry, or brings it back. Everyone's books follow. */
export async function setSharedDeleted(db: Database, actor: Actor, id: string, deleted: boolean): Promise<void> {
  await db.transaction(async tx => {
    const before = await lockEntry(tx, actor, id, 'editor');
    if ((before.voidedAt !== null) === deleted) return;
    const [entry] = await tx
      .update(splitEntry)
      .set({ voidedAt: deleted ? new Date() : null })
      .where(eq(splitEntry.id, id))
      .returning();
    await landEntry(tx, actor, entry!);
    await audit(tx, actor, {
      action: deleted ? 'split.delete' : 'split.restore',
      spaceId: before.spaceId,
      subjectId: id,
    });
  });
}

async function adopt(
  tx: Transaction,
  actor: Actor,
  entry: typeof splitEntry.$inferSelect,
  transactionId: string
): Promise<void> {
  const own = await ownExpense(tx, actor, transactionId);
  if (own.spaceId !== (await privateSpaceOf(tx, actor.userId))) {
    throw new CoreError('invalid', 'Only an expense of your private space can be split.');
  }
  const me = (await activePeople(tx, entry.spaceId)).find(person => person.userId === actor.userId);
  if (entry.paidById !== me?.id || (own.worth ?? own.amount) !== entry.amount || own.date !== entry.date) {
    throw new CoreError('invalid', 'The amount, date and payer must stay as they are in your transaction.');
  }
  await adoptMoney(tx, entry, actor.userId, transactionId);
}

/** Only ever touches the books of the person asking. */
async function recordOwnMoney(
  tx: Transaction,
  actor: Actor,
  entry: typeof splitEntry.$inferSelect,
  accountId: string | null
): Promise<void> {
  const me = (await activePeople(tx, entry.spaceId)).find(person => person.userId === actor.userId);
  const amount = me ? await moneyOf(tx, entry, me.id) : null;
  if (amount === null) throw new CoreError('invalid', 'You did not pay or receive money here.');
  await forgetMoney(tx, entry.id, actor.userId);
  await landMoney(tx, actor, entry, actor.userId, amount, accountId);
}

/** Bank transactions of the person asking that could be this payment. */
export async function moneyMatches(db: Queryable, actor: Actor, id: string): Promise<MoneyMatch[]> {
  refuseAi(actor);
  const gone = () => new CoreError('missing', 'Shared expense not found.');
  const [entry] = await db.select().from(splitEntry).where(eq(splitEntry.id, id));
  if (!entry || entry.voidedAt) throw gone();
  await requireGroup(db, actor, entry.spaceId, 'viewer').catch((error: unknown) => {
    throw error instanceof CoreError && error.kind === 'missing' ? gone() : error;
  });
  const me = (await activePeople(db, entry.spaceId)).find(person => person.userId === actor.userId);
  const amount = me ? await moneyOf(db, entry, me.id) : null;
  if (amount === null) return [];
  return db
    .select({
      id: ledgerTransaction.id,
      date: ledgerTransaction.date,
      description: ledgerTransaction.description,
      account: ledgerAccount.name,
      amount: posting.amount,
    })
    .from(ledgerTransaction)
    .innerJoin(posting, and(eq(posting.transactionId, ledgerTransaction.id), eq(posting.position, 0)))
    .innerJoin(ledgerAccount, eq(ledgerAccount.id, posting.accountId))
    .where(
      and(
        eq(ledgerTransaction.spaceId, await privateSpaceOf(db, actor.userId)),
        eq(ledgerTransaction.type, amount < 0 ? 'expense' : 'income'),
        eq(posting.amount, amount),
        isNull(posting.foreignAmount),
        isNull(ledgerTransaction.voidedAt),
        isNull(ledgerTransaction.moveId),
        isNull(ledgerTransaction.refundOf),
        eq(ledgerAccount.forSplitting, false),
        // An own expense keeps its day when it is split. Between people, a bank can take a few days.
        entry.kind === 'expense'
          ? eq(ledgerTransaction.date, entry.date)
          : sql`abs(${ledgerTransaction.date} - ${entry.date}::date) <= ${DAYS_APART}`,
        sql`not exists (select 1 from ${splitLink} where ${splitLink.transactionId} = ${ledgerTransaction.id})`
      )
    )
    .orderBy(sql`abs(${ledgerTransaction.date} - ${entry.date}::date)`, asc(ledgerTransaction.id))
    .limit(5);
}

/** The payment is a transaction that is already there, for example from a bank statement. So it is not counted twice. */
export async function recordMatch(db: Database, actor: Actor, id: string, transactionId: string): Promise<void> {
  await db.transaction(async tx => {
    const entry = await lockEntry(tx, actor, id, 'viewer');
    if (entry.voidedAt) throw new CoreError('missing', 'Shared expense not found.');
    await tx
      .select({ id: ledgerTransaction.id })
      .from(ledgerTransaction)
      .where(eq(ledgerTransaction.id, transactionId))
      .for('update');
    if (!(await moneyMatches(tx, actor, id)).some(match => match.id === transactionId)) {
      throw new CoreError('missing', 'Transaction not found.');
    }
    await forgetMoney(tx, id, actor.userId);
    if (entry.kind === 'expense') return adopt(tx, actor, entry, transactionId);
    if ((await tx.$count(billEvent, eq(billEvent.transactionId, transactionId))) > 0) {
      throw new CoreError('conflict', 'This paid a bill. Undo the payment under Bills and SIPs first.');
    }
    await linkMoney(tx, entry, actor.userId, transactionId);
  });
}

/** Says which own account the money left or reached. Without one, it is already recorded some other way. */
export async function recordMoney(db: Database, actor: Actor, id: string, accountId: string | null): Promise<void> {
  await db.transaction(async tx => {
    const entry = await lockEntry(tx, actor, id, 'viewer');
    if (entry.voidedAt) throw new CoreError('missing', 'Shared expense not found.');
    await recordOwnMoney(tx, actor, entry, accountId);
  });
}

export async function unrecordMoney(db: Database, actor: Actor, id: string): Promise<void> {
  await db.transaction(async tx => {
    await lockEntry(tx, actor, id, 'viewer');
    await forgetMoney(tx, id, actor.userId);
  });
}

export async function listShared(
  db: Queryable,
  actor: Actor,
  spaceId: string,
  query: { page: number; pageSize: number }
): Promise<Page<SharedEntry>> {
  await requireGroup(db, actor, spaceId, 'viewer');
  const matches = and(eq(splitEntry.spaceId, spaceId), isNull(splitEntry.voidedAt));
  const total = await db.$count(splitEntry, matches);
  const pageCount = Math.max(1, Math.ceil(total / query.pageSize));
  const page = Math.min(query.page, pageCount);
  const rows = await db
    .select({ entry: splitEntry, addedBy: authUser.name })
    .from(splitEntry)
    .innerJoin(authUser, eq(authUser.id, splitEntry.createdBy))
    .where(matches)
    .orderBy(desc(splitEntry.date), desc(splitEntry.createdAt), desc(splitEntry.id))
    .limit(query.pageSize)
    .offset((page - 1) * query.pageSize);
  const ids = rows.map(row => row.entry.id);
  const shares = ids.length === 0 ? [] : await db.select().from(splitShare).where(inArray(splitShare.entryId, ids));
  const links =
    ids.length === 0
      ? []
      : await db
          .select({ entryId: splitLink.entryId })
          .from(splitLink)
          .where(and(inArray(splitLink.entryId, ids), eq(splitLink.userId, actor.userId), eq(splitLink.part, 'money')));
  const me = (await activePeople(db, spaceId)).find(person => person.userId === actor.userId)?.id;
  return {
    rows: rows.map(({ entry, addedBy }): SharedEntry => {
      const own = shares.filter(share => share.entryId === entry.id);
      const isMine = entry.paidById === me || (entry.kind === 'payment' && own.some(share => share.personId === me));
      let money: SharedEntry['money'] = 'none';
      if (isMine) money = links.some(link => link.entryId === entry.id) ? 'done' : 'todo';
      return {
        id: entry.id,
        kind: entry.kind,
        date: entry.date,
        description: entry.description,
        category: entry.category,
        amount: entry.amount,
        paidById: entry.paidById,
        shares: own.map(({ personId, amount }) => ({ personId, amount })),
        addedBy,
        money,
      };
    }),
    total,
    page,
    pageCount,
  };
}
