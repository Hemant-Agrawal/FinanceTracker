import type { VaultAccess, VaultFields, VaultInput, VaultItem, VaultShare } from '@richebutler/contract';
import { and, desc, eq, gt, inArray, isNull, like, or, sql } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { CoreError } from '@/core/errors';
import { requireFeature } from '@/core/features';
import { listContacts, requireContacts } from '@/core/invitations';
import { nameOf, notify } from '@/core/notifications';
import type { FieldCipher } from '@/core/secrets';
import { visibleSpaces } from '@/core/spaces';
import type { Database, Queryable, Transaction } from '@/db/client';
import { newId } from '@/db/ids';
import { auditLog, authUser, ledgerAccount, vaultItem, vaultShare } from '@/db/schema';
import { queueEmail } from '@/outbox';

type Row = typeof vaultItem.$inferSelect;

const REVEALS_PER_HOUR = 60;
/** Where a saved entry belongs. Part of its encryption. */
export const vaultPlace = (id: string) => `vault_item:${id}`;
const missing = () => new CoreError('missing', 'Details not found.');

const read = (cipher: FieldCipher, row: Row) => JSON.parse(cipher.decrypt(row.data, vaultPlace(row.id))) as VaultFields;

/** From anywhere in the world, with spaces, dashes and a plus sign as people write them. */
const isPhone = (text: string) => /^\+?[\d ()-]+$/.test(text) && /^\d{7,15}$/.test(text.replace(/\D/g, ''));

/** Catches a mistyped card number. Every real one passes this check. */
function isCardNumber(digits: string): boolean {
  if (!/^\d{12,19}$/.test(digits)) return false;
  let sum = 0;
  [...digits].reverse().forEach((digit, index) => {
    const value = Number(digit) * (index % 2 === 1 ? 2 : 1);
    sum += value > 9 ? value - 9 : value;
  });
  return sum % 10 === 0;
}

export function networkOf(digits: string): string | null {
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'American Express';
  return /^(60|65|81|82|508|353|356)/.test(digits) ? 'RuPay' : null;
}

const CARD_ONLY = ['number', 'expiry'];
const CARD_FIELDS = [...CARD_ONLY, 'holderName', 'note'];

/** Tidies up what was typed, and refuses what cannot be right. What does not fit the kind is left out. */
function clean(input: VaultInput): VaultFields {
  const fits = (name: string) => (input.kind === 'card' ? CARD_FIELDS.includes(name) : !CARD_ONLY.includes(name));
  const fields = Object.fromEntries(
    Object.entries(input.fields).flatMap(([name, value]) => (value?.trim() && fits(name) ? [[name, value.trim()]] : []))
  ) as VaultFields;
  if (input.kind === 'card') {
    const digits = (fields.number ?? '').replace(/[\s-]/g, '');
    if (!isCardNumber(digits)) throw new CoreError('invalid', 'This card number has a typing mistake.');
    if (fields.expiry && !/^(0[1-9]|1[0-2])\/\d{2}$/.test(fields.expiry)) {
      throw new CoreError('invalid', 'Enter the expiry as month and year, such as 08/29.');
    }
    return { ...fields, number: digits };
  }
  if (fields.accountNumber) fields.accountNumber = fields.accountNumber.replace(/\s/g, '');
  if (fields.ifsc) {
    fields.ifsc = fields.ifsc.toUpperCase();
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(fields.ifsc)) {
      throw new CoreError('invalid', 'An IFSC has 11 characters, such as HDFC0001234.');
    }
  }
  if (fields.phone && !isPhone(fields.phone)) {
    throw new CoreError('invalid', 'Enter the mobile number with digits only, such as 98765 43210.');
  }
  if (fields.accountNumber && !/^(?=(.*\d){3})[\dA-Z /-]{4,40}$/i.test(fields.accountNumber)) {
    throw new CoreError('invalid', 'This account number has a typing mistake.');
  }
  if (fields.upiId && !/^[\w.-]+@[\w.-]+$/.test(fields.upiId)) {
    throw new CoreError('invalid', 'Enter the UPI ID in full, such as name@bank.');
  }
  if (Object.keys(fields).length === 0) throw new CoreError('invalid', 'Enter at least one detail.');
  return fields;
}

