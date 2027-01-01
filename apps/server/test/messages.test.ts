import { beforeAll, describe, expect, it } from 'vitest';
import type { Actor } from '@/core/actor';
import { listBankBalances } from '@/core/bank-balances';
import { readMessage } from '@/core/bank-message';
import { createAccount, listAccounts, listTransactions } from '@/core/ledger';
import * as messages from '@/core/messages';
import { balanceAt, lockAccount, unlockAccount } from '@/core/reconcile';
import { countReview } from '@/core/review';
import { addRule } from '@/core/rules';
import type { Database } from '@/db/client';
import { bankMessage, messageKey } from '@/db/schema';
import { APP_URL, createAdmin, createDatabase, createMember, openAccount, privateSpace } from './helpers';

// All made up, in the shapes that Indian banks use. Real ones differ, and new ones belong here.

const TODAY = '2026-12-28';
const read = (text: string) => readMessage(text, TODAY);

describe('reading a bank message', () => {
  it.each([
    [
      'Rs.450.00 debited from A/c XX1234 on 26-12-26 to VPA swiggy.rzp@icici (UPI Ref No 635200000001). Not you? Call 18001234',
      -450_00,
      'Swiggy',
      '1234',
      '2026-12-26',
    ],
    [
      'Sent Rs.120.00 From HDFC Bank A/C *1234 To NAMMA METRO On 26/12/26 Ref 635200000002 Not You? Call 18001234',
      -120_00,
      'Namma Metro',
      '1234',
      '2026-12-26',
    ],
    [
      'INR 1,234.50 spent on ICICI Bank Card XX5678 on 26-Dec-26 at AMAZON PAY. Avl Lmt: INR 1,00,000.00. Not you? SMS BLOCK',
      -1234_50,
      'Amazon Pay',
      '5678',
      '2026-12-26',
    ],
    [
      'ICICI Bank Acct XX123 debited for Rs 2000.00 on 27-Dec-26; ASHOK KUMAR credited. UPI:635200000003.',
      -2000_00,
      'Ashok Kumar',
      '123',
      '2026-12-27',
    ],
    [
      'Dear Customer, Acct XX123 is credited with Rs 50,000.00 on 25-Dec-26 from ACME TOOLS LTD. UPI:635200000004',
      50_000_00,
      'Acme Tools Ltd',
      '123',
      '2026-12-25',
    ],
    [
      'Your a/c no. XXXXXXXX4321 is debited for Rs.500.00 on 26-12-2026 and a/c XXXX9999 credited (UPI Ref no 635200000005)',
      -500_00,
      'Payment',
      '4321',
      '2026-12-26',
    ],
    [
      'Rs 2,000 withdrawn from A/c XX4321 at ATM on 24-12-2026. Avl Bal Rs 12,345.67',
      -2000_00,
      'Cash withdrawal',
      '4321',
      '2026-12-24',
    ],
    [
      'Payment of Rs 5000 received on your Credit Card ending 5678 on 26/12/2026. Thank you',
      5000_00,
      'Money received',
      '5678',
      '2026-12-26',
    ],
    [
      'Alert: ₹99 spent on your card ending with 5678 at NETFLIX COM on 28-12-2026',
      -99_00,
      'Netflix Com',
      '5678',
      '2026-12-28',
    ],
    [
      'A/C X4321 credited by Rs250.00 on date 26Dec26 transfer from ZOYA KHAN Ref No 635200000006',
      250_00,
      'Zoya Khan',
      '4321',
      '2026-12-26',
    ],
    [
      'Avl Bal INR 10,000. INR 75.00 debited from A/c 4321 to VPA 9876543210@ybl on 26-12-26',
      -75_00,
      'Payment',
      '4321',
      '2026-12-26',
    ],
  ])('%s', (text, amount, payee, ending, date) => {
    expect(read(text)).toEqual({ amount, payee, ending, date });
  });

  // The wording that each bank is known to use, with every name, number and amount replaced.
  it.each([
    [
      'Dear UPI user A/C X4321 debited by 305.0 on date 26Dec26 trf to EXAMPLE CAFE Refno 100000000001 If not u? call-18001234567 for other services',
      -305_00,
      'Example Cafe',
      '4321',
    ],
    [
      'Dear Customer, Your A/C XXXXX654321 has a debit by transfer of Rs 1,500.00 on 26/12/26. Avl Bal Rs 8,500.00.',
      -1500_00,
      'Payment',
      '4321',
    ],
    [
      'Your A/C XXXXX654321 Credited INR 5,000.00 on 26/12/26 -Deposit by transfer from EXAMPLE LTD. Avl Bal INR 15,000.00',
      5000_00,
      'Example Ltd',
      '4321',
    ],
    [
      'Spent Rs.750 On HDFC Bank Card 5678 At EXAMPLE STORES On 2026-12-26:19:05:10.Not You? To Block Call 18001234',
      -750_00,
      'Example Stores',
      '5678',
    ],
    [
      'Update! INR 50,000.00 deposited in HDFC Bank A/c XX1234 on 26-DEC-26 for NEFT Cr-ICIC0000001-EXAMPLE TOOLS LTD-TEST PERSON-ICIN000000001.Avl bal INR 60,000.00',
      50000_00,
      'Example Tools Ltd',
      '1234',
    ],
    [
      'UPDATE: INR 5,000.00 debited from HDFC Bank XX1234 on 26-DEC-26. Info: ACH D- EXAMPLE FUND-ABC123. Avl bal:INR 10,000.00',
      -5000_00,
      'Example Fund',
      '1234',
    ],
    [
      'INR 1,234.50 spent using ICICI Bank Card XX5678 on 26-Dec-26 on EXAMPLE STORES. Avl Limit: INR 1,00,000.00. If not you, call 18001234',
      -1234_50,
      'Example Stores',
      '5678',
    ],
    [
      'ICICI Bank Acc XX123 debited Rs. 5,000.00 on 26-Dec-26 InfoACH*EXAMPLE FUND*. Avl Bal Rs. 10,000.00',
      -5000_00,
      'Example Fund',
      '123',
    ],
    [
      'INR 75.00 debited\nA/c no. XX4321\n26-12-26, 19:05:10\nUPI/P2M/635200000001/EXAMPLE STORES\nNot you? SMS BLOCKUPI Cust ID to 910000000000\nAxis Bank',
      -75_00,
      'Example Stores',
      '4321',
    ],
    [
      'INR 500.00 credited\nA/c no. XX4321\n26-12-26, 19:05:10 IST\nUPI/P2A/635200000001/ASHA RAO/HDFC BANK/pay - Axis Bank',
      500_00,
      'Asha Rao',
      '4321',
    ],
    [
      'Spent\nCard no. XX5678\nINR 750\n26-12-26 19:05:10\nEXAMPLE STO\nAvl Lmt INR 99250.5\nSMS BLOCK 5678 to 910000000000, if not you - Axis Bank',
      -750_00,
      'Example Sto',
      '5678',
    ],
    [
      'Rs.120.00 debited A/cX4321 and credited to examplestores@okaxis via UPI Ref No 635200000001 on 26Dec26. Call 18001234, if not done by you.',
      -120_00,
      'Examplestores',
      '4321',
    ],
    [
      'Rs.120 Dr. from A/C XXXXXX4321 and Cr. to examplestores@okaxis. Ref:635200000001. AvlBal:Rs900.10(2026:12:26 19:05:10)',
      -120_00,
      'Examplestores',
      '4321',
    ],
    [
      'A/c *4321 Debited for Rs:120.00 on 26-12-2026 19:05:10 by Mob Bk ref no 635200000001 Avl Bal Rs:900.10.If not you, Call 18001234',
      -120_00,
      'Payment',
      '4321',
    ],
    [
      'Your IDFC FIRST Bank Credit Card ending 5678 has been used for INR 750.00 at EXAMPLE STORES on 26 DEC 2026 at 07:05 PM. Avbl Limit: INR 99250',
      -750_00,
      'Example Stores',
      '5678',
    ],
    [
      'Your A/c XX4321 has been credited with Rs.90.00 on 26-12-26 by reversal of UPI txn 635200000001.',
      90_00,
      'Money received',
      '4321',
    ],
    [
      'Dear Customer, your autopay for EXAMPLE VIDEO of Rs.199.00 was successfully debited from ICICI Bank Card XX5678 on 26-Dec-26',
      -199_00,
      'Example Video',
      '5678',
    ],
    [
      '𝖱𝗌.499.00 spent on your Credit Card ending 5678 at EXAMPLE STORES on 26/12/26',
      -499_00,
      'Example Stores',
      '5678',
    ],
  ])('knows the wording of the bank: %s', (text, amount, payee, ending) => {
    expect(read(text)).toEqual({ amount, payee, ending, date: '2026-12-26' });
  });

  it.each([
    'USD 11.80 spent using ICICI Bank Card XX5678 on 26-Dec-26 on EXAMPLE CLOUD. Avl Limit: INR 17,95,899.53',
    'E-Mandate! Rs.199.00 will be deducted on 30/12/26 For EXAMPLE VIDEO mandate UMN abc@okaxis Maintain Balance',
    'Rs.500.00 payment to EXAMPLE STORES from A/c XX1234 failed on 26-12-26. Amount if debited will be reversed.',
    '123456 is your OTP for a transaction of INR 500.00 at AMAZON on card XX5678. Do not share it.',
    'Rs.999.00 will be debited from A/c XX1234 on 01-01-27 for NETFLIX autopay',
    'Your Credit Card XX5678 statement is ready. Total due Rs 12,345.00, minimum amount due Rs 617.00 by 05-01-27',
    'Transaction of Rs.450.00 on card XX5678 at SHOP was declined due to insufficient funds',
    'You are eligible for a pre-approved loan of Rs 5,00,000. Apply now!',
    'RAVI has requested money from you. Rs.200.00 will be debited on approval',
    'Avl Bal in A/c XX1234 as of 26-12-26 is Rs 12,345.67',
    'Your parcel arrives today between 2 and 4 pm.',
    'USD 12.50 spent on card XX5678 at OPENSHOP on 26-12-26',
    '',
  ])('says nothing for: %s', text => {
    expect(read(text)).toBeNull();
  });

  it('does not believe a date far away', () => {
    expect(read('Rs.10.00 debited from A/c XX1234 on 26-12-24 to VPA tea@upi')?.date).toBe(TODAY);
    expect(read('Rs.10.00 debited from A/c XX1234 on 26-06-27 to VPA tea@upi')?.date).toBe(TODAY);
  });
});

