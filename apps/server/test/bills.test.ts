import type { Bill } from '@richebutler/contract';
import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import * as access from '@/core/access';
import type { Actor } from '@/core/actor';
import * as bills from '@/core/bills';
import { setFeature } from '@/core/features';
import { addEntry, createAccount, listAccounts, listTransactions, setDeleted } from '@/core/ledger';
import { countUnread, listNotifications, setMuted } from '@/core/notifications';
import { occurrence } from '@/core/schedule';
import { changeMember, createFamilySpace } from '@/core/spaces';
import { getToday } from '@/core/today';
import type { Database } from '@/db/client';
import { emailOutbox } from '@/db/schema';
import type { Email } from '@/email';
import { sendQueued } from '@/outbox';
import { sendReminders, setReminderSettings, stageOf } from '@/reminders';
import { APP_URL, createAdmin, createDatabase, createMember, openAccount, privateSpace, tokenOf } from './helpers';

let db: Database;
let admin: Actor;

beforeAll(async () => {
  ({ db } = await createDatabase());
  admin = await createAdmin(db);
});

async function person(name: string, on = db, inviter = admin, balance = 50_000_00) {
  const actor = await createMember(on, inviter, name);
  const spaceId = await privateSpace(on, actor);
  const accountId = await openAccount(on, actor, spaceId, 'HDFC', balance);
  const add = (change: Partial<bills.BillInput> = {}) =>
    bills.createBill(on, actor, {
      name: 'Rent',
      kind: 'bill',
      amount: 20_000_00,
      accountId,
      category: 'Home',
      frequency: 'monthly',
      nextDue: '2026-12-28',
      endDate: null,
      remindDaysBefore: 3,
      responsibleId: actor.userId,
      ...change,
    });
  const get = async (id: string): Promise<Bill> =>
    (await bills.listBills(on, actor, 'all')).find(item => item.id === id)!;
  const balanceNow = async () => (await listAccounts(on, actor, 'all')).find(item => item.id === accountId)!.balance;
  const pay = (id: string, dueDate: string, amount = 20_000_00) =>
    bills.payBill(on, actor, id, { dueDate, amount, date: dueDate, accountId });
  return { actor, spaceId, accountId, add, get, balanceNow, pay };
}

describe('dates', () => {
  const series = (start: string, frequency: Parameters<typeof occurrence>[1], count: number) =>
    Array.from({ length: count }, (_, step) => occurrence(start, frequency, step, null));

  it('return to the 31st after shorter months, across years and leap days', () => {
    expect(series('2027-10-31', 'monthly', 6)).toEqual([
      '2027-10-31',
      '2027-11-30',
      '2027-12-31',
      '2028-01-31',
      '2028-02-29',
      '2028-03-31',
    ]);
    expect(series('2028-02-29', 'yearly', 5)).toEqual([
      '2028-02-29',
      '2029-02-28',
      '2030-02-28',
      '2031-02-28',
      '2032-02-29',
    ]);
    expect(series('2026-11-30', 'quarterly', 3)).toEqual(['2026-11-30', '2027-02-28', '2027-05-30']);
    expect(series('2026-12-28', 'weekly', 2)).toEqual(['2026-12-28', '2027-01-04']);
    expect(series('2026-12-28', 'once', 2)).toEqual(['2026-12-28', null]);
  });

  it('stop after the end date', () => {
    expect(occurrence('2026-12-10', 'monthly', 1, '2027-01-10')).toBe('2027-01-10');
    expect(occurrence('2026-12-10', 'monthly', 2, '2027-01-10')).toBeNull();
  });
});