const stillShared = or(isNull(vaultShare.expiresAt), gt(vaultShare.expiresAt, sql`now()`));

/** What this person may see: their own, and what someone they still know shares with them. */
async function visibleRows(db: Queryable, actor: Actor): Promise<Row[]> {
  const own = await db.select().from(vaultItem).where(eq(vaultItem.ownerId, actor.userId));
  const known = (await listContacts(db, actor)).map(contact => contact.id);
  if (known.length === 0) return own;
  const shared = await db
    .select({ item: vaultItem })
    .from(vaultShare)
    .innerJoin(vaultItem, eq(vaultItem.id, vaultShare.itemId))
    .where(and(eq(vaultShare.userId, actor.userId), stillShared, inArray(vaultItem.ownerId, known)));
  return [...own, ...shared.map(row => row.item)];
}

/** Everything is masked here. Only the last four digits and the bank's branch leave the server without a reveal. */
export async function listVault(db: Queryable, cipher: FieldCipher, actor: Actor): Promise<VaultItem[]> {
  refuseAi(actor);
  await requireFeature(db, 'vault');
  const rows = await visibleRows(db, actor);
  if (rows.length === 0) return [];
  const shares = await db
    .select({ itemId: vaultShare.itemId, userId: authUser.id, name: authUser.name, expiresAt: vaultShare.expiresAt })
    .from(vaultShare)
    .innerJoin(authUser, eq(authUser.id, vaultShare.userId))
    .where(
      and(
        inArray(
          vaultShare.itemId,
          rows.map(row => row.id)
        ),
        stillShared
      )
    );
  const owners = await db
    .select({ id: authUser.id, name: authUser.name })
    .from(authUser)
    .where(inArray(authUser.id, [...new Set(rows.map(row => row.ownerId))]));
  return rows
    .map((row): VaultItem => {
      const isMine = row.ownerId === actor.userId;
      const base = {
        id: row.id,
        kind: row.kind,
        label: row.label,
        cardType: row.cardType,
        // The account itself stays the owner's business.
        accountId: isMine ? row.accountId : null,
        isMine,
        ownerName: owners.find(owner => owner.id === row.ownerId)!.name,
        shares: isMine
          ? shares
              .filter(share => share.itemId === row.id)
              .map(({ userId, name, expiresAt }) => ({ userId, name, expiresAt: expiresAt?.toISOString() ?? null }))
          : [],
      };
      try {
        const fields = read(cipher, row);
        const number = row.kind === 'card' ? fields.number : fields.accountNumber;
        return {
          ...base,
          ending: number ? number.slice(-4) : null,
          network: row.kind === 'card' && number ? networkOf(number) : null,
          ifsc: fields.ifsc ?? null,
          branch: fields.branch ?? null,
          problem: null,
        };
      } catch (error) {
        // One unreadable entry must not hide all the others.
        const problem = error instanceof CoreError ? error.message : 'These details cannot be read.';
        return { ...base, ending: null, network: null, ifsc: null, branch: null, problem };
      }
    })
    .sort((a, b) => Number(b.isMine) - Number(a.isMine) || a.label.localeCompare(b.label));
}

async function ownItem(tx: Transaction, actor: Actor, id: string): Promise<Row> {
  refuseAi(actor);
  await requireFeature(tx, 'vault');
  const [found] = await tx
    .select()
    .from(vaultItem)
    .where(and(eq(vaultItem.id, id), eq(vaultItem.ownerId, actor.userId)))
    .for('update');
  if (!found) throw missing();
  return found;
}