describe('receiving them', () => {
  let db: Database;
  let admin: Actor;
  const now = new Date('2026-12-28T06:00:00Z');

  beforeAll(async () => {
    ({ db } = await createDatabase());
    admin = await createAdmin(db);
  });

  async function person(name: string) {
    const actor = await createMember(db, admin, name);
    const spaceId = await privateSpace(db, actor);
    const bank = await openAccount(db, actor, spaceId, 'Bank', 1_00_000_00);
    const send = async (text: string) => (await messages.receiveMessage(db, actor, text, now)).status;
    const list = async () => {
      const query = {
        space: spaceId,
        search: '',
        type: 'all',
        sort: 'date',
        direction: 'desc',
        page: 1,
        pageSize: 50,
      } as const;
      return (await listTransactions(db, actor, query)).rows.filter(row => row.type !== 'opening');
    };
    return { actor, spaceId, bank, send, list };
  }
  const swiggy = (amount: string, ref = '1') =>
    `Rs.${amount} debited from A/c XX1234 on 26-12-26 to VPA swiggy@icici (UPI Ref No ${ref})`;

  it('waits for an account once, and then knows it', async () => {
    const { actor, spaceId, bank, send, list } = await person('asha');
    expect(await send(swiggy('450.00', '1'))).toBe('waiting');
    expect(await send(swiggy('60.00', '2'))).toBe('waiting');
    expect(await send('Rs.70.00 debited from A/c XX9999 on 26-12-26 to VPA tea@upi')).toBe('waiting');
    expect(await countReview(db, actor)).toBe(3);
    const waiting = await messages.listWaiting(db, actor);
    expect(waiting).toHaveLength(3);
    const first = waiting.find(item => item.amount === -450_00)!;
    expect(first).toMatchObject({ payee: 'Swiggy', ending: '1234' });
    expect(await messages.placeMessage(db, actor, first.id, bank)).toEqual({ count: 2 });
    expect((await listAccounts(db, actor, spaceId))[0]!.endings).toEqual(['1234']);
    expect(await list()).toMatchObject([
      { description: 'Swiggy', category: 'Eating out', addedBy: 'message', needsReview: true },
      { description: 'Swiggy' },
    ]);
    expect(await send(swiggy('80.00', '3'))).toBe('added');
    expect(await list()).toHaveLength(3);
    await messages.ignoreMessage(db, actor, (await messages.listWaiting(db, actor))[0]!.id);
    expect(await messages.listWaiting(db, actor)).toEqual([]);
  });

  it('notices the same message, and a payment that was already written down', async () => {
    const { actor, bank, send, list } = await person('bina');
    await messages.setEndings(db, actor, bank, ['1234']);
    const twice = await Promise.all([send(swiggy('10.00')), send(`  ${swiggy('10.00')}\n`)]);
    expect(twice.sort()).toEqual(['added', 'known']);
    expect(await list()).toHaveLength(1);
    // The same shop and amount again, but another payment.
    expect(await send(swiggy('10.00', '2'))).toBe('added');
    expect(await list()).toHaveLength(2);
    const { addEntry } = await import('@/core/ledger');
    const byHand = { type: 'expense' as const, accountId: bank, amount: 99_00, category: 'Fun', date: '2026-12-27' };
    await addEntry(db, actor, { ...byHand, description: 'Dinner' });
    expect(await send(swiggy('99.00', '3'))).toBe('known');
    expect(await send(swiggy('99.00', '4'))).toBe('added');
  });

  it('follows the rules of the person, and trusts only them', async () => {
    const { actor, spaceId, bank, send, list } = await person('chitra');
    await messages.setEndings(db, actor, bank, ['1234']);
    await addRule(db, actor, { spaceId, kind: 'expense', text: 'swiggy', category: 'Groceries', rename: 'Instamart' });
    await send(swiggy('10.00'));
    expect((await list())[0]).toMatchObject({ description: 'Instamart', category: 'Groceries', needsReview: false });
  });

  it('asks when two accounts fit, and keeps no text', async () => {
    const { actor, spaceId, bank, send } = await person('dev');
    const card = await createAccount(db, actor, {
      spaceId,
      name: 'Card',
      kind: 'card',
      holder: null,
      openingBalance: 0,
      date: '2026-12-01',
    });
    await messages.setEndings(db, actor, bank, ['1234']);
    await messages.setEndings(db, actor, card, ['234']);
    expect(await send(swiggy('10.00'))).toBe('waiting');
    expect(await send('123456 is the OTP for Rs 10 at a shop')).toBe('ignored');
    const stored = JSON.stringify(await db.select().from(bankMessage));
    expect(stored).not.toContain('UPI Ref');
    expect(stored).not.toContain('OTP');
  });

  it('keeps a payment waiting when that day was already checked against the bank', async () => {
    const { actor, bank, send, list } = await person('gita');
    await messages.setEndings(db, actor, bank, ['1234']);
    const { balance } = await balanceAt(db, actor, bank, TODAY);
    await lockAccount(db, actor, bank, { date: TODAY, balance });
    expect(await send(swiggy('10.00'))).toBe('waiting');
    const [waiting] = await messages.listWaiting(db, actor);
    await expect(messages.placeMessage(db, actor, waiting!.id, bank)).rejects.toThrow('Unlock that account first');
    await unlockAccount(db, actor, bank);
    await messages.placeMessage(db, actor, waiting!.id, bank);
    expect((await list())[0]).toMatchObject({ amount: -10_00, addedBy: 'message' });
  });

  it('works with a key that opens nothing else, until it is removed', async () => {
    const { actor } = await person('esha');
    const stranger = await person('farah');
    const { id, token, url } = await messages.addMessageKey(db, actor, APP_URL, 'My phone');
    expect(url).toBe(`${APP_URL}/bank-messages`);
    expect(JSON.stringify(await db.select().from(messageKey))).not.toContain(token);
    expect((await messages.openMessageKey(db, token))?.actor.userId).toBe(actor.userId);
    expect(await messages.openMessageKey(db, `${token}x`)).toBeNull();
    await expect(messages.removeMessageKey(db, stranger.actor, id)).rejects.toThrow('not found');
    await messages.removeMessageKey(db, actor, id);
    expect(await messages.openMessageKey(db, token)).toBeNull();
    const ai: Actor = { ...actor, via: 'ai' };
    await expect(messages.addMessageKey(db, ai, APP_URL, 'x')).rejects.toThrow('AI');
    await expect(messages.listWaiting(db, ai)).rejects.toThrow('AI');
  });
});

