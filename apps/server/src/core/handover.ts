import type {
  Handover,
  HandoverContent,
  HandoverFields,
  HandoverItem,
  HandoverNoteInput,
  HandoverState,
  Paise,
  VaultFields,
} from '@richebutler/contract';
import { and, asc, eq, inArray, isNotNull, isNull, ne, or } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { listAssets } from '@/core/assets';
import { listBills } from '@/core/bills';
import { CoreError } from '@/core/errors';
import { readFeatures, requireFeature } from '@/core/features';
import { getPortfolio } from '@/core/holdings';
import { requireContacts } from '@/core/invitations';
import { listAccounts } from '@/core/ledger';
import { nameOf, notify } from '@/core/notifications';
import type { FieldCipher } from '@/core/secrets';
import { listSpaces } from '@/core/spaces';
import { networkOf, vaultPlace } from '@/core/vault';
import type { Database, Queryable, Transaction } from '@/db/client';
import { newId } from '@/db/ids';
import {
  authUser,
  connection,
  handoverNote,
  handoverPlan,
  handoverTrustee,
  space,
  spaceMember,
  vaultItem,
} from '@/db/schema';
import { queueEmail } from '@/outbox';

// What the family finds when something happens to someone. A trusted person asks, the owner is warned again and again,
// and only when no answer comes for the whole time does it open. The owner can say no, or yes, on any day.

type Trustee = typeof handoverTrustee.$inferSelect;

const DAY = 24 * 60 * 60_000;
const MAX_TRUSTEES = 5;
/** Between the last warning and opening. It is sent late rather than never when the server was off. */
export const FINAL_DAYS = 3;
const REMIND_DAYS = 7;
/** After a no, so that nobody can be worn down by asking every day. */
const ASK_AGAIN_DAYS = 7;

/** Where these are saved. Part of their encryption. */
export const planPlace = (ownerId: string) => `handover_plan:${ownerId}`;
export const notePlace = (id: string) => `handover_note:${id}`;

const missing = () => new CoreError('missing', 'Not found.');
const inDays = (from: Date, days: number) => new Date(from.getTime() + days * DAY);

const stateOf = (row: Trustee): HandoverState => (row.openedAt ? 'open' : row.askedAt ? 'waiting' : 'idle');

/** Whether two people are still connected, or together in a family or group. Unlike contacts, it counts a blocked login. */
async function stillKnow(db: Queryable, one: string, two: string): Promise<boolean> {
  const connected = await db.$count(connection, and(eq(connection.userId, one), eq(connection.friendId, two)));
  if (connected > 0) return true;
  const other = alias(spaceMember, 'other');
  const [together] = await db
    .select({ id: space.id })
    .from(spaceMember)
    .innerJoin(space, and(eq(space.id, spaceMember.spaceId), ne(space.kind, 'private')))
    .innerJoin(other, and(eq(other.spaceId, space.id), eq(other.userId, two)))
    .where(eq(spaceMember.userId, one))
    .limit(1);
  return together !== undefined;
}

/** Banks, funds, insurers and provident funds ask for a nominee. A flat, a car, gold or a loan has none. */
const NOMINEE_KINDS = ['fd', 'rd', 'bonds', 'ppf', 'epf', 'nps', 'insurance'];

type Shown = 'own' | 'preview' | 'opened';

/**
 * Everything about one person's money that the family would need. `own` is the page where the person fills it in, and has
 * all accounts. The other two are what someone else gets: only the private space, and family accounts with a note.
 */