/** An account can be linked by anyone who sees it. The details still belong to whoever wrote them down. */
async function checkAccount(tx: Transaction, actor: Actor, accountId: string): Promise<void> {
  const spaceIds = await visibleSpaces(tx, actor, 'all');
  const [found] = await tx
    .select({ kind: ledgerAccount.kind })
    .from(ledgerAccount)
    .where(and(eq(ledgerAccount.id, accountId), inArray(ledgerAccount.spaceId, spaceIds)));
  if (!found || ['income', 'expense', 'equity'].includes(found.kind)) {
    throw new CoreError('missing', 'Account not found.');
  }
}

export async function saveVaultItem(
  db: Database,
  cipher: FieldCipher,
  actor: Actor,
  id: string | null,
  input: VaultInput
): Promise<{ id: string }> {
  refuseAi(actor);
  const fields = clean(input);
  return db.transaction(async tx => {
    await requireFeature(tx, 'vault');
    const { kind, label, accountId } = input;
    const cardType = input.kind === 'card' ? input.cardType : null;
    if (kind === 'account' && !accountId) throw new CoreError('invalid', 'Choose the account these details are for.');
    if (accountId) await checkAccount(tx, actor, accountId);
    if (id) {
      const before = await ownItem(tx, actor, id);
      if (before.kind !== kind) throw new CoreError('invalid', 'A card cannot become an account.');
      const data = cipher.encrypt(JSON.stringify(fields), vaultPlace(id));
      await tx
        .update(vaultItem)
        .set({ label, accountId, cardType, data, updatedAt: new Date() })
        .where(eq(vaultItem.id, id));
      await audit(tx, actor, { action: 'vault.change', subjectId: id });
      return { id };
    }
    if (kind === 'account') {
      const same = and(eq(vaultItem.ownerId, actor.userId), eq(vaultItem.accountId, accountId!));
      if ((await tx.$count(vaultItem, and(same, eq(vaultItem.kind, 'account')))) > 0) {
        throw new CoreError('conflict', 'You already saved details for this account. Change those instead.');
      }
    }
    const created = newId();
    const data = cipher.encrypt(JSON.stringify(fields), vaultPlace(created));
    await tx.insert(vaultItem).values({ id: created, ownerId: actor.userId, kind, label, accountId, cardType, data });
    await audit(tx, actor, { action: 'vault.add', subjectId: created });
    return { id: created };
  });
}

export async function deleteVaultItem(db: Database, actor: Actor, id: string): Promise<void> {
  await db.transaction(async tx => {
    await ownItem(tx, actor, id);
    await tx.delete(vaultItem).where(eq(vaultItem.id, id));
    await audit(tx, actor, { action: 'vault.delete', subjectId: id });
  });
}

/** Sets who may reveal an item, and until when. Anyone left out can no longer see it at all. */
export async function shareVaultItem(
  db: Database,
  actor: Actor,
  id: string,
  shares: Pick<VaultShare, 'userId' | 'expiresAt'>[]
): Promise<void> {
  await db.transaction(async tx => {
    const item = await ownItem(tx, actor, id);
    const people = await requireContacts(
      tx,
      actor,
      shares.map(share => share.userId)
    );
    if (shares.some(share => share.expiresAt && new Date(share.expiresAt) <= new Date())) {
      throw new CoreError('invalid', 'Choose an end that is still ahead.');
    }
    const before = await tx.delete(vaultShare).where(eq(vaultShare.itemId, id)).returning();
    if (shares.length > 0) {
      await tx.insert(vaultShare).values(
        shares.map(({ userId, expiresAt }) => ({
          itemId: id,
          userId,
          expiresAt: expiresAt ? new Date(expiresAt) : null,
        }))
      );
    }
    const added = people.filter(person => !before.some(share => share.userId === person.id));
    const removed = before.filter(share => !shares.some(kept => kept.userId === share.userId));
    for (const person of added) {
      await audit(tx, actor, { action: 'vault.share', subjectId: id, detail: { with: person.id } });
    }
    for (const share of removed) {
      await audit(tx, actor, { action: 'vault.unshare', subjectId: id, detail: { with: share.userId } });
    }
    await notify(
      tx,
      added.map(person => person.id),
      {
        category: 'people',
        title: `${await nameOf(tx, actor.userId)} shared ${item.kind === 'card' ? 'a card' : 'account details'} with you`,
        link: '/cards',
      }
    );
  });
}