describe('paying', () => {
  it('records the real amount, moves to the next date, and undo restores everything', async () => {
    const { actor, add, get, pay, balanceNow } = await person('payer');
    const id = await add({ nextDue: '2026-12-31' });
    await pay(id, '2026-12-31', 21_500_00);
    expect(await balanceNow()).toBe(28_500_00);
    expect(await get(id)).toMatchObject({ nextDue: '2027-01-31', last: { dueDate: '2026-12-31', status: 'paid' } });
    await pay(id, '2027-01-31');
    expect((await get(id)).nextDue).toBe('2027-02-28');

    await expect(bills.undoPayment(db, actor, id, '2026-12-31')).rejects.toMatchObject({ kind: 'conflict' });
    await bills.undoPayment(db, actor, id, '2027-01-31');
    await bills.undoPayment(db, actor, id, '2026-12-31');
    expect(await balanceNow()).toBe(50_000_00);
    expect(await get(id)).toMatchObject({ nextDue: '2026-12-31', last: null });
    await pay(id, '2026-12-31');
    expect((await get(id)).nextDue).toBe('2027-01-31');
  });

  it('pays one month only, however often the button is pressed', async () => {
    const { add, get, pay, balanceNow } = await person('hurried');
    const id = await add();
    const results = await Promise.allSettled(Array.from({ length: 5 }, () => pay(id, '2026-12-28')));
    expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1);
    expect(await balanceNow()).toBe(30_000_00);
    expect((await get(id)).nextDue).toBe('2027-01-28');
  });

  it('treats a SIP and a card payment as moved money, not spending', async () => {
    const { actor, spaceId, add, pay } = await person('investor');
    const open = (name: string, kind: 'investment' | 'card') =>
      createAccount(db, actor, { spaceId, name, kind, holder: null, openingBalance: 0, date: '2026-12-01' });
    const [funds, card] = [await open('Funds', 'investment'), await open('Card', 'card')];
    const sip = await add({ name: 'Flexi SIP', kind: 'sip', amount: 5_000_00, toAccountId: funds });
    const cardBill = await add({ name: 'Card bill', kind: 'card', amount: 7_000_00, toAccountId: card });

    // The SIP is still to be set aside. Card spending was already counted when it happened.
    expect(await getToday(db, actor, 'all', '2026-12-26')).toMatchObject({ stillDue: 5_000_00, left: -5_000_00 });
    await pay(sip, '2026-12-28', 5_000_00);
    await pay(cardBill, '2026-12-28', 7_000_00);
    const after = await getToday(db, actor, 'all', '2026-12-28');
    expect(after).toMatchObject({ spent: 0, saved: 5_000_00, stillDue: 0, left: -5_000_00, netWorth: 50_000_00 });
    await expect(add({ kind: 'sip', toAccountId: card })).rejects.toMatchObject({ kind: 'invalid' });
    await expect(add({ kind: 'sip' })).rejects.toMatchObject({ kind: 'invalid' });
  });

  it('can use a transaction that is already there, once, and undo leaves it in place', async () => {
    const { actor, accountId, add, get, balanceNow } = await person('importer');
    const existing = await addEntry(db, actor, {
      type: 'expense',
      accountId,
      category: 'Home',
      amount: 19_800_00,
      date: '2026-12-27',
      description: 'NEFT LANDLORD',
    });
    const id = await add();
    const other = await add({ name: 'Other' });
    expect((await bills.findMatches(db, actor, id)).map(item => item.id)).toEqual([existing]);
    await bills.payBill(db, actor, id, { dueDate: '2026-12-28', transactionId: existing });
    expect(await balanceNow()).toBe(30_200_00);
    expect(await bills.findMatches(db, actor, other)).toEqual([]);
    await expect(
      bills.payBill(db, actor, other, { dueDate: '2026-12-28', transactionId: existing })
    ).rejects.toMatchObject({ kind: 'conflict' });
    // Deleting it here would leave the bill marked as paid by nothing.
    await expect(setDeleted(db, actor, existing, true)).rejects.toMatchObject({ kind: 'conflict' });
    await bills.undoPayment(db, actor, id, '2026-12-28');
    expect(await balanceNow()).toBe(30_200_00);
    expect((await get(id)).nextDue).toBe('2026-12-28');
    await setDeleted(db, actor, existing, true);
  });

  it('skips without moving money, and ends when it should', async () => {
    const { actor, add, get, pay, balanceNow } = await person('skipper');
    const id = await add({ endDate: '2027-01-28' });
    await bills.skipPayment(db, actor, id, '2026-12-28');
    expect(await balanceNow()).toBe(50_000_00);
    await pay(id, '2027-01-28');
    expect((await get(id)).nextDue).toBeNull();
    await bills.undoPayment(db, actor, id, '2027-01-28');
    expect((await get(id)).nextDue).toBe('2027-01-28');
    const once = await add({ frequency: 'once' });
    await pay(once, '2026-12-28');
    expect((await get(once)).nextDue).toBeNull();
  });

  it('keeps its rhythm when only the name changes, and starts anew when the date does', async () => {
    const { actor, accountId, add, get, pay } = await person('editor');
    const id = await add({ nextDue: '2027-01-31' });
    await pay(id, '2027-01-31');
    const input = { ...(await get(id)), category: 'Home', accountId, name: 'New rent', nextDue: '2027-02-28' };
    await bills.updateBill(db, actor, id, input);
    await pay(id, '2027-02-28');
    expect(await get(id)).toMatchObject({ name: 'New rent', nextDue: '2027-03-31' });
    await bills.updateBill(db, actor, id, { ...input, nextDue: '2027-03-05' });
    await expect(bills.updateBill(db, actor, id, { ...input, nextDue: '2027-01-31' })).rejects.toMatchObject({
      kind: 'conflict',
    });
    await pay(id, '2027-03-05');
    expect((await get(id)).nextDue).toBe('2027-04-05');
  });

  it('can be removed and brought back, keeping past payments', async () => {
    const { actor, add, get, pay, balanceNow } = await person('remover');
    const id = await add();
    await pay(id, '2026-12-28');
    await bills.setBillRemoved(db, actor, id, true);
    expect(await get(id)).toBeUndefined();
    await expect(pay(id, '2027-01-28')).rejects.toMatchObject({ kind: 'missing' });
    expect(await balanceNow()).toBe(30_000_00);
    await bills.setBillRemoved(db, actor, id, false);
    expect((await get(id)).nextDue).toBe('2027-01-28');
  });
});

