import { eq, like, sql } from 'drizzle-orm';
import { audit } from '@/core/actor';
import { CoreError } from '@/core/errors';
import { moveEmailPassword } from '@/core/email-settings';
import { moveReaderKey } from '@/core/file-reader';
import { notify } from '@/core/notifications';
import { FieldCipher } from '@/core/secrets';
import { notePlace, planPlace } from '@/core/handover';
import { gmailPlace } from '@/core/gmail';
import { passwordPlace, statementPlace } from '@/core/statement-files';
import { vaultPlace } from '@/core/vault';
import { brokerPlace } from '@/core/brokers';
import type { Database, Queryable, Transaction } from '@/db/client';
import {
  authSession,
  authTwoFactor,
  authUser,
  authVerification,
  brokerConnection,
  filePassword,
  gmailConnection,
  handoverNote,
  handoverPlan,
  serverSetting,
  statementFile,
  vaultItem,
} from '@/db/schema';

// Saved cards, bank details and two-factor codes can only be read with APP_SECRET. The database remembers a fingerprint
// of the one in use, which says nothing about the secret itself. With another one the app does not start, because it
// would save new details with a key that does not fit the old ones.

const SETTING = 'app_secret';

/** How the login library encrypts two-factor codes. Supplied by it, so there is only one method in use. */
export interface CodeCipher {
  encrypt: (secret: string, text: string) => Promise<string>;
  /** Fails when the secret does not fit. */
  decrypt: (secret: string, stored: string) => Promise<string>;
}

async function knownName(db: Queryable): Promise<string | null> {
  const [found] = await db.select().from(serverSetting).where(eq(serverSetting.key, SETTING));
  return (found?.value as { name: string } | undefined)?.name ?? null;
}

async function remember(db: Queryable, cipher: FieldCipher): Promise<void> {
  const value = { name: cipher.keyName };
  await db
    .insert(serverSetting)
    .values({ key: SETTING, value })
    .onConflictDoUpdate({ target: serverSetting.key, set: { value, updatedAt: new Date() } });
}

/** Run at every start. Refuses to go on with a secret that does not fit the data. */
export async function requireSameSecret(db: Database, secret: string): Promise<void> {
  const cipher = new FieldCipher(secret);
  let name = await knownName(db);
  if (!name && (await db.$count(vaultItem)) > 0) {
    // From before the fingerprint was kept. The details themselves say which secret they need.
    const fits = (await db.$count(vaultItem, like(vaultItem.data, `v1.${cipher.keyName.replace(/_/g, '\\_')}.%`))) > 0;
    if (!fits) name = 'another';
  }
  if (!name) return remember(db, cipher);
  if (name === cipher.keyName) return;
  throw new Error(
    [
      'APP_SECRET is not the one this data was saved with.',
      '  Changed by mistake: put the old one back in .env.',
      '  Changed on purpose: keep the old one as APP_SECRET_OLD, and run the command change-secret.',
      '  Lost the old one: run the command lost-secret.',
      '  The readme explains each of them.',
    ].join('\n')
  );
}

/** Everything the app encrypts by itself: cards, bank details, notes for the family, access to Gmail, passwords of files, and keys of brokers. */
async function encrypted(db: Queryable) {
  const items = (await db.select().from(vaultItem)).map(({ id, data }) => ({
    data,
    place: vaultPlace(id),
    save: (again: string) => db.update(vaultItem).set({ data: again }).where(eq(vaultItem.id, id)),
  }));
  const plans = (await db.select().from(handoverPlan)).map(({ ownerId, data }) => ({
    data,
    place: planPlace(ownerId),
    save: (again: string) => db.update(handoverPlan).set({ data: again }).where(eq(handoverPlan.ownerId, ownerId)),
  }));
  const notes = (await db.select().from(handoverNote)).map(({ id, data }) => ({
    data,
    place: notePlace(id),
    save: (again: string) => db.update(handoverNote).set({ data: again }).where(eq(handoverNote.id, id)),
  }));
  const brokers = (await db.select().from(brokerConnection)).flatMap(({ id, data }) =>
    data === null
      ? []
      : {
          data,
          place: brokerPlace(id),
          save: (again: string) => db.update(brokerConnection).set({ data: again }).where(eq(brokerConnection.id, id)),
        }
  );
  const mailboxes = (await db.select().from(gmailConnection)).map(({ id, data }) => ({
    data,
    place: gmailPlace(id),
    save: (again: string) => db.update(gmailConnection).set({ data: again }).where(eq(gmailConnection.id, id)),
  }));
  const passwords = (await db.select().from(filePassword)).map(({ id, data }) => ({
    data,
    place: passwordPlace(id),
    save: (again: string) => db.update(filePassword).set({ data: again }).where(eq(filePassword.id, id)),
  }));
  return [...items, ...plans, ...notes, ...mailboxes, ...passwords, ...brokers];
}

