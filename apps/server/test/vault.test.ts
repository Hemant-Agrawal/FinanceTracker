import type { VaultInput } from '@financetracker/contract';
import { eq, sql } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import * as access from '@/core/access';
import type { Actor } from '@/core/actor';
import {
  answerConnection,
  askToConnect,
  disconnect,
  listConnectionRequests,
  takeBackRequest,
} from '@/core/connections';
import { setFeature } from '@/core/features';
import { listContacts } from '@/core/invitations';
import { listNotifications } from '@/core/notifications';
import { FieldCipher } from '@/core/secrets';
import * as vault from '@/core/vault';
import type { Database } from '@/db/client';
import { auditLog, authUser, emailOutbox, vaultItem, vaultShare } from '@/db/schema';
import { createAdmin, createDatabase, createMember, fakeHash, openAccount, privateSpace } from './helpers';

const cipher = new FieldCipher('test-secret-test-secret-test-secret');
/** A published test number that no bank gives out. */
const NUMBER = '4111 1111 1111 1111';

let db: Database;
let admin: Actor;

beforeAll(async () => {
  ({ db } = await createDatabase());
  admin = await createAdmin(db);
});

const emailOf = async (actor: Actor) =>
  (await db.select({ email: authUser.email }).from(authUser).where(eq(authUser.id, actor.userId)))[0]!.email;

async function connect(one: Actor, two: Actor) {
  await askToConnect(db, one, await emailOf(two));
  const request = (await listConnectionRequests(db, two)).find(item => !item.isMine)!;
  await answerConnection(db, two, request.id, true);
}

const card = (change: Partial<VaultInput> = {}): VaultInput =>
  ({
    kind: 'card',
    label: 'HDFC debit',
    accountId: null,
    cardType: 'debit',
    fields: { number: NUMBER, holderName: 'TEST PERSON', expiry: '08/29' },
    ...change,
  }) as VaultInput;

async function person(name: string) {
  const actor = await createMember(db, admin, name);
  const bank = await openAccount(db, actor, await privateSpace(db, actor), 'HDFC', 100);
  const add = async (input = card()) => (await vault.saveVaultItem(db, cipher, actor, null, input)).id;
  const list = () => vault.listVault(db, cipher, actor);
  const reveal = (id: string) => vault.revealVaultItem(db, cipher, actor, id);
  return { actor, bank, add, list, reveal };
}

describe('encryption', () => {
  it('only opens with the same key, in the same place, unchanged', () => {
    const stored = cipher.encrypt('hello ₹', 'a');
    expect(cipher.decrypt(stored, 'a')).toBe('hello ₹');
    expect(cipher.encrypt('hello ₹', 'a')).not.toBe(stored);
    expect(() => cipher.decrypt(stored, 'b')).toThrow(/cannot be trusted/);
    expect(() => new FieldCipher('x'.repeat(40)).decrypt(stored, 'a')).toThrow(/another APP_SECRET/);
    const [version, key, data] = stored.split('.');
    const bytes = Buffer.from(data!, 'base64url');
    bytes[bytes.length - 1]! ^= 1;
    expect(() => cipher.decrypt([version, key, bytes.toString('base64url')].join('.'), 'a')).toThrow(/trusted/);
    expect(() => cipher.decrypt('plain text', 'a')).toThrow(/cannot be read/);
  });
});

