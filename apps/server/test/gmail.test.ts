import { beforeAll, describe, expect, it } from 'vitest';
import type { Actor } from '@/core/actor';
import { BANK_DOMAINS, plainOf, readMail, senderOf, type Mail } from '@/core/bank-mail';
import { importCas } from '@/core/cas-import';
import { importDemat } from '@/core/demat-import';
import * as core from '@/core/gmail';
import { getPortfolio } from '@/core/holdings';
import { addEntry, createAccount, listTransactions, setDeleted } from '@/core/ledger';
import * as messages from '@/core/messages';
import { listNotifications } from '@/core/notifications';
import { countReview } from '@/core/review';
import { FieldCipher } from '@/core/secrets';
import type { Database } from '@/db/client';
import { bankMessage, gmailConnection } from '@/db/schema';
import { createAdmin, createDatabase, createMember, openAccount, privateSpace } from './helpers';

// All made up, in the shapes that Indian banks use. Nothing here ever asks Google.

const SECRET = 'test-secret-test-secret-test-secret';
const cipher = new FieldCipher(SECRET);
const NOW = new Date('2026-12-28T06:00:00Z');
const later = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000);

const base64 = (text: string) => Buffer.from(text).toString('base64url');
let serial = 0;
interface MailInput {
  text?: string;
  html?: string;
  from?: string;
  subject?: string;
  /** What Google found out about the sender. */
  checked?: string | null;
  at?: Date;
  pdf?: string;
}
function mail({ text, html, from = 'alerts@hdfcbank.bank.in', subject = 'Alert', checked, at, pdf }: MailInput): Mail {
  const domain = from.replace(/>$/, '').split('@').at(-1)!;
  const result = checked === undefined ? `dkim=pass header.i=@${domain}; dmarc=pass header.from=${domain}` : checked;
  return {
    id: `mail${++serial}`,
    internalDate: String((at ?? later(5)).getTime()),
    payload: {
      mimeType: 'multipart/mixed',
      headers: [
        { name: 'From', value: from },
        { name: 'Subject', value: subject },
        ...(result === null ? [] : [{ name: 'Authentication-Results', value: `mx.google.com; ${result}` }]),
      ],
      parts: [
        ...(text ? [{ mimeType: 'text/plain', body: { data: base64(text) } }] : []),
        ...(html ? [{ mimeType: 'text/html', body: { data: base64(html) } }] : []),
        ...(pdf ? [{ mimeType: 'application/pdf', filename: `${pdf}.pdf`, body: { attachmentId: pdf } }] : []),
      ],
    },
  };
}

const ADVICE =
  '<p>If you did not authorize this transaction, please call 18001234.</p><p>Never share your OTP or password. Win offers daily!</p>';

