import { describe, expect, it } from 'vitest';
import { knownCategory, payeeKey, payeeOf } from '@/core/payee';
import { closingBalance, guessMapping, parseAmount, parseCsv, parseDate, readRows } from '@/core/statement';

/** Made-up statements in the layouts Indian banks commonly use. No real accounts or people. */
export const SPLIT_COLUMNS = `HDFC BANK Ltd.,,,,,,
Account Branch : TEST ROAD,,,,,,
"Statement of account, from 01/12/2026 to 31/12/2026",,,,,,

Date,Narration,Chq./Ref.No.,Value Dt,Withdrawal Amt.,Deposit Amt.,Closing Balance
01/12/26,SALARY DEC ACME PVT LTD,0000001,01/12/26,,"1,45,000.00","1,95,000.00"
02/12/26,UPI-ASHOK KUMAR-ashok@okaxis-UTIB0000001-633500000001-RENT,0000633500000001,02/12/26,"32,000.00",,"1,63,000.00"
03/12/26,UPI-SWIGGY-swiggy@axisbank-UTIB0000001-633600000002-PAYMENT,0000633600000002,03/12/26,450.50,,"1,62,549.50"
03/12/26,POS 4111XXXXXXXX1111 DMART BANGALORE,0000000003,03/12/26,"2,340.00",,"1,60,209.50"
********,,,,,,
Total,,,,"34,790.50","1,45,000.00",
`;
const SEMICOLON = `Txn Date;Value Date;Description;Ref No;Debit;Credit;Balance
5 Dec 2026;5 Dec 2026;TO TRANSFER-UPI/DR/633900000001/BESCOM/YESB/bescom@ybl/Bill--;;1840.00; ;8160.00
6 Dec 2026;6 Dec 2026;"BY TRANSFER; INTEREST PAID";; ;12.50;8172.50
`;
const MARKED =
  'S.No\tTransaction Date\tTransaction Remarks\tAmount (INR)\tDr / Cr\tBalance\n1\t13-12-2026\tUPI/BLINKIT/pay\t899.00\tDR\t5000\n2\t12-12-2026\tNEFT ACME\t100.00\tCR\t5899\n';
const CARD =
  'Date,Transaction Details,Amount(in Rs)\n20/12/2026,AMAZON PAY INDIA,"1,299.00"\n21/12/2026,PAYMENT RECEIVED,"5,000.00 Cr"\n';

const read = (text: string, isCard = false) => {
  const lines = parseCsv(text);
  const mapping = guessMapping(lines, isCard);
  return { mapping, ...readRows(lines, mapping) };
};

describe('statement layouts', () => {
  it('skips the address on top and the totals below', () => {
    const { rows, leftOut, mapping } = read(SPLIT_COLUMNS);
    expect(mapping).toMatchObject({
      headerLine: 4,
      date: 0,
      description: 1,
      moneyOut: 4,
      moneyIn: 5,
      balance: 6,
      dateOrder: 'dmy',
    });
    expect(rows.map(row => [row.line, row.date, row.amount])).toEqual([
      [6, '2026-12-01', 1_45_000_00],
      [7, '2026-12-02', -32_000_00],
      [8, '2026-12-03', -450_50],
      [9, '2026-12-03', -2_340_00],
    ]);
    expect(leftOut).toBe(2);
    expect(closingBalance(rows)).toEqual({ date: '2026-12-03', balance: 1_60_209_50 });
  });

  it('reads semicolons, month names and separators inside quotes', () => {
    const { rows } = read(SEMICOLON);
    expect(rows.map(row => [row.date, row.amount])).toEqual([
      ['2026-12-05', -1_840_00],
      ['2026-12-06', 12_50],
    ]);
    expect(rows[1]!.bankText).toBe('BY TRANSFER; INTEREST PAID');
  });

  it('reads one amount with a Dr or Cr column, newest first', () => {
    const { rows, mapping } = read(MARKED);
    expect(mapping).toMatchObject({ amount: 3, direction: 4, moneyOut: null });
    expect(rows.map(row => row.amount)).toEqual([-899_00, 100_00]);
    expect(closingBalance(rows)).toEqual({ date: '2026-12-13', balance: 5_000_00 });
  });

  it('knows that a card lists spending without a minus', () => {
    expect(read(CARD, true).rows.map(row => row.amount)).toEqual([-1_299_00, 5_000_00]);
    expect(
      read('Date,Details,Amount\n2026-12-20,Shop,-500\n2026-12-21,Refund,200\n', true).rows.map(row => row.amount)
    ).toEqual([-500_00, 200_00]);
  });

  it('explains files it cannot read', () => {
    expect(() => parseCsv('PK\x03\x04rest')).toThrow('Excel');
    expect(() => guessMapping(parseCsv('hello\nworld'), false)).toThrow('column names');
    expect(() => parseCsv('a,b\n'.repeat(20_001))).toThrow('more than');
  });
});

describe('dates and amounts', () => {
  it('reads real dates only', () => {
    expect(parseDate('31/12/2026', 'dmy')).toBe('2026-12-31');
    expect(parseDate('01-Feb-27 10:15 PM', 'dmy')).toBe('2027-02-01');
    expect(parseDate('2026-12-31T10:00', 'dmy')).toBe('2026-12-31');
    expect(parseDate('12/31/2026', 'mdy')).toBe('2026-12-31');
    for (const bad of ['31/02/2026', '12/31/2026', 'Total', '', '1/1/0001'])
      expect(parseDate(bad, 'dmy'), bad).toBeNull();
  });

  it('reads amounts exactly', () => {
    const paise = (text: string) => parseAmount(text)?.paise ?? null;
    expect(paise('1,23,456.78')).toBe(1_23_456_78);
    expect(paise('₹ 4.35')).toBe(4_35);
    expect(paise('(500.00)')).toBe(-500_00);
    expect(paise('500.00 Dr')).toBe(-500_00);
    expect(paise('Rs. 500 CR')).toBe(500_00);
    expect(paise('.5')).toBe(50);
    expect(paise('10.5000')).toBe(10_50);
    for (const bad of ['', '-', 'abc', '1.234', '1.2.3', '12-34']) expect(paise(bad), bad).toBeNull();
  });
});

describe('payees', () => {
  it('finds the name inside bank codes', () => {
    expect(payeeOf('UPI-SWIGGY-swiggy@axisbank-UTIB0000001-633600000002-PAYMENT')).toBe('Swiggy');
    expect(payeeOf('TO TRANSFER-UPI/DR/633900000001/BESCOM/YESB/bescom@ybl/Bill--')).toBe('Bescom');
    expect(payeeOf('POS 4111XXXXXXXX1111 DMART BANGALORE')).toContain('Dmart Bangalore');
    expect(payeeOf('633900000001')).toBe('633900000001');
    expect(payeeKey('SWIGGY LIMITED 4411')).toBe(payeeKey('Swiggy Limited'));
  });

  it('knows common shops, but never guesses', () => {
    expect(knownCategory('UPI-SWIGGY-x', false)).toBe('Eating out');
    expect(knownCategory('SALARY DEC', true)).toBe('Salary');
    expect(knownCategory('ASHOK KUMAR', false)).toBeNull();
  });
});