/**
 * Shows everything once. Each time is written down where it cannot be removed. When it is someone else, the owner is told
 * in the app and, if the server can send email, by email too. All of it happens together or not at all.
 */
export async function revealVaultItem(
  db: Database,
  cipher: FieldCipher,
  actor: Actor,
  id: string,
  emailReady = false
): Promise<VaultFields> {
  refuseAi(actor);
  return db.transaction(async tx => {
    await requireFeature(tx, 'vault');
    const item = (await visibleRows(tx, actor)).find(row => row.id === id);
    if (!item) throw missing();
    const recent = await tx.$count(
      auditLog,
      and(
        eq(auditLog.userId, actor.userId),
        eq(auditLog.action, 'vault.reveal'),
        gt(auditLog.at, new Date(Date.now() - 3_600_000))
      )
    );
    if (recent >= REVEALS_PER_HOUR) throw new CoreError('forbidden', 'Too many reveals in an hour. Try again later.');
    const fields = read(cipher, item);
    await audit(tx, actor, { action: 'vault.reveal', subjectId: id });
    if (item.ownerId !== actor.userId) {
      const title = `${await nameOf(tx, actor.userId)} looked at ${item.label}`;
      const body = 'You can stop sharing it at any time.';
      await notify(tx, [item.ownerId], { category: 'security', title, body, link: '/cards' });
      const [owner] = await tx.select().from(authUser).where(eq(authUser.id, item.ownerId));
      if (emailReady && !owner!.blockedAt) {
        const text = `${title} in RicheButler, just now.\n\n${body} If you did not expect this, do it now under Cards and details.`;
        await queueEmail(tx, { to: owner!.email, subject: title, text });
      }
    }
    return fields;
  });
}

/**
 * Who looked and what changed, newest first. The owner sees all of it. Whoever it is shared with sees their own part:
 * when it was shared with them, and each of their own looks, but not who else has it.
 */
export async function listVaultAccess(db: Database, actor: Actor, id: string): Promise<VaultAccess[]> {
  return db.transaction(async tx => {
    refuseAi(actor);
    await requireFeature(tx, 'vault');
    const item = (await visibleRows(tx, actor)).find(row => row.id === id);
    if (!item) throw missing();
    const mine =
      item.ownerId === actor.userId
        ? undefined
        : or(eq(auditLog.userId, actor.userId), eq(sql`${auditLog.detail} ->> 'with'`, actor.userId));
    const rows = await tx
      .select({ at: auditLog.at, userId: auditLog.userId, action: auditLog.action, detail: auditLog.detail })
      .from(auditLog)
      .where(and(eq(auditLog.subjectId, id), like(auditLog.action, 'vault.%'), mine))
      .orderBy(desc(auditLog.id))
      .limit(100);
    const ids = [...new Set(rows.flatMap(row => [row.userId, row.detail?.with]).filter(item => item != null))];
    const people = ids.length === 0 ? [] : await tx.select().from(authUser).where(inArray(authUser.id, ids));
    const name = (userId: string | null | undefined) => people.find(person => person.id === userId)?.name ?? 'Someone';
    return rows.map(row => ({
      at: row.at.toISOString(),
      who: name(row.userId),
      isMe: row.userId === actor.userId,
      what: row.action.replace('vault.', '') as VaultAccess['what'],
      person: row.detail?.with ? name(row.detail.with) : null,
    }));
  });
}
