import { eq, sql } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Actor } from '@/core/actor';
import { createAsset } from '@/core/assets';
import { answerConnection, askToConnect, disconnect, listConnectionRequests } from '@/core/connections';
import { setFeature } from '@/core/features';
import * as handover from '@/core/handover';
import { listNotifications } from '@/core/notifications';
import { setBlocked } from '@/core/people';
import { FieldCipher } from '@/core/secrets';
import * as access from '@/core/access';
import { changeMember, createFamilySpace } from '@/core/spaces';
import { saveVaultItem } from '@/core/vault';
import type { Database } from '@/db/client';
import { auditLog, authUser, emailOutbox, handoverPlan, handoverTrustee } from '@/db/schema';
import {
  APP_URL,
  createAdmin,
  createDatabase,
  createMember,
  openAccount,
  privateSpace,
  tokenOf,
  textOf,
} from './helpers';

const cipher = new FieldCipher('test-secret-test-secret-test-secret');
const mail = { appUrl: APP_URL, emailReady: true };
const DAY = 86_400_000;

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

const titles = async (actor: Actor) =>
  (await listNotifications(db, actor, { unreadOnly: false, page: 1, pageSize: 50 })).rows.map(row => row.title);
const mailsTo = async (actor: Actor) =>
  (
    await db
      .select()
      .from(emailOutbox)
      .where(eq(emailOutbox.to, await emailOf(actor)))
  ).map(row => row.subject);

/** An owner who trusts one friend, and a stranger. */
async function people(name: string, waitDays = 30) {
  const owner = await createMember(db, admin, name);
  const friend = await createMember(db, admin, `${name}friend`);
  const stranger = await createMember(db, admin, `${name}stranger`);
  await connect(owner, friend);
  const spaceId = await privateSpace(db, owner);
  const bank = await openAccount(db, owner, spaceId, 'HDFC Savings', 50_000_00);
  await handover.savePlan(db, cipher, owner, { letter: 'Call Meera first.', showAmounts: true });
  await handover.saveTrustee(db, owner, friend.userId, waitDays);
  const ask = () => handover.askForHandover(db, friend, owner.userId, mail);
  const read = (who = friend) => handover.readHandover(db, cipher, who, owner.userId);
  const answer = (allow: boolean) => handover.answerHandover(db, owner, friend.userId, allow);
  /** Runs the hourly job as if some days had passed since now. */
  const after = (days: number) =>
    handover.runHandovers(db, { ...mail, now: new Date(Date.now() + days * DAY + 60_000) });
  const state = async () => (await handover.getHandover(db, cipher, friend)).from[0]?.state;
  return { owner, friend, stranger, spaceId, bank, ask, read, answer, after, state };
}