async function collect(
  db: Queryable,
  cipher: FieldCipher,
  ownerId: string,
  shown: Shown
): Promise<{ letter: string; showAmounts: boolean; checkedAt: Date | null } & Omit<HandoverContent, 'ownerName'>> {
  const owner: Actor = { userId: ownerId, via: 'app' };
  const open = <T>(data: string, place: string, fallback: T): T => {
    try {
      return JSON.parse(cipher.decrypt(data, place)) as T;
    } catch {
      // One unreadable entry must not hide all the others.
      return fallback;
    }
  };
  const [plan] = await db.select().from(handoverPlan).where(eq(handoverPlan.ownerId, ownerId));
  const { letter } = plan ? open(plan.data, planPlace(ownerId), { letter: '' }) : { letter: '' };
  const showAmounts = plan?.showAmounts ?? true;
  const notes = (await db.select().from(handoverNote).where(eq(handoverNote.ownerId, ownerId))).map(row => ({
    ...row,
    ...open<{ title: string; fields: HandoverFields }>(row.data, notePlace(row.id), { title: '', fields: {} }),
  }));
  const privateId = (await listSpaces(db, owner)).find(item => item.kind === 'private')?.id;
  const features = await readFeatures(db);
  const saved = features.vault ? await db.select().from(vaultItem).where(eq(vaultItem.ownerId, ownerId)) : [];
  const secrets = new Map(saved.map(row => [row.id, open<VaultFields>(row.data, vaultPlace(row.id), {})]));
  const assets = new Map((await listAssets(db, owner, 'all')).map(item => [item.accountId, item]));
  const holdings = (await getPortfolio(db, owner, 'all')).holdings.filter(item => item.units > 0);
  // Someone who may see the sums of the owner still has no business with those of the rest of the family.
  const amount = (value: Paise, isPrivate: boolean) => (shown === 'own' || (showAmounts && isPrivate) ? value : null);

  const items = (await listAccounts(db, owner, 'all')).flatMap((account): HandoverItem[] => {
    const note = notes.find(item => item.accountId === account.id);
    const asset = assets.get(account.id);
    const isPrivate = account.spaceId === privateId;
    if (asset?.closedOn) return [];
    // Everyone has a wallet in the app. An empty one tells the family nothing.
    if (account.kind === 'cash' && account.balance === 0 && !note) return [];
    if (shown !== 'own' && !isPrivate && !note) return [];
    const parts = holdings.filter(item => item.accountId === account.id);
    const own = saved.find(row => row.kind === 'account' && row.accountId === account.id);
    const details = own ? secrets.get(own.id)! : null;
    const fields = note?.fields ?? {};
    return [
      {
        noteId: note?.id ?? null,
        accountId: account.id,
        name: account.name,
        kind: account.kind,
        assetKind: asset?.kind ?? null,
        holder: account.holder,
        spaceName: isPrivate ? null : account.spaceName,
        amount: amount(account.balance, isPrivate),
        provider: asset?.provider ?? null,
        maturesOn: asset?.maturesOn ?? null,
        parts: parts.map(item => ({
          name: item.folio ? `${item.name}, folio ${item.folio}` : item.name,
          amount: amount(item.value, isPrivate),
        })),
        fields,
        nominee: fields.nominee ?? details?.nominee ?? null,
        needsNominee:
          account.kind === 'bank' ||
          (account.kind === 'investment' && (asset ? NOMINEE_KINDS.includes(asset.kind) : true)),
        bank:
          details && shown !== 'own'
            ? {
                accountNumber: details.accountNumber,
                ifsc: details.ifsc,
                branch: details.branch,
                customerId: details.customerId,
                phone: details.phone,
              }
            : null,
      },
    ];
  });
  items.sort((a, b) => Math.abs(b.amount ?? 0) - Math.abs(a.amount ?? 0) || a.name.localeCompare(b.name));
  const others = notes
    .filter(note => !note.accountId)
    .map((note): HandoverItem => ({
      noteId: note.id,
      accountId: null,
      name: note.title,
      kind: null,
      assetKind: null,
      holder: null,
      spaceName: null,
      amount: null,
      provider: null,
      maturesOn: null,
      parts: [],
      fields: note.fields,
      nominee: note.fields.nominee ?? null,
      needsNominee: false,
      bank: null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const bills = shown === 'own' || !features.bills || !privateId ? [] : await listBills(db, owner, privateId);
  return {
    letter,
    showAmounts,
    checkedAt: plan?.checkedAt ?? null,
    items: [...items, ...others],
    cards:
      shown === 'own'
        ? []
        : saved
            .filter(row => row.kind === 'card')
            .map(row => {
              const { number } = secrets.get(row.id)!;
              return {
                label: row.label,
                ending: number ? number.slice(-4) : null,
                network: number ? networkOf(number) : null,
              };
            }),
    payments: bills.flatMap(({ name, kind, amount: usual, nextDue, account }) =>
      nextDue && kind !== 'income' ? [{ name, kind, amount: amount(usual, true), nextDue, account }] : []
    ),
  };
}

/** Everything on the page: what the person wrote down, whom they trust, and who trusts them. */
export async function getHandover(db: Queryable, cipher: FieldCipher, actor: Actor): Promise<Handover> {
  refuseAi(actor);
  await requireFeature(db, 'handover');
  const { letter, showAmounts, checkedAt, items } = await collect(db, cipher, actor.userId, 'own');
  const trustees = await db
    .select({ row: handoverTrustee, name: authUser.name })
    .from(handoverTrustee)
    .innerJoin(authUser, eq(authUser.id, handoverTrustee.userId))
    .where(eq(handoverTrustee.ownerId, actor.userId))
    .orderBy(asc(authUser.name));
  const from = await db
    .select({ row: handoverTrustee, name: authUser.name })
    .from(handoverTrustee)
    .innerJoin(authUser, eq(authUser.id, handoverTrustee.ownerId))
    .where(eq(handoverTrustee.userId, actor.userId))
    .orderBy(asc(authUser.name));
  const known = [];
  for (const item of from) if (await stillKnow(db, item.row.ownerId, actor.userId)) known.push(item);
  return {
    letter,
    showAmounts,
    checkedAt: checkedAt?.toISOString() ?? null,
    items,
    trustees: trustees.map(({ row, name }) => ({
      userId: row.userId,
      name,
      waitDays: row.waitDays,
      state: stateOf(row),
      askedAt: row.askedAt?.toISOString() ?? null,
      opensAt: row.openedAt ? null : (row.opensAt?.toISOString() ?? null),
    })),
    from: known.map(({ row, name }) => {
      const again = row.refusedAt && inDays(row.refusedAt, ASK_AGAIN_DAYS);
      return {
        ownerId: row.ownerId,
        ownerName: name,
        waitDays: row.waitDays,
        state: stateOf(row),
        opensAt: row.openedAt ? null : (row.opensAt?.toISOString() ?? null),
        askAgainAt: again && again > new Date() ? again.toISOString() : null,
      };
    }),
  };
}

export async function savePlan(
  db: Database,
  cipher: FieldCipher,
  actor: Actor,
  { letter, showAmounts }: { letter: string; showAmounts: boolean }
): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    await requireFeature(tx, 'handover');
    const data = cipher.encrypt(JSON.stringify({ letter: letter.trim() }), planPlace(actor.userId));
    const values = { data, showAmounts, checkedAt: new Date() };
    await tx
      .insert(handoverPlan)
      .values({ ownerId: actor.userId, ...values })
      .onConflictDoUpdate({ target: handoverPlan.ownerId, set: values });
    await audit(tx, actor, { action: 'handover.change' });
  });
}