export interface SecretChange {
  /** Cards, bank details, handover notes, access to Gmail, statements and their passwords, and keys of brokers. */
  vaultItems: number;
  twoFactor: number;
  /** Could not be read with either secret, so they were left as they are. */
  unreadable: number;
}

const canOpen = (cipher: FieldCipher, data: Buffer, place: string): boolean => {
  try {
    cipher.decryptBytes(data, place);
    return true;
  } catch {
    return false;
  }
};

const readCode = async (codes: CodeCipher, secret: string, stored: string): Promise<string | null> => {
  try {
    return await codes.decrypt(secret, stored);
  } catch {
    return null;
  }
};

/** Everything that was signed with the secret stops working. People log in again, and trusted devices ask for a code. */
async function endSessions(tx: Transaction): Promise<void> {
  await tx.delete(authSession);
  await tx.delete(authVerification);
}

async function record(tx: Transaction, title: string, body: string): Promise<void> {
  await audit(tx, 'cli', { action: 'secret.change' });
  const admins = await tx.select({ id: authUser.id }).from(authUser).where(eq(authUser.role, 'admin'));
  await notify(
    tx,
    admins.map(admin => admin.id),
    { category: 'security', title, body }
  );
}

/**
 * Saves everything again that needs the secret, now with the new one. All of it or nothing. Safe to run again: what
 * already uses the new secret is left alone.
 */
export async function changeSecret(
  db: Database,
  codes: CodeCipher,
  oldSecret: string,
  newSecret: string
): Promise<SecretChange> {
  if (oldSecret === newSecret) throw new CoreError('invalid', 'APP_SECRET and APP_SECRET_OLD are the same.');
  const [from, to] = [new FieldCipher(oldSecret), new FieldCipher(newSecret)];
  return db.transaction(async tx => {
    // Nobody may add a card or turn on two-factor codes with the old secret meanwhile.
    await tx.execute(
      sql`LOCK TABLE ${vaultItem}, ${handoverPlan}, ${handoverNote}, ${gmailConnection}, ${brokerConnection}, ${filePassword}, ${statementFile}, ${authTwoFactor} IN ACCESS EXCLUSIVE MODE`
    );
    const name = await knownName(tx);
    if (name && name !== from.keyName && name !== to.keyName) {
      throw new CoreError('invalid', 'APP_SECRET_OLD is not the one this data was saved with. Nothing was changed.');
    }
    const result: SecretChange = { vaultItems: 0, twoFactor: 0, unreadable: 0 };

    for (const { data, place, save } of await encrypted(tx)) {
      if (to.canRead(data, place)) continue;
      if (!from.canRead(data, place)) {
        result.unreadable++;
        continue;
      }
      const text = from.decrypt(data, place);
      const again = to.encrypt(text, place);
      if (to.decrypt(again, place) !== text) throw new Error('A saved detail could not be verified');
      await save(again);
      result.vaultItems++;
    }

    // One at a time, because together they could fill the memory.
    for (const { id } of await tx.select({ id: statementFile.id }).from(statementFile)) {
      const [file] = await tx.select({ data: statementFile.data }).from(statementFile).where(eq(statementFile.id, id));
      const place = statementPlace(id);
      if (canOpen(to, file!.data, place)) continue;
      if (!canOpen(from, file!.data, place)) {
        result.unreadable++;
        continue;
      }
      const plain = from.decryptBytes(file!.data, place);
      const again = to.encryptBytes(plain, place);
      if (!to.decryptBytes(again, place).equals(plain)) throw new Error('A saved file could not be verified');
      await tx.update(statementFile).set({ data: again }).where(eq(statementFile.id, id));
      result.vaultItems++;
    }

    for (const row of await tx.select().from(authTwoFactor)) {
      if ((await readCode(codes, newSecret, row.secret)) !== null) continue;
      const [secret, backup] = [
        await readCode(codes, oldSecret, row.secret),
        await readCode(codes, oldSecret, row.backupCodes),
      ];
      if (secret === null || backup === null) {
        result.unreadable++;
        continue;
      }
      await tx
        .update(authTwoFactor)
        .set({
          secret: await codes.encrypt(newSecret, secret),
          backupCodes: await codes.encrypt(newSecret, backup),
        })
        .where(eq(authTwoFactor.id, row.id));
      result.twoFactor++;
    }

    await moveReaderKey(tx, from, to);
    await moveEmailPassword(tx, from, to);

    const isNothingRead = result.vaultItems + result.twoFactor === 0 && result.unreadable > 0;
    if (!name && isNothingRead) {
      throw new CoreError('invalid', 'APP_SECRET_OLD opens none of the saved details. Nothing was changed.');
    }
    await endSessions(tx);
    await remember(tx, to);
    await record(
      tx,
      'The server’s secret key was changed',
      'Everyone was logged out. Make a new backup now: older ones still need the old key for saved cards.'
    );
    return result;
  });
}