describe('reading the mail of a bank', () => {
  const read = (input: MailInput) => readMail(mail(input), '2026-12-28');

  it('finds the payment between greetings and advice', () => {
    const html = `<html><head><style>.a{color:red}</style></head><body><p>Dear Customer,</p><p>Rs.450.00 has been debited
      from account 1234 to VPA swiggy.rzp@icici on 26-12-26.</p><p>Your UPI transaction reference number is 635200000001.</p>${ADVICE}</body></html>`;
    expect(read({ html })).toEqual({ amount: -450_00, payee: 'Swiggy', ending: '1234', date: '2026-12-26' });
  });

  it('reads a card that was used', () => {
    const html = `<div>Your Example Bank Credit Card XX5678 has been used for a transaction of INR 1,234.50 on Dec 26, 2026 at 10:10:10. Info: AMAZON PAY.</div>
      <div>The Available Credit Limit on your card is INR 1,00,000.00.</div>${ADVICE}`;
    expect(read({ html })).toEqual({ amount: -1234_50, payee: 'Amazon Pay', ending: '5678', date: '2026-12-26' });
  });

  it('reads a table', () => {
    const html = `<table><tr><td>Amount Debited:</td><td>INR 99.00</td></tr><tr><td>Account Number:</td><td>XX4321</td></tr>
      <tr><td>Date &amp; Time:</td><td>26-12-26, 10:10:10</td></tr></table>${ADVICE}`;
    expect(read({ html })).toMatchObject({ amount: -99_00, ending: '4321', date: '2026-12-26' });
  });

  it('reads money that came in', () => {
    const text =
      'Dear Customer,\nRs. 5,000.00 is credited to your account XX1234 on 26-12-26 by VPA asha@upi.\nRegards';
    expect(read({ text })).toMatchObject({ amount: 5000_00, ending: '1234', payee: 'Asha' });
  });

  // The wording and the order of real mails, with everything in them made up.
  it.each<[string, string, ReturnType<typeof readMail>]>([
    [
      'HDFC, UPI from an account',
      `<td>Dear Customer,<br><br>Greetings from HDFC Bank!<br><br>Rs.45.00 is debited from your account ending 1234 towards VPA
       ******0001@upi (Mr T. Person) on 21-12-26.<br><br>UPI transaction reference no.: 100000000001.</td>`,
      { amount: -45_00, payee: 'Mr T Person', ending: '1234', date: '2026-12-21' },
    ],
    [
      'HDFC, UPI from a RuPay card',
      `<td>We're sharing this alert to help you quickly check a recent <b>UPI transaction</b> made using your <b>RuPay Credit Card.</b>
       <br><br><b>Transaction Details:<br>Rs.45.00</b> has been <b>debited</b> from your <b>RuPay Credit Card (ending 5678)</b><br>
       Paid to <b>************0002@upi</b><br>Date: <b>14-12-26<br>UPI Transaction Reference Number: 100000000002</b><br>
       If <b>you made this transaction,</b> no action is needed.</td>`,
      { amount: -45_00, payee: 'Payment', ending: '5678', date: '2026-12-14' },
    ],
    [
      'HDFC, card',
      `<td>We would like to inform you that <b>Rs. 1250.00</b> has been debited from your HDFC Bank Credit Card ending <b>5678</b>
       towards <b>BURGER PLACE</b> on <b>07 Dec, 2026 at 11:12:13</b>. <br>To check your available balance, you may use:</td>`,
      { amount: -1250_00, payee: 'Burger Place', ending: '5678', date: '2026-12-07' },
    ],
    [
      'HDFC, money in',
      `<td>We're writing to inform you that Rs.2500.00 has been successfully credited to your HDFC Bank account ending in 1234.<br><br>
       Transaction Details: <br>a. Date: 13-12-26 <br>b. Sender: TEST SENDER (VPA: ******0003@upi) <br>c. UPI Reference No.: 100000000003</td>`,
      { amount: 2500_00, payee: 'Test Sender', ending: '1234', date: '2026-12-13' },
    ],
    [
      'HDFC, a standing order',
      `<p>Dear Customer, <br/><br/>Rs.8000.00  has been debited from HDFC Bank Account Number XXXXXXXXXX1234 towards EXAMPLE CLEARING
       CORP LTD/00AAA0  with UMRN HDFC7000000000000500  on 11-Dec-2026.</p>`,
      { amount: -8000_00, payee: 'Example Clearing Corp Ltd', ending: '1234', date: '2026-12-11' },
    ],
    [
      'ICICI, card',
      `<font>Your ICICI Bank Credit Card XX9876 has been used for a transaction of INR 299.00 on Dec 20, 2026 at 10:10:10. Info: EXAMPLE TV.
       <br /><br />The Available Credit Limit on your card is INR 3,00,000.00 and Total Credit Limit is INR 4,00,000.00.</font>`,
      { amount: -299_00, payee: 'Example Tv', ending: '9876', date: '2026-12-20' },
    ],
    [
      'ICICI, a card that was paid off',
      `<td>Dear Customer,</td><td>Nov 30,2026</td><td>Greetings from ICICI Bank!</td><td>We have received payment of INR 2000.50 on your ICICI
       Bank Credit Card account 4000 XXXX XXXX 9876 on 30-Nov-2026.</td><td>Looking forward to more opportunities to be of service.</td>`,
      { amount: 2000_50, payee: 'Money received', ending: '9876', date: '2026-11-30' },
    ],
    [
      'Scapia Federal, card',
      `<title>Desktop (Light)</title><td>Your transaction was successful!</td><td>&#8202;</td><td>Your payment on 08-12-2026 at 09:10 AM
       using your Scapia Federal RuPay Credit Card ending in 4321 has been successfully processed.</td><tr><td>Amount</td><td>&#8202;</td>
       <td>₹75.00</td></tr><tr><td>Merchant</td><td>&#8202;</td><td>Corner Shop</td></tr><td>Not you? Head to Support or call 18001234.</td>`,
      { amount: -75_00, payee: 'Corner Shop', ending: '4321', date: '2026-12-08' },
    ],
    [
      'Scapia Federal, card with rewards',
      `<td>You’ve earned 12 rewards for your transaction on 06-12-2026 at 05:10 PM using your Scapia Federal RuPay Credit Card ending in
       4321.</td><tr><td>Amount</td><td>₹1,500.00</td></tr><tr><td>Merchant</td><td>Example Mart</td></tr>`,
      { amount: -1500_00, payee: 'Example Mart', ending: '4321', date: '2026-12-06' },
    ],
    [
      'HDFC, a mandate that was only set up',
      `<td>Your payment for Example is registered for E-mandate (Auto payment) using your HDFC Bank Credit Card ending 5678.<br>
       Current transaction amount: INR 999.00<br>Start date: 22/12/2026</td>`,
      null,
    ],
    // The card alert for the same payment comes seconds apart, so reading this one too would count it twice.
    [
      'ICICI, a second mail for a standing instruction',
      `<font>We have successfully processed your payment of INR 299.00 towards EXAMPLE TV, with Standing Instruction YCX000, on 20/12/2026,
       through your ICICI Bank Credit Card 9876.</font>`,
      null,
    ],
    [
      'ICICI, a payment to come',
      `<font>Your payment of INR 299.00 towards EXAMPLE TV through Standing Instruction YCX is due on 20/12/2026 and will be debited from
       your ICICI Bank Credit Card 9876.</font>`,
      null,
    ],
  ])('reads %s', (_, html, expected) => {
    expect(read({ html })).toEqual(expected);
  });

  it.each([
    ['OTP for your transaction', 'Use 123456 for Rs 500.00 at AMAZON on card XX5678'],
    ['Your statement is here', 'Rs 500.00 was debited from A/c XX1234'],
    ['Transaction declined', 'Rs 500.00 spent on card XX5678'],
    ['Alert', 'Rs 999.00 will be debited from A/c XX1234 on 01-01-27 for EXAMPLE TV'],
    ['Alert', 'You are eligible for a loan of Rs 5,00,000. Apply now!'],
    ['Welcome', 'Thank you for choosing us.'],
  ])('says nothing for: %s, %s', (subject, text) => {
    expect(read({ subject, text })).toBeNull();
  });

  it('is not slowed down by a mail that was made for it', () => {
    const start = performance.now();
    for (const evil of ['<style'.repeat(40_000), '<!--'.repeat(60_000), '<'.repeat(250_000), '&#'.repeat(100_000)]) {
      plainOf(evil);
      read({ html: evil });
      read({ text: evil });
    }
    expect(performance.now() - start).toBeLessThan(2000);
  });
});