describe('a SIP without an investment account', () => {
  it('makes one for its money, and only for a SIP', async () => {
    const { actor, add, get } = await person('sipper');
    const investments = async () =>
      (await listAccounts(db, actor, 'all')).filter(item => item.kind === 'investment').map(item => item.name);
    await expect(add({ kind: 'sip', category: undefined })).rejects.toThrow('investment account');
    await add({ toNewAccount: 'Mutual funds' });
    expect(await investments()).toEqual([]);
    const id = await add({ kind: 'sip', category: undefined, toNewAccount: 'Mutual funds' });
    expect(await investments()).toEqual(['Mutual funds']);
    expect((await get(id)).target).toBe('Mutual funds');
  });
});

describe('what is due', () => {
  it('lists late and coming payments, and warns when earlier ones use up the account', async () => {
    const { actor, add } = await person('short', db, admin, 25_000_00);
    await add({ name: 'Late', nextDue: '2026-11-20', amount: 4_000_00 });
    await add({ name: 'Rent', nextDue: '2026-12-28' });
    await add({ name: 'Next year', nextDue: '2027-01-15', amount: 1_00 });
    const today = await getToday(db, actor, 'all', '2026-12-26');
    expect(today.dues.map(item => [item.name, item.dueDate, item.shortBy, item.isNext])).toEqual([
      ['Late', '2026-11-20', 0, true],
      ['Late', '2026-12-20', 0, false],
      ['Rent', '2026-12-28', 3_000_00, true],
    ]);
    expect(today.stillDue).toBe(28_000_00);
    // Lists of several spaces mark what is shared.
    expect((await bills.listBills(db, actor, 'all'))[0]!.spaceId).toBe(today.dues[0]!.spaceId);
  });
});