describe('the balance a message prints', () => {
  let db: Database;
  let admin: Actor;

  beforeAll(async () => {
    ({ db } = await createDatabase());
    admin = await createAdmin(db);
  });

  async function person(name: string) {
    const actor = await createMember(db, admin, name);
    const bank = await openAccount(db, actor, await privateSpace(db, actor), 'Bank', 1000_00);
    await messages.setEndings(db, actor, bank, ['1234']);
    let minute = 0;
    const send = async (text: string) =>
      (await messages.receiveMessage(db, actor, text, new Date(Date.UTC(2026, 11, 28, 6, minute++)))).status;
    const found = async () => (await listBankBalances(db, actor))[0];
    return { actor, bank, send, found };
  }
  const paid = (amount: number, left: number, day = '28-12-26') =>
    `Rs.${amount}.00 debited from A/c XX1234 on ${day} to VPA tea${amount}@upi. Avl Bal Rs ${left}.00`;

  it('agrees, then notices a missing payment, and is content once it is there', async () => {
    const { actor, bank, send, found } = await person('hari');
    expect(await found()).toBeUndefined();
    await send(paid(100, 900));
    expect(await found()).toEqual({ accountId: bank, date: TODAY, bank: 900_00, app: 900_00, agrees: true });
    // The bank took 50 in between, without a message.
    await send(paid(200, 650));
    expect(await found()).toMatchObject({ bank: 650_00, app: 700_00, agrees: false });
    const { addEntry } = await import('@/core/ledger');
    const missing = { type: 'expense' as const, accountId: bank, amount: 50_00, category: 'Fun', date: TODAY };
    await addEntry(db, actor, { ...missing, description: 'Bank fee' });
    expect(await found()).toMatchObject({ agrees: true });
    // The day goes on, and that is no mistake of the balance from before.
    await addEntry(db, actor, { ...missing, amount: 5_00, description: 'Tea' });
    expect(await found()).toMatchObject({ app: 645_00, agrees: true });
  });

  it('takes a message that only names the balance, and keeps the newest', async () => {
    const { send, found } = await person('indu');
    expect(await send('Avl Bal in A/c XX1234 as of 28-12-26 is Rs 990.00')).toBe('noted');
    expect(await found()).toMatchObject({ bank: 990_00, agrees: false });
    expect(await send('Avl Bal in A/c XX1234 as of 27-12-26 is Rs 5.00')).toBe('noted');
    expect(await found()).toMatchObject({ bank: 990_00 });
    expect(await send('Avl Bal in A/c XX9999 as of 28-12-26 is Rs 5.00')).toBe('ignored');
  });

  it('remembers it while the message waits for its account', async () => {
    const { actor, bank, send, found } = await person('jaya');
    await messages.setEndings(db, actor, bank, []);
    await send(paid(100, 900));
    await send(paid(200, 700));
    expect(await found()).toBeUndefined();
    const [first] = await messages.listWaiting(db, actor);
    await messages.placeMessage(db, actor, first!.id, bank);
    expect(await found()).toMatchObject({ bank: 700_00, agrees: true });
    await messages.setEndings(db, actor, bank, ['9999']);
    expect(await found()).toBeUndefined();
  });

  it('is silent for a checked day, other people and cards', async () => {
    const { actor, bank, send, found } = await person('kiran');
    const stranger = await person('lata');
    await send(paid(100, 800));
    expect(await found()).toMatchObject({ agrees: false });
    expect(await stranger.found()).toBeUndefined();
    const { balance } = await balanceAt(db, actor, bank, TODAY);
    await lockAccount(db, actor, bank, { date: TODAY, balance });
    expect(await found()).toBeUndefined();
  });
});