describe('who sent a mail', () => {
  const sender = (from: string, checked?: string | null) => senderOf(mail({ from, checked }), BANK_DOMAINS);

  it('knows banks by their address', () => {
    expect(sender('HDFC <alerts@hdfcbank.bank.in>')).toEqual({ domain: 'hdfcbank.bank.in', isGenuine: true });
    expect(sender('alerts@mybank.in')).toBeNull();
    expect(sender('alerts@hdfcbank.net.evil.com')).toBeNull();
    expect(sender('"alerts@hdfcbank.net" <x@evil.com>')).toBeNull();
    expect(sender('a@evil.com, alerts@hdfcbank.net')).toBeNull();
  });

  it('reads the result as Google writes it', () => {
    const result = (dmarc: string) => `
       dkim=pass header.i=@hdfcbank.bank.in header.s=hb1 header.b=AbC1dEf2;
       spf=pass (google.com: domain of alerts@hdfcbank.bank.in designates 192.0.2.1 as permitted sender) smtp.mailfrom=alerts@hdfcbank.bank.in;
       dmarc=${dmarc} (p=REJECT sp=REJECT dis=NONE) header.from=hdfcbank.bank.in`;
    expect(sender('alerts <alerts@hdfcbank.bank.in>', result('pass'))).toMatchObject({ isGenuine: true });
    expect(sender('alerts <alerts@icici.bank.in>', result('pass'))).toMatchObject({ isGenuine: false });
  });

  it('believes only what Google checked', () => {
    const from = 'alerts@hdfcbank.net';
    expect(sender(from, null)).toMatchObject({ isGenuine: false });
    expect(sender(from, 'dkim=pass header.i=@evil.com; dmarc=fail header.from=hdfcbank.net')).toMatchObject({
      isGenuine: false,
    });
    expect(sender(from, 'spf=pass smtp.mailfrom=hdfcbank.net')).toMatchObject({ isGenuine: false });
    // Two results: the sender brought the second one along.
    const forged = mail({ from, checked: 'dmarc=fail header.from=hdfcbank.net' });
    forged.payload!.headers!.push({
      name: 'Authentication-Results',
      value: 'mx.google.com; dmarc=pass header.from=hdfcbank.net',
    });
    expect(senderOf(forged, BANK_DOMAINS)).toMatchObject({ isGenuine: false });
  });
});