describe('who may do what', () => {
  it('hides bills from strangers and admins, and stops viewers from changing them', async () => {
    const owner = await person('owner');
    const stranger = await person('stranger');
    const id = await owner.add({ name: 'Secret' });
    const payment = { dueDate: '2026-12-28', amount: 1, date: '2026-12-28', accountId: owner.accountId };
    for (const actor of [stranger.actor, admin]) {
      expect((await bills.listBills(db, actor, 'all')).map(item => item.name)).not.toContain('Secret');
      const attempts = await Promise.allSettled([
        bills.listBills(db, actor, owner.spaceId),
        bills.payBill(db, actor, id, payment),
        bills.skipPayment(db, actor, id, '2026-12-28'),
        bills.undoPayment(db, actor, id, '2026-12-28'),
        bills.setBillRemoved(db, actor, id, true),
        bills.findMatches(db, actor, id),
      ]);
      for (const attempt of attempts)
        expect(attempt).toMatchObject({ status: 'rejected', reason: { kind: 'missing' } });
    }
    await expect(stranger.add({ accountId: owner.accountId })).rejects.toMatchObject({ kind: 'missing' });
    await expect(owner.add({ responsibleId: stranger.actor.userId })).rejects.toMatchObject({ kind: 'invalid' });

    const family = await createFamilySpace(db, owner.actor, 'Home');
    const joint = await openAccount(db, owner.actor, family.id, 'Joint', 100);
    const invite = await access.createInvite(db, owner.actor, APP_URL, { spaceId: family.id, role: 'viewer' });
    await access.acceptInvite(db, stranger.actor, tokenOf(invite.url));
    const shared = await owner.add({ name: 'Shared', accountId: joint, responsibleId: stranger.actor.userId });
    expect((await bills.listBills(db, stranger.actor, family.id))[0]).toMatchObject({ name: 'Shared', canEdit: false });
    await expect(bills.skipPayment(db, stranger.actor, shared, '2026-12-28')).rejects.toMatchObject({
      kind: 'forbidden',
    });
    // Paying a family bill from a private account would mix the two spaces.
    await expect(bills.payBill(db, owner.actor, shared, payment)).rejects.toMatchObject({ kind: 'invalid' });

    await changeMember(db, owner.actor, family.id, stranger.actor.userId, null);
    expect((await owner.get(shared)).responsibleId).toBeNull();
  });
});

describe('reminders', () => {
  it('names each stage once, so a day offline loses nothing', () => {
    const at = (today: string) => stageOf('2026-12-28', today, 3);
    expect(at('2026-12-24')).toBeNull();
    expect(at('2026-12-25')).toBe(at('2026-12-27'));
    expect(at('2026-12-28')).toBe('2026-12-28:today');
    expect(at('2026-12-29')).toBe(at('2027-01-04'));
    expect(at('2027-01-05')).not.toBe(at('2027-01-04'));
  });

  async function setting(name: string, balance?: number) {
    const { db: own } = await createDatabase();
    const boss = await createAdmin(own);
    const someone = await person(name, own, boss, balance);
    const run = (now: string) => sendReminders(own, { appUrl: APP_URL, emailReady: true, now: new Date(now) });
    const messages = async () =>
      (await listNotifications(own, someone.actor, { unreadOnly: false, page: 1, pageSize: 50 })).rows.map(
        row => row.title
      );
    const emails = () => own.select().from(emailOutbox);
    return { own, boss, ...someone, run, messages, emails };
  }

  it('send one summary a day at the person’s own hour, and stay quiet when nothing is due', async () => {
    const { actor, own, add, pay, run, messages, emails } = await setting('daily', 25_000_00);
    await add();
    await add({ name: 'Netflix', kind: 'subscription', category: 'Fun', amount: 649_00, nextDue: '2026-12-25' });
    await add({ name: 'Far away', nextDue: '2027-02-01' });

    // 07:30 in India is before their 8 o'clock. 08:30 is after.
    await run('2026-12-25T02:00:00Z');
    expect(await messages()).toEqual([]);
    await Promise.all([run('2026-12-25T03:00:00Z'), run('2026-12-25T03:00:00Z')]);
    await run('2026-12-25T12:00:00Z');
    expect(await messages()).toEqual(['2 payments need you']);
    const [email] = await emails();
    expect(email!.text).toContain('Netflix is due today');
    expect(email!.text).toContain('Rent is due in 3 days');
    expect(email!.text).not.toMatch(/₹|649|20,?000|Far away/);

    await run('2026-12-26T03:00:00Z');
    expect(await messages()).toHaveLength(2);
    expect((await messages())[0]).toBe('Netflix is 1 day late');
    await run('2026-12-27T03:00:00Z');
    expect(await messages()).toHaveLength(2);
    const rent = (await bills.listBills(own, actor, 'all')).find(item => item.name === 'Rent')!;
    await pay(rent.id, '2026-12-28');
    await run('2026-12-28T03:00:00Z');
    expect(await messages()).toHaveLength(2);
  });

  it('warn about a short account, and follow the choices a person made', async () => {
    const { own, actor, add, run, messages, emails } = await setting('chooser', 1_000_00);
    await setReminderSettings(own, actor, { timezone: 'America/New_York', hour: 20, email: true, showAmounts: true });
    await add({ nextDue: '2026-12-25' });
    await run('2026-12-25T23:00:00Z');
    expect(await messages()).toEqual([]);
    // 21:00 on the 25th in New York, although it is already the 26th in UTC.
    await run('2026-12-26T02:00:00Z');
    expect(await messages()).toEqual(['Rent is due today']);
    expect((await emails())[0]!.text).toContain('Rent is due today, ₹20,000. HDFC may not have enough');

    await setReminderSettings(own, actor, { timezone: 'Asia/Kolkata', hour: 0, email: false, showAmounts: false });
    await run('2026-12-27T12:00:00Z');
    expect(await messages()).toHaveLength(2);
    expect(await emails()).toHaveLength(1);
    await setMuted(own, actor, ['bills']);
    await run('2027-01-10T12:00:00Z');
    expect(await messages()).toHaveLength(2);
    await expect(
      setReminderSettings(own, actor, { timezone: 'Mars/Base', hour: 8, email: true, showAmounts: false })
    ).rejects.toMatchObject({ kind: 'invalid' });
  });

  it('go to the owners when nobody is responsible, and stop with the feature', async () => {
    const { own, boss, actor, add, run } = await setting('unassigned');
    const family = await createFamilySpace(own, actor, 'Home');
    const joint = await openAccount(own, actor, family.id, 'Joint', 100);
    const invite = await access.createInvite(own, actor, APP_URL, { spaceId: family.id, role: 'editor' });
    await access.acceptInvite(own, boss, tokenOf(invite.url));
    await add({ accountId: joint, responsibleId: null, nextDue: '2026-12-25' });
    const before = await countUnread(own, boss);
    await setFeature(own, boss, 'bills', false);
    await run('2026-12-25T03:00:00Z');
    await expect(add()).rejects.toMatchObject({ kind: 'forbidden' });
    await setFeature(own, boss, 'bills', true);
    const unread = await countUnread(own, actor);
    await run('2026-12-25T03:00:00Z');
    expect(await countUnread(own, actor)).toBe(unread + 1);
    expect(await countUnread(own, boss)).toBe(before);
  });
});