/** Saves what the family should know about an account, or about something that is not in the app. */
export async function saveNote(
  db: Database,
  cipher: FieldCipher,
  actor: Actor,
  { id, accountId, title, fields: typed }: HandoverNoteInput
): Promise<{ id: string }> {
  refuseAi(actor);
  const fields = Object.fromEntries(
    Object.entries(typed).flatMap(([name, value]) => (value?.trim() ? [[name, value.trim()]] : []))
  ) as HandoverFields;
  return db.transaction(async tx => {
    await requireFeature(tx, 'handover');
    if (accountId) {
      const seen = await listAccounts(tx, actor, 'all');
      if (!seen.some(account => account.id === accountId)) throw new CoreError('missing', 'Account not found.');
    } else if (!title.trim()) throw new CoreError('invalid', 'Enter a name.');
    if (accountId && !Object.values(fields).some(value => value?.trim())) {
      throw new CoreError('invalid', 'Enter at least one detail.');
    }
    const own = eq(handoverNote.ownerId, actor.userId);
    const [before] = await tx
      .select({ id: handoverNote.id })
      .from(handoverNote)
      .where(
        and(
          own,
          accountId
            ? eq(handoverNote.accountId, accountId)
            : and(eq(handoverNote.id, id ?? newId()), isNull(handoverNote.accountId))
        )
      )
      .for('update');
    if (id && !before) throw missing();
    const noteId = before?.id ?? newId();
    const text = JSON.stringify({ title: accountId ? '' : title.trim(), fields });
    const data = cipher.encrypt(text, notePlace(noteId));
    if (before) {
      await tx.update(handoverNote).set({ data, updatedAt: new Date() }).where(eq(handoverNote.id, noteId));
    } else await tx.insert(handoverNote).values({ id: noteId, ownerId: actor.userId, accountId, data });
    await audit(tx, actor, { action: 'handover.change', subjectId: noteId });
    return { id: noteId };
  });
}

