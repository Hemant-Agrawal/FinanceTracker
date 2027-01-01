import { symmetricDecrypt, symmetricEncrypt } from 'better-auth/crypto';
import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';
import { codeCipher } from '@/auth';
import type { Actor } from '@/core/actor';
import { gmailPlace, startGmail } from '@/core/gmail';
import { listNotifications } from '@/core/notifications';
import { acceptLostSecret, changeSecret, countLost, requireSameSecret } from '@/core/secret-change';
import { FieldCipher } from '@/core/secrets';
import { getHandover, saveNote, savePlan } from '@/core/handover';
import { keepStatement, openPasswords, readStatementFile, savePassword } from '@/core/statement-files';
import { listVault, revealVaultItem, saveVaultItem } from '@/core/vault';
import type { Database } from '@/db/client';
import { authSession, authTwoFactor, authUser, gmailConnection, serverSetting, vaultItem } from '@/db/schema';
import { createAdmin, createDatabase, openAccount, privateSpace } from './helpers';

const OLD = 'old-secret-old-secret-old-secret-old';
const NEW = 'new-secret-new-secret-new-secret-new';
const OTHER = 'other-secret-other-secret-other-secret';

let db: Database;
let actor: Actor;
let cardId: string;

const card = { kind: 'card' as const, label: 'Debit', accountId: null, cardType: 'debit' as const };
const addCard = async (secret: string, number: string) =>
  (await saveVaultItem(db, new FieldCipher(secret), actor, null, { ...card, fields: { number } })).id;
const read = (secret: string, id = cardId) => revealVaultItem(db, new FieldCipher(secret), actor, id);
const stored = async () => ({
  vault: await db.select().from(vaultItem).orderBy(vaultItem.id),
  codes: await db.select().from(authTwoFactor),
});

beforeEach(async () => {
  ({ db } = await createDatabase());
  actor = await createAdmin(db);
  await requireSameSecret(db, OLD);
  cardId = await addCard(OLD, '4111111111111111');
  await db.insert(authTwoFactor).values({
    id: 'one',
    userId: actor.userId,
    secret: await symmetricEncrypt({ key: OLD, data: 'app secret' }),
    backupCodes: await symmetricEncrypt({ key: OLD, data: '["a","b"]' }),
    verified: true,
  });
  await db.update(authUser).set({ twoFactorEnabled: true });
  await db.insert(authSession).values({ id: 's', userId: actor.userId, token: 't', expiresAt: new Date('2030-01-01') });
});

describe('what people wrote down for their family', () => {
  it('moves along with a new secret', async () => {
    const old = new FieldCipher(OLD);
    await savePlan(db, old, actor, { letter: 'Call Meera', showAmounts: true });
    await saveNote(db, old, actor, { id: null, accountId: null, title: 'Locker', fields: { papers: 'Drawer' } });
    expect(await changeSecret(db, codeCipher, OLD, NEW)).toEqual({ vaultItems: 3, twoFactor: 1, unreadable: 0 });
    const now = await getHandover(db, new FieldCipher(NEW), actor);
    expect(now).toMatchObject({ letter: 'Call Meera', items: [{ name: 'Locker', fields: { papers: 'Drawer' } }] });
    expect(await countLost(db, codeCipher, OLD)).toMatchObject({ vaultItems: 3 });
  });
});

describe('access to Gmail', () => {
  it('moves along with a new secret', async () => {
    const client = { clientId: 'x.apps.googleusercontent.com', clientSecret: 'very-secret-client' };
    await startGmail(db, new FieldCipher(OLD), actor, client);
    expect(await changeSecret(db, codeCipher, OLD, NEW)).toMatchObject({ vaultItems: 2, unreadable: 0 });
    const [saved] = await db.select().from(gmailConnection);
    expect(new FieldCipher(NEW).decrypt(saved!.data, gmailPlace(saved!.id))).toContain('very-secret-client');
  });
});

describe('statements and their passwords', () => {
  it('move along with a new secret', async () => {
    const old = new FieldCipher(OLD);
    const accountId = await openAccount(db, actor, await privateSpace(db, actor), 'EPF');
    const data = Buffer.from('%PDF-1.4 statement');
    const { id } = await keepStatement(db, old, actor, { account: accountId }, { name: 'epf.pdf', data });
    await savePassword(db, old, actor, { label: 'EPF', password: 'pass', hint: null });
    expect(await changeSecret(db, codeCipher, OLD, NEW)).toMatchObject({ vaultItems: 3, unreadable: 0 });
    const now = new FieldCipher(NEW);
    expect((await readStatementFile(db, now, actor, id)).data.equals(data)).toBe(true);
    await expect(readStatementFile(db, old, actor, id)).rejects.toThrow(/another APP_SECRET/);
    expect(await openPasswords(db, now, actor)).toMatchObject([{ password: 'pass' }]);
    expect(await countLost(db, codeCipher, NEW)).toMatchObject({ vaultItems: 0 });
    expect(await countLost(db, codeCipher, OLD)).toMatchObject({ vaultItems: 3 });
  });
});

