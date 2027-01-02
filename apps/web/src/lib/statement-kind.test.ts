import type { Account } from '@richebutler/contract';
import { describe, expect, it } from 'vitest';
import { linesOf, textOf } from '@/lib/pdf-rows';
import { DEMAT_CAS, drawPdf } from '@/lib/sample-statements';
import { accountFor, nameFor, passwordLabel, recognise } from '@/lib/statement-kind';

// All names, numbers and amounts are made up.

const HDFC_ACCOUNT = [
  'HDFC BANK',
  'Statement of account',
  'Savings Account No : 50100000004321 Branch: PUNE',
  'RTGS/NEFT IFSC: HDFC0009999',
  'Txn Date Narration Withdrawals Deposits Closing Balance',
  '01/12/2026 UPI-ICICI BANK CREDIT CARD-XXXX XXXX 9999 500.00 12,500.00',
  '02/12/2026 NEFT SBIN0001111 SALARY 50,000.00 62,500.00',
];
const HDFC_CARD = [
  'HDFC Bank Credit Card Statement',
  'Credit Card No. 4000 12XX XXXX 7788',
  'Total Amount Due Minimum Amount Due Payment Due Date',
  'Domestic Transactions',
  'DATE & TIME TRANSACTION DESCRIPTION AMOUNT PI',
  '03/12/2026 | 10:15 AXIS CAFE PUNE 450.00',
];
const ICICI_CARD = [
  'ICICI Bank',
  'CREDIT CARD STATEMENT',
  'Payment due date Total Amount due',
  'Date SerNo. Transaction Details Reward Points Intl.# amount Amount (in`)',
  '4000XXXXXXXX1122',
  '05/12/2026 1234567 HDFC ERGO MUMBAI 4 899.00',
];

const account = (id: string, kind: Account['kind'], name: string, endings: string[] = []) =>
  ({ id, kind, name, endings }) as unknown as Account;

describe('recognise', () => {
  it('knows the bank, the kind and the last digits, not those of other people in the list', () => {
    expect(recognise(HDFC_ACCOUNT, 'a.pdf')).toEqual({ kind: 'money', isCard: false, bank: 'HDFC', endings: ['4321'] });
    expect(recognise(HDFC_CARD, 'a.pdf')).toEqual({ kind: 'money', isCard: true, bank: 'HDFC', endings: ['7788'] });
    expect(recognise(ICICI_CARD, 'a.pdf')).toEqual({ kind: 'money', isCard: true, bank: 'ICICI', endings: ['1122'] });
  });

  it('knows statements of investments', async () => {
    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const demat = (await linesOf(await getDocument({ data: await drawPdf(DEMAT_CAS) }).promise)).map(textOf);
    expect(recognise(demat, 'x.pdf').kind).toBe('demat');
    const cas = [
      'Consolidated Account Statement',
      '01-Apr-2026 To 31-Dec-2026',
      'Folio No: 111 / 0',
      'Opening Unit Balance: 0.000',
    ];
    expect(recognise(cas, 'x.pdf').kind).toBe('cas');
    expect(recognise(['EPFO', 'Member Passbook', 'OB Int. Updated upto 31/03/2026 1,000 900 200'], 'x.pdf').kind).toBe(
      'epf'
    );
    expect(recognise(['NATIONAL PENSION SYSTEM', 'PRAN 110000000000', 'Tier I'], 'x.pdf').kind).toBe('nps');
  });

  it('is not misled by the payments of a bank account', () => {
    const rows = [...HDFC_ACCOUNT, '03/12/2026 NPS TRUST PRAN 1100 NATIONAL PENSION SYSTEM 5,000.00 57,500.00'];
    expect(recognise(rows, 'a.pdf').kind).toBe('money');
  });

  it('tells the files of Upstox that cannot be read by their names', () => {
    expect(recognise([], 'WFL_20261201.pdf').kind).toBe('upstoxFunds');
    expect(recognise([], 'MonthlyBo_1.pdf').kind).toBe('upstoxDemat');
  });

  it('admits that it does not know', () => {
    expect(recognise(['Date,Text,Amount', '01/12/2026,Tea,10.00'], 'a.csv')).toEqual({
      kind: 'money',
      isCard: null,
      bank: null,
      endings: [],
    });
  });
});

describe('accountFor', () => {
  const [bank, card, other, icici] = [
    account('bank', 'bank', 'HDFC salary'),
    account('card', 'card', 'HDFC Regalia'),
    account('card2', 'card', 'HDFC Millennia', ['7788']),
    account('icici', 'card', 'ICICI Amazon'),
  ];
  it('finds it by the bank and kind, and by the last digits before those', () => {
    expect(accountFor(recognise(HDFC_ACCOUNT, ''), [bank, card, other, icici])?.id).toBe('bank');
    expect(accountFor(recognise(HDFC_CARD, ''), [bank, card, other, icici])?.id).toBe('card2');
    expect(accountFor(recognise(ICICI_CARD, ''), [bank, card, other, icici])?.id).toBe('icici');
  });

  it('does not guess between two, or for a card with other digits', () => {
    expect(accountFor(recognise(HDFC_CARD, ''), [card, account('c', 'card', 'HDFC Swiggy')])).toBeNull();
    expect(accountFor(recognise(HDFC_CARD, ''), [account('c', 'card', 'HDFC', ['1111']), bank])).toBeNull();
    expect(accountFor(recognise(['Date,Text,Amount'], ''), [bank, card])).toBeNull();
  });

  it('asks when the only account is of another bank or kind', () => {
    expect(accountFor(recognise(ICICI_CARD, ''), [card])).toBeNull();
    expect(accountFor(recognise(['Total Amount Due'], ''), [bank])).toBeNull();
    expect(accountFor(recognise(['Date,Text,Amount'], ''), [bank])?.id).toBe('bank');
  });
});

describe('nameFor', () => {
  it('names a new account so that the next file finds it', () => {
    const name = nameFor(recognise(HDFC_CARD, ''));
    expect(name).toBe('HDFC card 7788');
    expect(accountFor(recognise(HDFC_CARD, ''), [account('new', 'card', name), account('x', 'bank', 'SBI')])?.id).toBe(
      'new'
    );
    expect(nameFor(recognise(['Date,Text,Amount'], 'mine.csv'))).toBe('');
  });
});

describe('passwordLabel', () => {
  it('says what the password opens', () => {
    expect(passwordLabel(recognise(HDFC_CARD, ''), 'a.pdf')).toBe('HDFC card 7788');
    expect(passwordLabel(recognise(['NATIONAL PENSION SYSTEM'], ''), 'a.pdf')).toBe('NPS');
    expect(passwordLabel(recognise([], ''), 'mine.pdf')).toBe('mine.pdf');
  });
});