export async function removeNote(db: Database, actor: Actor, id: string): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    const removed = await tx
      .delete(handoverNote)
      .where(and(eq(handoverNote.id, id), eq(handoverNote.ownerId, actor.userId)))
      .returning({ id: handoverNote.id });
    if (removed.length === 0) throw missing();
    await audit(tx, actor, { action: 'handover.change', subjectId: id });
  });
}

/** Trusts someone, or changes how long they have to wait. A running request keeps its day, unless it gets later. */
export async function saveTrustee(db: Database, actor: Actor, userId: string, waitDays: number): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    await requireFeature(tx, 'handover');
    // One at a time for each person, so the limit holds.
    await tx.select({ id: authUser.id }).from(authUser).where(eq(authUser.id, actor.userId)).for('update');
    const [before] = await tx.select().from(handoverTrustee).where(pair(actor.userId, userId));
    if (before) {
      const later = before.askedAt && !before.openedAt ? inDays(before.askedAt, waitDays) : null;
      await tx
        .update(handoverTrustee)
        .set({ waitDays, ...(later && later > before.opensAt! && { opensAt: later, finalWarningAt: null }) })
        .where(pair(actor.userId, userId));
    } else {
      await requireContacts(tx, actor, [userId]);
      if ((await tx.$count(handoverTrustee, eq(handoverTrustee.ownerId, actor.userId))) >= MAX_TRUSTEES) {
        throw new CoreError('conflict', `You can trust up to ${MAX_TRUSTEES} people with this.`);
      }
      await tx.insert(handoverTrustee).values({ ownerId: actor.userId, userId, waitDays });
      await notify(tx, [userId], {
        category: 'people',
        title: `${await nameOf(tx, actor.userId)} trusts you with their handover`,
        body: 'If something happens to them, you can ask to read what the family needs to know.',
        link: '/handover',
      });
    }
    const detail = { with: userId, days: String(waitDays) };
    await audit(tx, actor, { action: 'handover.trust', subjectId: actor.userId, detail });
  });
}

const pair = (ownerId: string, userId: string) =>
  and(eq(handoverTrustee.ownerId, ownerId), eq(handoverTrustee.userId, userId));

/** Everything a request leaves behind. */
const CLOSED = {
  askedAt: null,
  opensAt: null,
  remindedAt: null,
  finalWarningAt: null,
  openedAt: null,
  readNoticeAt: null,
};

async function lockPair(tx: Transaction, ownerId: string, userId: string): Promise<Trustee> {
  const [found] = await tx.select().from(handoverTrustee).where(pair(ownerId, userId)).for('update');
  if (!found) throw missing();
  return found;
}

export async function removeTrustee(db: Database, actor: Actor, userId: string): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    await lockPair(tx, actor.userId, userId);
    await tx.delete(handoverTrustee).where(pair(actor.userId, userId));
    await audit(tx, actor, { action: 'handover.untrust', subjectId: actor.userId, detail: { with: userId } });
  });
}

/** Yes opens it at once. No ends a request, and also closes what was open already. */
export async function answerHandover(db: Database, actor: Actor, userId: string, allow: boolean): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    // Saying no works even while the feature is off.
    if (allow) await requireFeature(tx, 'handover');
    const row = await lockPair(tx, actor.userId, userId);
    if (!row.askedAt && !row.openedAt) throw new CoreError('conflict', 'Nobody is asking any more.');
    const now = new Date();
    await tx
      .update(handoverTrustee)
      .set(allow ? { openedAt: now, refusedAt: null, readNoticeAt: null } : { ...CLOSED, refusedAt: now })
      .where(pair(actor.userId, userId));
    const action = allow ? 'handover.allow' : 'handover.refuse';
    await audit(tx, actor, { action, subjectId: actor.userId, detail: { with: userId } });
    const name = await nameOf(tx, actor.userId);
    await notify(tx, [userId], {
      category: 'people',
      title: allow ? `${name} opened their handover for you` : `${name} answered, and their handover stays closed`,
      link: '/handover',
    });
  });
}

/** Tells the owner in every way there is. These cannot be turned off. */
async function warn(
  tx: Transaction,
  ownerId: string,
  title: string,
  body: string,
  { emailReady, appUrl }: MailOptions
): Promise<void> {
  await notify(tx, [ownerId], { category: 'security', title, body, link: '/handover' });
  if (!emailReady) return;
  const [owner] = await tx.select({ email: authUser.email }).from(authUser).where(eq(authUser.id, ownerId));
  const text = `${title}\n\n${body}\n\nAnswer here: ${new URL('/handover', appUrl).href}\n`;
  await queueEmail(tx, { to: owner!.email, subject: title, text });
}