describe('the check at start', () => {
  it('lets the same secret pass, and refuses any other', async () => {
    await requireSameSecret(db, OLD);
    await expect(requireSameSecret(db, NEW)).rejects.toThrow(/not the one this data was saved with/);
    // Says nothing that helps to guess the secret.
    const [setting] = await db.select().from(serverSetting).where(eq(serverSetting.key, 'app_secret'));
    expect(JSON.stringify(setting)).not.toContain(OLD.slice(0, 8));
  });

  it('also notices it in data from before the fingerprint was kept', async () => {
    await db.delete(serverSetting);
    await expect(requireSameSecret(db, NEW)).rejects.toThrow(/not the one/);
    await requireSameSecret(db, OLD);
    await expect(requireSameSecret(db, NEW)).rejects.toThrow(/not the one/);
  });

  it('takes any secret while nothing depends on it', async () => {
    await db.delete(serverSetting);
    await db.delete(vaultItem);
    await requireSameSecret(db, NEW);
  });
});

describe('changing the secret', () => {
  it('moves everything, ends every login and tells the admins', async () => {
    const second = await addCard(OLD, '5555555555554444');
    expect(await changeSecret(db, codeCipher, OLD, NEW)).toEqual({ vaultItems: 2, twoFactor: 1, unreadable: 0 });

    expect(await read(NEW)).toEqual({ number: '4111111111111111' });
    expect(await read(NEW, second)).toEqual({ number: '5555555555554444' });
    await expect(read(OLD)).rejects.toThrow(/another APP_SECRET/);
    const [row] = await db.select().from(authTwoFactor);
    expect(await symmetricDecrypt({ key: NEW, data: row!.secret })).toBe('app secret');
    expect(await symmetricDecrypt({ key: NEW, data: row!.backupCodes })).toBe('["a","b"]');
    await expect(symmetricDecrypt({ key: OLD, data: row!.secret })).rejects.toThrow();

    expect(await db.$count(authSession)).toBe(0);
    await requireSameSecret(db, NEW);
    await expect(requireSameSecret(db, OLD)).rejects.toThrow();
    const { rows } = await listNotifications(db, actor, { unreadOnly: true, page: 1, pageSize: 5 });
    expect(rows[0]).toMatchObject({ category: 'security', title: expect.stringContaining('key was changed') });
  });

  it('can be run again, and picks up what was added with the old one meanwhile', async () => {
    await changeSecret(db, codeCipher, OLD, NEW);
    expect(await changeSecret(db, codeCipher, OLD, NEW)).toEqual({ vaultItems: 0, twoFactor: 0, unreadable: 0 });
    // An app that was not stopped would still write with the old secret.
    const late = await addCard(OLD, '5555555555554444');
    expect(await changeSecret(db, codeCipher, OLD, NEW)).toMatchObject({ vaultItems: 1 });
    expect(await read(NEW, late)).toEqual({ number: '5555555555554444' });
  });

  it('changes nothing when the old secret is wrong or the same', async () => {
    const before = await stored();
    await expect(changeSecret(db, codeCipher, OTHER, NEW)).rejects.toThrow(/Nothing was changed/);
    await expect(changeSecret(db, codeCipher, OLD, OLD)).rejects.toThrow(/the same/);
    await db.delete(serverSetting);
    await expect(changeSecret(db, codeCipher, OTHER, NEW)).rejects.toThrow(/opens none/);
    expect(await stored()).toEqual(before);
    expect(await db.$count(authSession)).toBe(1);
  });

  it('changes nothing when it fails half way', async () => {
    const before = await stored();
    await db.execute(
      sql`CREATE FUNCTION fail() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'no'; END $$`
    );
    await db.execute(sql`CREATE TRIGGER fail BEFORE UPDATE ON auth_two_factor FOR EACH ROW EXECUTE FUNCTION fail()`);
    await expect(changeSecret(db, codeCipher, OLD, NEW)).rejects.toThrow();
    expect(await stored()).toEqual(before);
    await requireSameSecret(db, OLD);
  });

  it('leaves alone what neither secret opens', async () => {
    const broken = await addCard(OTHER, '4000000000000002');
    expect(await changeSecret(db, codeCipher, OLD, NEW)).toEqual({ vaultItems: 1, twoFactor: 1, unreadable: 1 });
    expect(await read(OTHER, broken)).toEqual({ number: '4000000000000002' });
    expect(await read(NEW)).toEqual({ number: '4111111111111111' });
  });
});

describe('losing the old secret', () => {
  it('says what is lost, then lets people in again', async () => {
    expect(await countLost(db, codeCipher, NEW)).toEqual({ vaultItems: 1, twoFactor: 1 });
    await acceptLostSecret(db, codeCipher, NEW);
    await requireSameSecret(db, NEW);
    const [user] = await db.select().from(authUser);
    expect(user!.twoFactorEnabled).toBe(false);
    expect(await db.$count(authTwoFactor)).toBe(0);
    // Still listed, so the owner knows what to enter again.
    const [item] = await listVault(db, new FieldCipher(NEW), actor);
    expect(item).toMatchObject({ label: 'Debit', ending: null, problem: expect.any(String) });
    expect(await addCard(NEW, '5555555555554444')).toBeTruthy();
  });

  it('does nothing when the secret is right after all', async () => {
    expect(await countLost(db, codeCipher, OLD)).toEqual({ vaultItems: 0, twoFactor: 0 });
    const before = await stored();
    await expect(acceptLostSecret(db, codeCipher, OLD)).rejects.toThrow(/Nothing is lost/);
    expect(await stored()).toEqual(before);
  });
});