describe('what is written down', () => {
  it('is stored encrypted, and shows what has no nominee yet', async () => {
    const { owner, bank, spaceId } = await people('asha');
    const get = () => handover.getHandover(db, cipher, owner);
    await createAsset(db, owner, {
      target: { spaceId, name: 'Flat', holder: null },
      kind: 'property',
      date: '2026-01-01',
      value: 80_00_000_00,
      invested: null,
      maturesOn: null,
      maturityValue: null,
      provider: null,
      rate: null,
      monthly: null,
    });
    const before = (await get()).items;
    expect(before.map(item => [item.name, item.needsNominee, item.nominee])).toEqual([
      ['Flat', false, null],
      ['HDFC Savings', true, null],
    ]);
    // The nominee of the saved bank details counts, until there is one here.
    const details = { accountNumber: '50100123456789', ifsc: 'HDFC0001234', nominee: 'Meera' };
    await saveVaultItem(db, cipher, owner, null, { kind: 'account', label: 'x', accountId: bank, fields: details });
    expect((await get()).items[1]).toMatchObject({ nominee: 'Meera', bank: null });
    const note = {
      id: null,
      accountId: bank,
      title: '',
      fields: { nominee: ' Ravi ', papers: 'Blue folder', note: ' ' },
    };
    const { id } = await handover.saveNote(db, cipher, owner, note);
    // Saving again changes the same one.
    expect((await handover.saveNote(db, cipher, owner, note)).id).toBe(id);
    expect((await get()).items[1]).toMatchObject({
      nominee: 'Ravi',
      fields: { nominee: 'Ravi', papers: 'Blue folder' },
    });
    const locker = { id: null, accountId: null, title: 'Locker', fields: { papers: 'Key in the cupboard' } };
    await handover.saveNote(db, cipher, owner, locker);
    expect((await get()).items.at(-1)).toMatchObject({ name: 'Locker', accountId: null, amount: null });
    await expect(handover.saveNote(db, cipher, owner, { ...locker, title: ' ' })).rejects.toThrow('Enter a name.');

    const rows = [
      ...(await db.execute(sql`select * from handover_note`)).rows,
      ...(await db.execute(sql`select * from handover_plan`)).rows,
    ];
    expect(JSON.stringify(rows)).not.toMatch(/Ravi|Blue folder|Locker|cupboard|Meera/);
    expect(textOf(await db.select().from(auditLog))).not.toMatch(/Ravi|Blue folder|Locker|50100/);
  });

  it('belongs to one person only', async () => {
    const [one, two] = [await people('bala'), await people('chitra')];
    const note = { id: null, accountId: null, title: 'Will', fields: {} };
    const { id } = await handover.saveNote(db, cipher, one.owner, note);
    await expect(handover.saveNote(db, cipher, two.owner, { ...note, id })).rejects.toMatchObject({ kind: 'missing' });
    await expect(handover.removeNote(db, two.owner, id)).rejects.toMatchObject({ kind: 'missing' });
    const foreign = { ...note, accountId: one.bank };
    await expect(handover.saveNote(db, cipher, two.owner, foreign)).rejects.toMatchObject({ kind: 'missing' });
    await handover.removeNote(db, one.owner, id);
    // Only people one knows can be trusted.
    await expect(handover.saveTrustee(db, one.owner, two.owner.userId, 30)).rejects.toThrow('Person not found.');
    await expect(handover.saveTrustee(db, one.owner, one.friend.userId, 1)).rejects.toThrow();
  });
});