export interface MailOptions {
  appUrl: string;
  emailReady: boolean;
}

export async function askForHandover(db: Database, actor: Actor, ownerId: string, options: MailOptions): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    await requireFeature(tx, 'handover');
    const row = await lockPair(tx, ownerId, actor.userId);
    if (!(await stillKnow(tx, ownerId, actor.userId))) throw missing();
    if (row.askedAt || row.openedAt) throw new CoreError('conflict', 'You have asked already.');
    const now = new Date();
    if (row.refusedAt && inDays(row.refusedAt, ASK_AGAIN_DAYS) > now) {
      throw new CoreError('conflict', `You got an answer already. Ask again after ${ASK_AGAIN_DAYS} days.`);
    }
    const [owner] = await tx.select({ blockedAt: authUser.blockedAt }).from(authUser).where(eq(authUser.id, ownerId));
    if (owner!.blockedAt) {
      throw new CoreError(
        'conflict',
        'This login is blocked, so nobody could say no. A server admin has to unblock it.'
      );
    }
    const opensAt = inDays(now, row.waitDays);
    await tx
      .update(handoverTrustee)
      .set({ ...CLOSED, askedAt: now, opensAt, remindedAt: now, refusedAt: null })
      .where(pair(ownerId, actor.userId));
    await audit(tx, actor, { action: 'handover.ask', subjectId: ownerId, detail: { with: actor.userId } });
    const name = await nameOf(tx, actor.userId);
    const body = `It opens in ${row.waitDays} days, unless you say no.`;
    await warn(tx, ownerId, `${name} asks to read your handover`, body, options);
  });
}

export async function takeBackAsk(db: Database, actor: Actor, ownerId: string): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    const row = await lockPair(tx, ownerId, actor.userId);
    if (!row.askedAt || row.openedAt) throw new CoreError('conflict', 'There is no open request.');
    await tx.update(handoverTrustee).set(CLOSED).where(pair(ownerId, actor.userId));
    await audit(tx, actor, { action: 'handover.unask', subjectId: ownerId, detail: { with: actor.userId } });
    const title = `${await nameOf(tx, actor.userId)} took back the request for your handover`;
    await notify(tx, [ownerId], { category: 'security', title, link: '/handover' });
  });
}

/** What someone else would get, for the owner to look at or print. */
export async function previewHandover(db: Database, cipher: FieldCipher, actor: Actor): Promise<HandoverContent> {
  refuseAi(actor);
  return db.transaction(async tx => {
    await requireFeature(tx, 'handover');
    await audit(tx, actor, { action: 'handover.preview', subjectId: actor.userId });
    return contentOf(tx, cipher, actor.userId, 'preview');
  });
}

async function contentOf(db: Queryable, cipher: FieldCipher, ownerId: string, shown: Shown): Promise<HandoverContent> {
  const { letter, items, cards, payments } = await collect(db, cipher, ownerId, shown);
  return { ownerName: await nameOf(db, ownerId), letter, items, cards, payments };
}

/** Every look is written down, and the owner is told about it once a day. */
export async function readHandover(
  db: Database,
  cipher: FieldCipher,
  actor: Actor,
  ownerId: string
): Promise<HandoverContent> {
  refuseAi(actor);
  return db.transaction(async tx => {
    await requireFeature(tx, 'handover');
    const row = await lockPair(tx, ownerId, actor.userId);
    if (!row.openedAt || !(await stillKnow(tx, ownerId, actor.userId))) throw missing();
    const content = await contentOf(tx, cipher, ownerId, 'opened');
    await audit(tx, actor, { action: 'handover.read', subjectId: ownerId, detail: { with: actor.userId } });
    const now = new Date();
    if (!row.readNoticeAt || inDays(row.readNoticeAt, 1) <= now) {
      const title = `${await nameOf(tx, actor.userId)} read your handover`;
      const body = 'You can close it again at any time.';
      await notify(tx, [ownerId], { category: 'security', title, body, link: '/handover' });
      await tx.update(handoverTrustee).set({ readNoticeAt: now }).where(pair(ownerId, actor.userId));
    }
    return content;
  });
}

/**
 * Ends the trust between two people who parted, in both directions. Otherwise something that was open would be open again
 * the day they connect again.
 */