describe('waiting emails', () => {
  it('are sent once, tried again later after a failure, and finally given up', async () => {
    const { db: own } = await createDatabase();
    const sent: Email[] = [];
    const works = async (email: Email) => void sent.push(email);
    const fails = async () => {
      throw new Error('no connection');
    };
    const start = new Date('2026-12-25T03:00:00Z');
    const add = (subject: string) =>
      own.insert(emailOutbox).values({ to: 'a@example.test', subject, text: 'x', sendAfter: start });
    await add('one');
    await sendQueued(own, null, start);
    await Promise.all([sendQueued(own, works, start), sendQueued(own, works, start)]);
    expect(sent.map(email => email.subject)).toEqual(['one']);

    await add('two');
    await expect(sendQueued(own, fails, start)).rejects.toThrow('could not be sent');
    await sendQueued(own, works, start);
    expect(sent).toHaveLength(1);
    await sendQueued(own, works, new Date(start.getTime() + 3 * 60_000));
    expect(sent).toHaveLength(2);

    await add('three');
    for (let hour = 0; hour < 8; hour++) {
      await sendQueued(own, fails, new Date(start.getTime() + hour * 5 * 3_600_000)).catch(() => {});
    }
    expect(await own.$count(emailOutbox, eq(emailOutbox.subject, 'three'))).toBe(0);
  });
});

it('lists a bill payment like any other transaction', async () => {
  const { actor, add, pay } = await person('lister');
  await pay(await add(), '2026-12-28');
  const page = await listTransactions(db, actor, {
    space: 'all',
    search: 'rent',
    type: 'expense',
    sort: 'date',
    direction: 'desc',
    page: 1,
    pageSize: 10,
  });
  expect(page.rows).toMatchObject([{ description: 'Rent', category: 'Home', amount: -20_000_00 }]);
});