describe('asking', () => {
  it('opens only after the whole time, with warnings on the way', async () => {
    const { owner, friend, stranger, ask, read, after, state } = await people('deepa');
    for (const who of [friend, stranger, admin]) await expect(read(who)).rejects.toMatchObject({ kind: 'missing' });
    for (const who of [stranger, admin]) {
      const asking = handover.askForHandover(db, who, owner.userId, mail);
      await expect(asking).rejects.toMatchObject({ kind: 'missing' });
    }
    await ask();
    await expect(ask()).rejects.toThrow(/asked already/);
    expect(await state()).toBe('waiting');
    await after(1);
    expect(await mailsTo(owner)).toEqual(['deepafriend asks to read your handover']);
    await after(8);
    await after(8.1);
    await after(16);
    await after(24);
    expect((await mailsTo(owner)).filter(title => title.includes('still waits'))).toHaveLength(3);
    await expect(read()).rejects.toMatchObject({ kind: 'missing' });
    await after(27);
    await after(29.9);
    expect(await state()).toBe('waiting');
    await expect(read()).rejects.toMatchObject({ kind: 'missing' });
    await after(30.1);
    expect(await state()).toBe('open');
    expect((await read()).letter).toBe('Call Meera first.');
    for (const who of [stranger, admin]) await expect(read(who)).rejects.toMatchObject({ kind: 'missing' });
    const told = await titles(owner);
    expect(told).toContain('Last warning: deepafriend is about to read your handover');
    expect(told).toContain('deepafriend can now read your handover');
    await read();
    // Told once a day, however often it is read.
    expect((await titles(owner)).filter(title => title === 'deepafriend read your handover')).toHaveLength(1);
    // The owner is back, and closes it.
    await handover.answerHandover(db, owner, friend.userId, false);
    await expect(read()).rejects.toMatchObject({ kind: 'missing' });
  });

  it('gives a last warning even when the server was off all the time', async () => {
    const { owner, ask, read, after, state } = await people('esha', 7);
    await ask();
    await after(60);
    expect(await state()).toBe('waiting');
    expect((await mailsTo(owner)).at(-1)).toMatch(/^Last warning/);
    await after(62);
    await expect(read()).rejects.toMatchObject({ kind: 'missing' });
    await after(63.1);
    expect(await state()).toBe('open');
  });

  it('ends with a no, and cannot be repeated every day', async () => {
    const { owner, friend, ask, answer, after, state } = await people('farah');
    await expect(answer(false)).rejects.toThrow(/Nobody is asking/);
    await ask();
    await answer(false);
    expect(await state()).toBe('idle');
    await after(90);
    expect(await state()).toBe('idle');
    await expect(ask()).rejects.toThrow(/after 7 days/);
    await db
      .update(handoverTrustee)
      .set({ refusedAt: new Date(Date.now() - 8 * DAY) })
      .where(eq(handoverTrustee.ownerId, owner.userId));
    await ask();
    await handover.takeBackAsk(db, friend, owner.userId);
    expect(await state()).toBe('idle');
  });

  it('opens at once with a yes, and ends for someone who is not trusted any more', async () => {
    const { owner, friend, ask, answer, read } = await people('gita');
    await ask();
    await answer(true);
    expect((await read()).ownerName).toBe('gita');
    await handover.removeTrustee(db, owner, friend.userId);
    await expect(read()).rejects.toMatchObject({ kind: 'missing' });

    const other = await people('hari');
    await other.ask();
    await other.answer(true);
    await disconnect(db, other.owner, other.friend.userId);
    await expect(other.read()).rejects.toMatchObject({ kind: 'missing' });
    expect((await handover.getHandover(db, cipher, other.friend)).from).toEqual([]);
    // Knowing each other again does not bring back the trust.
    await connect(other.owner, other.friend);
    await expect(other.read()).rejects.toMatchObject({ kind: 'missing' });
    expect((await handover.getHandover(db, cipher, other.owner)).trustees).toEqual([]);
  });

  it('ends when they leave the only family they had together', async () => {
    const owner = await createMember(db, admin, 'nita');
    const friend = await createMember(db, admin, 'omar');
    const { id } = await createFamilySpace(db, owner, 'Together');
    const invite = await access.createInvite(db, owner, APP_URL, { spaceId: id, role: 'viewer' });
    await access.acceptInvite(db, friend, tokenOf(invite.url));
    await handover.saveTrustee(db, owner, friend.userId, 30);
    await handover.askForHandover(db, friend, owner.userId, mail);
    await handover.answerHandover(db, owner, friend.userId, true);
    await changeMember(db, owner, id, friend.userId, null);
    await expect(handover.readHandover(db, cipher, friend, owner.userId)).rejects.toMatchObject({ kind: 'missing' });
    await handover.runHandovers(db, mail);
    expect((await handover.getHandover(db, cipher, owner)).trustees).toEqual([]);
  });

  it('cannot be rushed by blocking the login of the owner', async () => {
    const { owner, ask, after, state } = await people('indu', 7);
    await setBlocked(db, admin, owner.userId, true);
    await expect(ask()).rejects.toThrow(/blocked/);
    await setBlocked(db, admin, owner.userId, false);
    await ask();
    await after(4.1);
    await setBlocked(db, admin, owner.userId, true);
    await after(20);
    await setBlocked(db, admin, owner.userId, false);
    // The whole week starts again, and needs a new last warning.
    await after(23);
    expect(await state()).toBe('waiting');
    await after(24.1);
    expect(await state()).toBe('waiting');
    await after(27.2);
    expect(await state()).toBe('open');
  });

  it('gets later, but never sooner, when the time is changed', async () => {
    const { owner, friend, ask, after, state } = await people('jaya', 30);
    await ask();
    await handover.saveTrustee(db, owner, friend.userId, 7);
    await after(12);
    await after(16);
    expect(await state()).toBe('waiting');
    await handover.saveTrustee(db, owner, friend.userId, 60);
    await after(31);
    await after(35);
    expect(await state()).toBe('waiting');
  });
});