const FUNDS = (lines: string[], closing: string) => [
  'Consolidated Account Statement',
  '01-Apr-2026 To 24-Dec-2026',
  'Example Mutual Fund',
  'Folio No: 10000001 / 23',
  'EX01-Example Flexi Cap Fund - Direct Plan - Growth (Advisor: DIRECT) - ISIN: INF000X01AA1 Registrar : CAMS',
  'Opening Unit Balance: 0.000',
  ...lines,
  `Closing Unit Balance: ${closing} NAV on 24-Dec-2026: INR 58.2500 Total Cost Value: 39,923.25 Market Value on 24-Dec-2026: INR 1.00`,
];
const APR = '05-Apr-2026 Purchase - Systematic Instalment (1/36) 14,999.25 299.985 50.0000 299.985';
const MAY = '05-May-2026 Purchase - Systematic Instalment (2/36) 14,999.25 291.248 51.5000 591.233';
const DEMAT = (day: string, units: string, value: string, more: string[] = []) => [
  `DEMAT CAS AS ON ${day}`,
  'DEMAT ACCOUNT 5678',
  `INE000X01AA1 DEMO BANK LIMITED 1.00 ${units} 100.00 ${value}`,
  'DEMOBANK.NSE',
  ...more,
];

describe('a connected mailbox', () => {
  let db: Database;
  let admin: Actor;
  beforeAll(async () => {
    ({ db } = await createDatabase());
    admin = await createAdmin(db);
  });

  /** A mailbox that answers like Google, as far as the app asks. */
  function mailbox() {
    const box = { mails: [] as Mail[], ended: false, down: false, revoked: [] as string[], searches: [] as string[] };
    const gmail: core.Gmail = {
      exchange: async (_, code) => ({ refreshToken: `lasting-${code}`, token: 'short' }),
      open: async () => {
        if (box.ended) throw new core.AccessEnded();
        if (box.down) throw new Error('no answer');
        return 'short';
      },
      addressOf: async () => 'me@example.test',
      list: async (_, search) => {
        box.searches.push(search);
        const since = Number(/after:(\d+)/.exec(search)![1]) * 1000;
        const isPdf = search.includes('filename:pdf');
        const found = box.mails.filter(item => {
          const hasPdf = item.payload!.parts!.some(part => part.filename);
          return hasPdf === isPdf && Number(item.internalDate) >= since;
        });
        return { ids: found.map(item => item.id).reverse() };
      },
      get: async (_, id) => box.mails.find(item => item.id === id)!,
      file: async (_, _mail, file) => Buffer.from(`pdf ${file}`),
      revoke: async token => void box.revoked.push(token),
    };
    return { box, gmail };
  }

  async function person(name: string) {
    const actor = await createMember(db, admin, name);
    const spaceId = await privateSpace(db, actor);
    const bank = await openAccount(db, actor, spaceId, 'Bank', 1_00_000_00);
    await messages.setEndings(db, actor, bank, ['1234']);
    const { box, gmail } = mailbox();
    const client = { clientId: 'x.apps.googleusercontent.com', clientSecret: 'very-secret-client' };
    const start = async () => new URL((await core.startGmail(db, cipher, actor, client)).url).searchParams;
    const finish = (state: string | null) =>
      core.finishGmail(db, cipher, gmail, actor, `${core.RETURN_ADDRESS}?state=${state}&code=abc`, NOW);
    const connect = async () => finish((await start()).get('state'));
    let minutes = 0;
    const sync = () => core.syncMine(db, cipher, gmail, actor, later((minutes += 15)));
    const receive = async (...mails: Mail[]) => {
      box.mails.push(...mails);
      await sync();
    };
    const list = async () => {
      const page = { page: 1, pageSize: 50, sort: 'date', direction: 'desc', type: 'all', search: '' } as const;
      return (await listTransactions(db, actor, { ...page, space: spaceId })).rows.filter(
        row => row.type !== 'opening'
      );
    };
    const waiting = () => messages.listWaiting(db, actor);
    const sms = async (text: string) => (await messages.receiveMessage(db, actor, text, NOW)).status;
    return { actor, spaceId, bank, box, gmail, start, finish, connect, sync, receive, list, waiting, sms };
  }
  const paid = (amount: string, reference: string, day = '28-12-26', to = 'swiggy@icici') =>
    `Rs.${amount} has been debited from account 1234 to VPA ${to} on ${day}. Your UPI transaction reference number is ${reference}.`;
  const REF = (last: number) => String(635200000000 + last);

  it('connects in two steps, and keeps every secret encrypted', async () => {
    const { actor, start, finish, box, gmail } = await person('asha');
    const query = await start();
    expect(query.get('scope')).toBe('https://www.googleapis.com/auth/gmail.readonly');
    expect(query.get('code_challenge_method')).toBe('S256');
    await expect(finish('another')).rejects.toThrow('earlier try');
    await expect(core.finishGmail(db, cipher, gmail, actor, 'nonsense')).rejects.toThrow('whole address');
    await finish(query.get('state'));
    expect(await core.getGmail(db, actor)).toMatchObject({ email: 'me@example.test', problem: null });
    const stored = JSON.stringify(await db.select().from(gmailConnection));
    expect(stored).not.toMatch(/very-secret|lasting-/);
    // The code works once.
    await expect(finish(query.get('state'))).rejects.toThrow('first step');
    await expect(start()).rejects.toThrow('connected already');

    const stranger = await person('stranger');
    expect(await core.getGmail(db, stranger.actor)).toBeNull();
    await expect(core.getGmail(db, { ...actor, via: 'ai' })).rejects.toThrow('AI');
    await core.removeGmail(db, cipher, gmail, actor);
    expect(box.revoked).toEqual(['lasting-abc']);
    expect(await core.getGmail(db, actor)).toBeNull();
  });

  it('adds payments once, however often it looks', async () => {
    const { connect, receive, sync, list, box, actor } = await person('bina');
    await connect();
    // From before: it is part of the balance already.
    box.mails.push(mail({ text: paid('5.00', REF(1)), at: new Date(NOW.getTime() - 60_000) }));
    await receive(mail({ text: paid('450.00', REF(2)) }));
    await sync();
    expect(await list()).toMatchObject([
      { description: 'Swiggy', amount: -450_00, addedBy: 'message', needsReview: true },
    ]);
    // The same payment in a second mail.
    await receive(mail({ text: `Payment alert. ${paid('450.00', REF(2))}` }));
    expect(await list()).toHaveLength(1);
    expect(await countReview(db, actor)).toBe(1);
    expect(box.searches.every(search => search.startsWith('from:('))).toBe(true);
    expect(JSON.stringify(await db.select().from(bankMessage))).not.toContain(REF(2));
  });

  it('knows a payment that a text message announced too, in either order', async () => {
    const { connect, receive, list, sms } = await person('chitra');
    await connect();
    const text = (amount: string, reference: string) =>
      `Rs.${amount} debited from A/c XX1234 on 28-12-26 to VPA swiggy@icici (UPI Ref No ${reference})`;
    expect(await sms(text('20.00', REF(11)))).toBe('added');
    await receive(mail({ text: paid('20.00', REF(11)) }));
    expect(await list()).toHaveLength(1);
    // Another tea of the same price has another number.
    await receive(mail({ text: paid('20.00', REF(12)) }));
    expect(await list()).toHaveLength(2);
    expect(await sms(text('20.00', REF(12)))).toBe('known');
    expect(await list()).toHaveLength(2);
    // Without a number, the day, amount and account decide.
    await receive(mail({ text: 'Rs.75.00 debited from A/c XX1234 on 28-12-26 at NAMMA METRO' }));
    expect(await sms('INR 75.00 spent from A/c XX1234 on 28-12-26 at NAMMA METRO')).toBe('known');
    expect(await list()).toHaveLength(3);
  });

  it('does not bring back what the person deleted', async () => {
    const { connect, receive, list, sms, actor } = await person('dev');
    await connect();
    await sms(`Rs.30.00 debited from A/c XX1234 on 28-12-26 to VPA tea@upi (UPI Ref No ${REF(21)})`);
    await setDeleted(db, actor, (await list())[0]!.id, true);
    await receive(mail({ text: paid('30.00', REF(21), '28-12-26', 'tea@upi') }));
    expect(await list()).toEqual([]);
  });

  it('knows a payment that was typed by hand', async () => {
    const { connect, receive, list, actor, bank } = await person('esha');
    await connect();
    const typed = { type: 'expense' as const, accountId: bank, amount: 99_00, category: 'Fun', date: '2026-12-27' };
    await addEntry(db, actor, { ...typed, description: 'Dinner' });
    await receive(mail({ text: paid('99.00', REF(31)) }));
    expect(await list()).toMatchObject([{ description: 'Dinner' }]);
  });

  it('holds a mail whose sender nobody can confirm, until a yes', async () => {
    const { connect, receive, list, waiting, actor, bank } = await person('farah');
    await connect();
    await receive(mail({ text: paid('450.00', REF(41)), checked: 'dmarc=fail header.from=hdfcbank.bank.in' }));
    expect(await list()).toEqual([]);
    const [held] = await waiting();
    expect(held).toMatchObject({ doubt: 'sender', accountId: bank, payee: 'Swiggy' });
    expect((await listNotifications(db, actor, { unreadOnly: true, page: 1, pageSize: 20 })).rows).toContainEqual(
      expect.objectContaining({ category: 'approvals', link: '/review' })
    );
    await messages.placeMessage(db, actor, held!.id, bank);
    expect(await list()).toHaveLength(1);
    expect(await waiting()).toEqual([]);
  });

  it('holds a second mail that looks like the first, and says no more about it when it is left out', async () => {
    const { connect, receive, list, waiting, actor } = await person('gita');
    await connect();
    const text = 'Rs.60.00 debited from A/c XX1234 on 28-12-26 at CORNER SHOP';
    await receive(mail({ text }), mail({ text: `Reminder of your payment. ${text}` }));
    expect(await list()).toHaveLength(1);
    const [held] = await waiting();
    expect(held).toMatchObject({ doubt: 'repeat' });
    await messages.ignoreMessage(db, actor, held!.id);
    expect(await list()).toHaveLength(1);
  });

  it('holds a payment that is far larger than usual, but not before it knows what is usual', async () => {
    const { connect, receive, list, waiting, actor, bank } = await person('hari');
    await connect();
    await receive(mail({ text: paid('40,000.00', REF(51)) }));
    expect(await list()).toHaveLength(1);
    await setDeleted(db, actor, (await list())[0]!.id, true);
    const typed = { type: 'expense' as const, accountId: bank, amount: 5000_00, category: 'Fun', date: '2026-12-10' };
    for (let i = 0; i < 10; i++) await addEntry(db, actor, { ...typed, description: `Day ${i}` });
    await receive(mail({ text: paid('16,000.00', REF(53)) }), mail({ text: paid('14,000.00', REF(52)) }));
    expect(await list()).toHaveLength(11);
    expect(await waiting()).toMatchObject([{ doubt: 'large', amount: -16_000_00 }]);
  });

  it('asks for an account it does not know, and holds what is odd also after that', async () => {
    const { connect, receive, list, waiting, actor, bank } = await person('indu');
    await connect();
    await messages.setEndings(db, actor, bank, []);
    const forged = { text: paid('20.00', REF(62)), checked: null };
    await receive(mail({ text: paid('10.00', REF(61)) }), mail(forged), mail({ text: paid('30.00', REF(63)) }));
    const all = await waiting();
    expect(all).toHaveLength(3);
    const plain = all.find(item => item.amount === -10_00)!;
    expect(await messages.placeMessage(db, actor, plain.id, bank)).toEqual({ count: 2 });
    expect(await list()).toHaveLength(2);
    expect(await waiting()).toMatchObject([{ doubt: 'sender', amount: -20_00 }]);
  });

  it('says once when Google ends the access, and tries again when it only did not answer', async () => {
    const { connect, sync, receive, box, gmail, actor, list, start } = await person('jaya');
    await connect();
    box.down = true;
    box.mails.push(mail({ text: paid('10.00', REF(71)) }));
    await expect(sync()).rejects.toThrow('cannot be reached');
    expect(await core.getGmail(db, actor)).toMatchObject({ problem: 'unreachable' });
    box.down = false;
    await receive();
    expect(await list()).toHaveLength(1);
    box.ended = true;
    await core.syncGmail(db, cipher, gmail, later(100));
    await core.syncGmail(db, cipher, gmail, later(200));
    expect(await core.getGmail(db, actor)).toMatchObject({ problem: 'ended' });
    const { rows } = await listNotifications(db, actor, { unreadOnly: true, page: 1, pageSize: 50 });
    expect(rows.filter(row => row.title.includes('connected again'))).toHaveLength(1);
    await expect(start()).resolves.toBeDefined();
  });

  it('goes on where it stopped when there is a lot of mail', async () => {
    const { connect, receive, sync, list } = await person('kiran');
    await connect();
    const minute = (i: number) => new Date(NOW.getTime() + 1000 * (i + 1));
    const many = Array.from({ length: 205 }, (_, i) => mail({ text: 'Thank you for choosing us.', at: minute(i) }));
    await receive(...many, mail({ text: paid('8.00', REF(81)), at: minute(300) }));
    expect(await list()).toEqual([]);
    await sync();
    expect(await list()).toMatchObject([{ amount: -8_00 }]);
  });

  describe('with investment statements', () => {
    const cas = (pdf: string, from = 'donotreply@camsonline.com', more: MailInput = {}) =>
      mail({ from, subject: 'Consolidated Account Statement - CAMS', text: 'Attached.', pdf, ...more });
    const holdings = async (actor: Actor) => (await getPortfolio(db, actor, 'all')).holdings;

    it('finds them, and passes on the file without keeping it', async () => {
      const { connect, receive, actor, gmail } = await person('meera');
      const stranger = await person('nina');
      await connect();
      await receive(
        cas('old'),
        cas('new', undefined, { at: later(6) }),
        cas('news', undefined, { subject: 'NFO open' })
      );
      const [found, ...others] = await core.listMailedStatements(db, actor);
      expect(others).toEqual([]);
      expect(found).toMatchObject({ sender: 'camsonline.com', status: 'found', doubts: [] });
      expect(await countReview(db, actor)).toBe(1);
      expect(String(await core.fetchStatement(db, cipher, gmail, actor, found!.id))).toBe('pdf new');
      await expect(core.fetchStatement(db, cipher, gmail, stranger.actor, found!.id)).rejects.toThrow('no longer');
      await expect(core.closeStatement(db, stranger.actor, found!.id, true)).rejects.toThrow('no longer');
      await core.closeStatement(db, actor, found!.id, true);
      expect(await core.listMailedStatements(db, actor)).toEqual([]);
    });

    it('says what is odd in one, and never imports by itself', async () => {
      const { connect, receive, actor, spaceId } = await person('omar');
      await connect();
      const next = async (rows: string[], more: MailInput = {}) => {
        await receive(cas(`file${++serial}`, undefined, { at: later(10 + serial), ...more }));
        const [found] = await core.listMailedStatements(db, actor);
        const result = await core.readStatement(db, actor, SECRET, found!.id, rows);
        if (result.status === 'held') await core.closeStatement(db, actor, found!.id, false);
        return result;
      };
      const accountId = await createAccount(db, actor, {
        ...{ spaceId, name: 'Funds', kind: 'investment', holder: null, openingBalance: 0, date: '2026-04-01' },
      } as const);
      const first = FUNDS([APR], '299.985');
      expect(await next(first)).toMatchObject({ status: 'held', doubts: ['account'] });
      await importCas(db, actor, SECRET, { accountId, rows: first, indexes: [0] });
      const second = FUNDS([APR, MAY], '591.233');
      expect(await next(second)).toEqual({ status: 'held', doubts: [], imports: [] });
      expect(await holdings(actor)).toMatchObject([{ units: 2_999_850 }]);
      await importCas(db, actor, SECRET, { accountId, rows: second, indexes: [0] });
      expect(await holdings(actor)).toMatchObject([{ units: 5_912_330 }]);
      // A line is missing, so the units do not add up.
      expect(await next(FUNDS([APR, MAY], '700.000'))).toMatchObject({ status: 'held', doubts: ['differs'] });
      const other = FUNDS([APR], '299.985').map(row => row.replace('INF000X01AA1', 'INF000X01AB9'));
      expect(await next(other)).toMatchObject({ status: 'held', doubts: ['new'] });
      expect(await next(first, { checked: null })).toMatchObject({ status: 'held', doubts: ['sender'] });
      expect(await holdings(actor)).toMatchObject([{ units: 5_912_330 }]);
    });

    it('does the same for a demat account', async () => {
      const { connect, receive, actor, spaceId } = await person('priya');
      await connect();
      const accountId = await createAccount(db, actor, {
        ...{ spaceId, name: 'Shares', kind: 'investment', holder: null, openingBalance: 0, date: '2026-04-01' },
      } as const);
      const next = async (rows: string[]) => {
        await receive(cas(`file${++serial}`, 'eCAS@cdslstatement.com', { at: later(10 + serial) }));
        const [found] = await core.listMailedStatements(db, actor);
        const result = await core.readStatement(db, actor, SECRET, found!.id, rows);
        if (result.status === 'held') await core.closeStatement(db, actor, found!.id, false);
        return result;
      };
      const october = DEMAT('31-Oct-2026', '50', '5,000.00');
      expect(await next(october)).toMatchObject({ status: 'held', doubts: ['account'] });
      await importDemat(db, actor, { accountId, rows: october, ending: '5678' });
      const november = DEMAT('30-Nov-2026', '60', '6,000.00');
      expect(await next(november)).toEqual({ status: 'held', doubts: [], imports: [] });
      expect(await holdings(actor)).toMatchObject([{ units: 500_000 }]);
      await importDemat(db, actor, { accountId, rows: november, ending: '5678' });
      const more = ['INE000X01AC7 TRIAL TECHNOLOGIES 10.00 3 1,000.00 3,000.00', 'TRIALTECH.NSE LIMITED'];
      expect(await next(DEMAT('15-Dec-2026', '60', '6,000.00', more))).toMatchObject({
        status: 'held',
        doubts: ['new'],
      });
      expect(await next(DEMAT('15-Dec-2026', '60', '6,000.00', more).toSpliced(2, 2))).toMatchObject({
        status: 'held',
        doubts: ['new', 'gone'],
      });
      expect(await holdings(actor)).toMatchObject([{ units: 600_000 }]);
    });
  });
});