export async function endTrust(tx: Transaction, one: string, two: string): Promise<void> {
  if (await stillKnow(tx, one, two)) return;
  await tx.delete(handoverTrustee).where(or(pair(one, two), pair(two, one)));
}

/** Run every hour. Warns owners who have not answered, and opens what nobody said no to. */
export async function runHandovers(db: Database, options: MailOptions & { now?: Date }): Promise<void> {
  const { now = new Date() } = options;
  if (!(await readFeatures(db)).handover) return;
  // Someone can also have left the only family or group they had together.
  const all = await db
    .select({ ownerId: handoverTrustee.ownerId, userId: handoverTrustee.userId })
    .from(handoverTrustee);
  for (const { ownerId, userId } of all) await db.transaction(tx => endTrust(tx, ownerId, userId));
  const waiting = await db
    .select({ ownerId: handoverTrustee.ownerId, userId: handoverTrustee.userId })
    .from(handoverTrustee)
    .where(and(isNotNull(handoverTrustee.askedAt), isNull(handoverTrustee.openedAt)));
  let failed = 0;
  for (const { ownerId, userId } of waiting) {
    // One that fails must not keep the others from being warned.
    await db
      .transaction(async tx => {
        const [row] = await tx.select().from(handoverTrustee).where(pair(ownerId, userId)).for('update');
        if (!row?.askedAt || row.openedAt) return;
        const set = (values: Partial<Trustee>) => tx.update(handoverTrustee).set(values).where(pair(ownerId, userId));
        const [owner] = await tx
          .select({ blockedAt: authUser.blockedAt })
          .from(authUser)
          .where(eq(authUser.id, ownerId));
        if (owner!.blockedAt) {
          // Someone who cannot log in cannot say no. The whole time starts again once they can.
          return void (await set({ opensAt: inDays(now, row.waitDays), finalWarningAt: null }));
        }
        const name = await nameOf(tx, userId);
        if (row.finalWarningAt && row.opensAt! <= now) {
          await set({ openedAt: now });
          // The database keeps this in the name of the one who asked, because nobody else did anything.
          const actor: Actor = { userId, via: 'app' };
          await audit(tx, actor, { action: 'handover.open', subjectId: ownerId, detail: { with: userId } });
          await warn(tx, ownerId, `${name} can now read your handover`, 'You can close it again at any time.', options);
          const title = `The handover of ${await nameOf(tx, ownerId)} is open for you`;
          await notify(tx, [userId], { category: 'people', title, link: '/handover' });
        } else if (!row.finalWarningAt && row.opensAt! <= inDays(now, FINAL_DAYS)) {
          const earliest = inDays(now, FINAL_DAYS);
          await set({ finalWarningAt: now, remindedAt: now, opensAt: earliest });
          const body = `It opens in ${FINAL_DAYS} days. Say no if you are fine.`;
          await warn(tx, ownerId, `Last warning: ${name} is about to read your handover`, body, options);
        } else if (!row.finalWarningAt && inDays(row.remindedAt ?? row.askedAt, REMIND_DAYS) <= now) {
          await set({ remindedAt: now });
          const left = Math.max(2, Math.ceil((row.opensAt!.getTime() - now.getTime()) / DAY));
          const body = `It opens in ${left} days, unless you say no.`;
          await warn(tx, ownerId, `${name} still waits to read your handover`, body, options);
        }
      })
      .catch((error: Error) => {
        console.error('A handover could not be checked:', error.message.split('\n')[0]);
        failed++;
      });
  }
  await remindToCheck(db, now);
  if (failed > 0) throw new Error(`${failed} handovers could not be checked`);
}

const CHECK_DAYS = 365;

/** Once a year, because accounts and papers move. */
async function remindToCheck(db: Database, now: Date): Promise<void> {
  const plans = await db
    .select({ ownerId: handoverPlan.ownerId, checkedAt: handoverPlan.checkedAt })
    .from(handoverPlan)
    .where(inArray(handoverPlan.ownerId, db.select({ id: handoverTrustee.ownerId }).from(handoverTrustee)));
  for (const { ownerId, checkedAt } of plans) {
    if (inDays(checkedAt, CHECK_DAYS) > now) continue;
    await notify(db, [ownerId], {
      category: 'people',
      title: 'Is your handover still right?',
      body: 'You looked at it a year ago. Check the nominees and where the papers are.',
      link: '/handover',
      onceKey: `handover:${checkedAt.toISOString().slice(0, 10)}`,
    });
  }
}