describe('what they get', () => {
  it('has bank details and cards to cancel, but no whole card number, and no sums of the family', async () => {
    const { owner, bank, friend, ask, answer, read } = await people('kiran');
    const family = await createFamilySpace(db, owner, 'Home');
    const joint = await openAccount(db, owner, family.id, 'Joint', 9_876_00);
    await openAccount(db, owner, family.id, 'Not written down', 1_00);
    await handover.saveNote(db, cipher, owner, { id: null, accountId: joint, title: '', fields: { note: 'Ours' } });
    const fields = { accountNumber: '50100123456789', ifsc: 'HDFC0001234' };
    await saveVaultItem(db, cipher, owner, null, { kind: 'account', label: 'x', accountId: bank, fields });
    const card = { kind: 'card' as const, label: 'Debit', accountId: null, cardType: 'debit' as const };
    await saveVaultItem(db, cipher, owner, null, { ...card, fields: { number: '4111111111111111', holderName: 'K' } });
    await ask();
    await answer(true);
    const content = await read();
    expect(content.cards).toEqual([{ label: 'Debit', ending: '1111', network: 'Visa' }]);
    expect(JSON.stringify(content)).not.toContain('41111111');
    expect(content.items.map(item => [item.name, item.amount, item.spaceName])).toEqual([
      ['HDFC Savings', 50_000_00, null],
      ['Joint', null, 'Home'],
    ]);
    expect(content.items[0]!.bank).toMatchObject(fields);
    expect(await handover.previewHandover(db, cipher, owner)).toEqual(content);

    await handover.savePlan(db, cipher, owner, { letter: 'x', showAmounts: false });
    expect((await read()).items.map(item => item.amount)).toEqual([null, null]);
    expect((await handover.getHandover(db, cipher, friend)).items).toEqual([]);
  });

  it('is closed to assistants and programs, and while it is turned off', async () => {
    const { owner, friend, ask, answer, read, after } = await people('lata', 7);
    for (const via of ['ai', 'api'] as const) {
      const actor: Actor = { ...friend, via };
      for (const run of [
        () => handover.getHandover(db, cipher, actor),
        () => handover.readHandover(db, cipher, actor, owner.userId),
        () => handover.previewHandover(db, cipher, actor),
        () => handover.askForHandover(db, actor, owner.userId, mail),
        () => handover.takeBackAsk(db, actor, owner.userId),
        () => handover.answerHandover(db, actor, friend.userId, true),
        () => handover.saveTrustee(db, actor, owner.userId, 30),
        () => handover.removeTrustee(db, actor, owner.userId),
        () => handover.savePlan(db, cipher, actor, { letter: '', showAmounts: true }),
        () => handover.saveNote(db, cipher, actor, { id: null, accountId: null, title: 'x', fields: {} }),
        () => handover.removeNote(db, actor, '00000000-0000-4000-8000-000000000000'),
      ]) {
        await expect(run()).rejects.toMatchObject({ kind: 'forbidden' });
      }
    }
    await ask();
    await setFeature(db, admin, 'handover', false);
    await after(30);
    await expect(read()).rejects.toMatchObject({ kind: 'forbidden' });
    // Saying no always works.
    await answer(false);
    await setFeature(db, admin, 'handover', true);
    expect((await handover.getHandover(db, cipher, friend)).from[0]!.state).toBe('idle');
  });

  it('asks once a year whether it is still right', async () => {
    const { owner, after } = await people('mira');
    await after(364);
    expect(await titles(owner)).not.toContain('Is your handover still right?');
    await after(366);
    await after(370);
    expect((await titles(owner)).filter(title => title.startsWith('Is your handover'))).toHaveLength(1);
    expect(await db.$count(handoverPlan, eq(handoverPlan.ownerId, owner.userId))).toBe(1);
  });
});