describe('cards and bank details', () => {
  it('are stored encrypted, listed masked, and shown in full only on request', async () => {
    const { add, list, reveal, bank } = await person('asha');
    const id = await add(card({ accountId: bank }));
    const account = await add({
      kind: 'account',
      label: 'HDFC Savings',
      accountId: bank,
      fields: {
        accountNumber: '5010 0123 4567 89',
        ifsc: 'hdfc0001234',
        branch: 'Indiranagar',
        customerId: '99887766',
      },
    });
    const stored = JSON.stringify((await db.execute(sql`select * from vault_item`)).rows);
    expect(stored).not.toMatch(/4111|501001|HDFC0001234|99887766|Indiranagar|TEST PERSON/i);
    const items = await list();
    expect(items.find(item => item.id === id)).toMatchObject({
      ending: '1111',
      network: 'Visa',
      accountId: bank,
      isMine: true,
      problem: null,
    });
    expect(items.find(item => item.id === account)).toMatchObject({ ending: '6789', ifsc: 'HDFC0001234' });
    expect(JSON.stringify(items)).not.toMatch(/41111111|TEST PERSON|99887766|08\/29/);
    expect(await reveal(id)).toEqual({ number: '4111111111111111', holderName: 'TEST PERSON', expiry: '08/29' });
    expect(await reveal(account)).toMatchObject({ accountNumber: '50100123456789', customerId: '99887766' });
    // Nothing secret reaches the log either.
    expect(JSON.stringify(await db.select().from(auditLog))).not.toMatch(/4111|501001|99887766/);
  });

  it('refuses typing mistakes, unknown accounts and a second entry for one account', async () => {
    const { add, bank } = await person('bala');
    const other = await person('chitra');
    await expect(add(card({ fields: { number: '4111 1111 1111 1112' } }))).rejects.toThrow(/typing mistake/);
    await expect(add(card({ fields: { number: NUMBER, expiry: '13/29' } }))).rejects.toThrow(/08\/29/);
    await expect(add(card({ accountId: other.bank }))).rejects.toMatchObject({ kind: 'missing' });
    const details = (fields: VaultInput['fields'], accountId: string | null = bank): VaultInput => ({
      kind: 'account',
      label: 'x',
      accountId,
      fields,
    });
    await expect(add(details({ ifsc: 'HDFC1234' }))).rejects.toThrow(/11 characters/);
    await expect(add(details({ branch: ' ' }))).rejects.toThrow(/at least one/);
    await expect(add(details({ branch: 'x' }, null))).rejects.toThrow(/Choose the account/);
    await add(details({ branch: 'x' }));
    await expect(add(details({ branch: 'y' }))).rejects.toThrow(/already saved/);
  });

  it('can be shared, with a record of every look for the owner and for whoever looked', async () => {
    const [owner, friend, stranger] = [await person('deepa'), await person('esha'), await person('farah')];
    const id = await owner.add();
    const shares = [{ userId: friend.actor.userId, expiresAt: null }];
    await expect(vault.shareVaultItem(db, owner.actor, id, shares)).rejects.toThrow('Person not found.');
    await connect(owner.actor, friend.actor);
    await expect(friend.reveal(id)).rejects.toMatchObject({ kind: 'missing' });
    await vault.shareVaultItem(db, owner.actor, id, shares);

    const [seen] = await friend.list();
    expect(seen).toMatchObject({ id, isMine: false, ownerName: 'deepa', ending: '1111', accountId: null, shares: [] });
    expect((await friend.reveal(id)).number).toBe('4111111111111111');
    const log = await vault.listVaultAccess(db, owner.actor, id);
    expect(log.map(({ who, what, person: about, isMe }) => [who, what, about, isMe])).toEqual([
      ['esha', 'reveal', null, false],
      ['deepa', 'share', 'esha', true],
      ['deepa', 'add', null, true],
    ]);
    const { rows } = await listNotifications(db, owner.actor, { unreadOnly: true, page: 1, pageSize: 5 });
    expect(rows[0]!.title).toBe('esha looked at HDFC debit');

    // Whoever it is shared with sees their own part, but not who else has it.
    const other = await person('ira');
    await connect(owner.actor, other.actor);
    await vault.shareVaultItem(db, owner.actor, id, [...shares, { userId: other.actor.userId, expiresAt: null }]);
    await other.reveal(id);
    const part = await vault.listVaultAccess(db, friend.actor, id);
    expect(part.map(({ who, what, isMe }) => [who, what, isMe])).toEqual([
      ['esha', 'reveal', true],
      ['deepa', 'share', false],
    ]);
    expect(JSON.stringify(part)).not.toContain('ira');
    expect(await vault.listVaultAccess(db, owner.actor, id)).toHaveLength(5);

    // With email set up, the owner gets one for each look by someone else, without any detail of the card.
    await vault.revealVaultItem(db, cipher, friend.actor, id, true);
    await vault.revealVaultItem(db, cipher, owner.actor, id, true);
    const mails = await db.select().from(emailOutbox);
    expect(mails).toMatchObject([{ subject: 'esha looked at HDFC debit' }]);
    expect(JSON.stringify(mails)).not.toMatch(/1111/);

    for (const who of [stranger.actor, admin]) {
      await expect(vault.listVaultAccess(db, who, id)).rejects.toMatchObject({ kind: 'missing' });
    }
    for (const who of [friend.actor, stranger.actor, admin]) {
      await expect(vault.deleteVaultItem(db, who, id)).rejects.toMatchObject({ kind: 'missing' });
      await expect(vault.shareVaultItem(db, who, id, [])).rejects.toMatchObject({ kind: 'missing' });
      await expect(vault.saveVaultItem(db, cipher, who, id, card())).rejects.toMatchObject({ kind: 'missing' });
    }
    for (const who of [stranger.actor, admin]) {
      await expect(vault.revealVaultItem(db, cipher, who, id)).rejects.toMatchObject({ kind: 'missing' });
    }
    // The record cannot be removed, not even by the owner.
    await expect(db.delete(auditLog).where(eq(auditLog.subjectId, id))).rejects.toThrow();
  });

  it('stop being shared when the owner says so, when time is up, or when the two part', async () => {
    const [owner, friend] = [await person('gita'), await person('hari')];
    const id = await owner.add();
    await connect(owner.actor, friend.actor);
    const share = (expiresAt: string | null) =>
      vault.shareVaultItem(db, owner.actor, id, [{ userId: friend.actor.userId, expiresAt }]);
    await expect(share('2020-01-01T00:00:00.000Z')).rejects.toThrow(/still ahead/);
    await share(new Date(Date.now() + 3_600_000).toISOString());
    expect(await friend.list()).toHaveLength(1);
    await db
      .update(vaultShare)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(vaultShare.itemId, id));
    expect(await friend.list()).toEqual([]);
    await expect(friend.reveal(id)).rejects.toMatchObject({ kind: 'missing' });
    await share(null);
    await vault.shareVaultItem(db, owner.actor, id, []);
    await expect(friend.reveal(id)).rejects.toMatchObject({ kind: 'missing' });
    await share(null);
    expect(await friend.list()).toHaveLength(1);
    await disconnect(db, friend.actor, owner.actor.userId);
    await expect(friend.reveal(id)).rejects.toMatchObject({ kind: 'missing' });
    expect(await friend.list()).toEqual([]);
  });

  it('are closed to assistants, limited per hour, and survive a wrong key without hiding the rest', async () => {
    const { actor, add, list, reveal } = await person('indu');
    const id = await add();
    const ai: Actor = { ...actor, via: 'ai' };
    for (const run of [
      () => vault.listVault(db, cipher, ai),
      () => vault.revealVaultItem(db, cipher, ai, id),
      () => vault.saveVaultItem(db, cipher, ai, null, card()),
      () => vault.deleteVaultItem(db, ai, id),
      () => vault.shareVaultItem(db, ai, id, []),
      () => vault.listVaultAccess(db, ai, id),
    ]) {
      await expect(run()).rejects.toMatchObject({ kind: 'forbidden' });
    }
    const foreign = new FieldCipher('another-secret-another-secret-another');
    await db
      .update(vaultItem)
      .set({ data: foreign.encrypt('{}', `vault_item:${id}`) })
      .where(eq(vaultItem.id, id));
    const second = await add(card({ label: 'Second' }));
    const items = await list();
    expect(items.map(item => item.problem === null)).toEqual([false, true]);
    await expect(reveal(id)).rejects.toThrow(/another APP_SECRET/);
    for (let i = 0; i < 60; i++) await reveal(second);
    await expect(reveal(second)).rejects.toThrow(/Too many reveals/);
    await setFeature(db, admin, 'vault', false);
    await expect(list()).rejects.toMatchObject({ kind: 'forbidden' });
    await setFeature(db, admin, 'vault', true);
  });
});