/** What would be lost without the old secret. */
export async function countLost(db: Queryable, codes: CodeCipher, newSecret: string) {
  const cipher = new FieldCipher(newSecret);
  const items = await encrypted(db);
  // The name of the key stands before each file, so they need not be read for this.
  const files = await db.$count(
    statementFile,
    sql`substring(${statementFile.data} from 1 for ${cipher.keyName.length}) <> ${Buffer.from(cipher.keyName)}`
  );
  let twoFactor = 0;
  for (const row of await db.select().from(authTwoFactor)) {
    if ((await readCode(codes, newSecret, row.secret)) === null) twoFactor++;
  }
  return { vaultItems: items.filter(item => !cipher.canRead(item.data, item.place)).length + files, twoFactor };
}

/**
 * Goes on without the old secret. Unreadable cards stay in the list, so their owners see what to enter again. Two-factor
 * codes are turned off for those who would otherwise never get in again.
 */
export async function acceptLostSecret(db: Database, codes: CodeCipher, newSecret: string): Promise<void> {
  const cipher = new FieldCipher(newSecret);
  await db.transaction(async tx => {
    await tx.execute(
      sql`LOCK TABLE ${vaultItem}, ${handoverPlan}, ${handoverNote}, ${gmailConnection}, ${brokerConnection}, ${filePassword}, ${statementFile}, ${authTwoFactor} IN ACCESS EXCLUSIVE MODE`
    );
    if ((await knownName(tx)) === cipher.keyName) {
      throw new CoreError('conflict', 'APP_SECRET fits this data. Nothing is lost, and nothing was changed.');
    }
    for (const row of await tx.select().from(authTwoFactor)) {
      if ((await readCode(codes, newSecret, row.secret)) !== null) continue;
      await tx.delete(authTwoFactor).where(eq(authTwoFactor.id, row.id));
      await tx.update(authUser).set({ twoFactorEnabled: false }).where(eq(authUser.id, row.userId));
      await notify(tx, [row.userId], {
        category: 'security',
        title: 'Two-factor codes were turned off',
        body: 'The server lost the key they were saved with. Set them up again under Settings.',
      });
    }
    await moveReaderKey(tx, null, cipher);
    await moveEmailPassword(tx, null, cipher);
    await endSessions(tx);
    await remember(tx, cipher);
    await record(
      tx,
      'The server started over with a new secret key',
      'Cards, bank details and statements saved before cannot be read. Their owners have to enter or import them again.'
    );
  });
}