describe('connecting by email', () => {
  it('needs a yes, and never tells whether an email has a login', async () => {
    const [one, two] = [await createMember(db, admin, 'jaya'), await createMember(db, admin, 'kiran')];
    await askToConnect(db, one, 'nobody@example.test');
    await askToConnect(db, one, ` ${(await emailOf(two)).toUpperCase()} `);
    await askToConnect(db, one, await emailOf(two));
    const sent = await listConnectionRequests(db, one);
    expect(sent).toHaveLength(2);
    // The two look exactly the same, apart from the email that was typed.
    expect(sent.map(({ isMine, name }) => ({ isMine, name }))).toEqual(Array(2).fill({ isMine: true, name: null }));
    expect(await listContacts(db, one)).toEqual([]);
    const [request] = await listConnectionRequests(db, two);
    expect(request).toMatchObject({ isMine: false, name: 'jaya' });
    await expect(answerConnection(db, one, request!.id, true)).rejects.toMatchObject({ kind: 'missing' });
    await answerConnection(db, two, request!.id, true);
    expect(await listContacts(db, one)).toMatchObject([{ name: 'kiran', connected: true }]);
    expect(await listContacts(db, two)).toMatchObject([{ name: 'jaya', connected: true }]);

    // Someone whose login is made later finds the request waiting.
    const user = { name: 'Late', email: 'nobody@example.test' };
    await access.createLogin(db, admin, user, fakeHash);
    const [late] = await db.select().from(authUser).where(eq(authUser.email, user.email));
    const actor: Actor = { userId: late!.id, via: 'app' };
    expect(await listConnectionRequests(db, actor)).toMatchObject([{ name: 'jaya' }]);
    const mine = (await listConnectionRequests(db, one)).find(item => item.email === user.email)!;
    await takeBackRequest(db, one, mine.id);
    expect(await listConnectionRequests(db, actor)).toEqual([]);
    await expect(askToConnect(db, one, await emailOf(one))).rejects.toThrow(/your own/);
    await expect(askToConnect(db, { ...one, via: 'ai' }, 'x@example.test')).rejects.toMatchObject({
      kind: 'forbidden',
    });
  });
});

describe('logins made by an admin', () => {
  it('need an own password first, which works only once this way', async () => {
    const member = await createMember(db, admin, 'lata');
    const user = { name: 'Papa', email: 'Papa@example.test' };
    await expect(access.createLogin(db, member, user, fakeHash)).rejects.toMatchObject({ kind: 'forbidden' });
    const { password } = await access.createLogin(db, admin, user, fakeHash);
    expect(password.length).toBeGreaterThanOrEqual(16);
    await expect(access.createLogin(db, admin, user, fakeHash)).rejects.toThrow(/already has a login/);
    const [made] = await db.select().from(authUser).where(eq(authUser.email, 'papa@example.test'));
    expect(made).toMatchObject({ role: 'member', mustChangePassword: true });
    const actor: Actor = { userId: made!.id, via: 'app' };
    await access.chooseOwnPassword(db, actor, 'my own password', fakeHash);
    await expect(access.chooseOwnPassword(db, actor, 'another password', fakeHash)).rejects.toThrow(/already have/);
    await expect(access.chooseOwnPassword(db, member, 'another password', fakeHash)).rejects.toThrow(/already have/);
  });
});
