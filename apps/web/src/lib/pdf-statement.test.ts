import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { describe, expect, it } from 'vitest';
import { linesOf } from '@/lib/pdf-rows';
import { readStatement } from '@/lib/pdf-statement';
import * as sample from '@/lib/sample-statements';

async function read(lines: Parameters<typeof sample.drawPdf>[0], isCard = false) {
  const pdf = await getDocument({ data: await sample.drawPdf(lines), verbosity: 0 }).promise;
  const { table, doubts } = readStatement(await linesOf(pdf), isCard);
  return { header: table[0], rows: table.slice(1), doubts };
}

describe('statements in a PDF', () => {
  it('reads two columns, long descriptions and several pages', async () => {
    const { header, rows, doubts } = await read(sample.TWO_COLUMNS);
    expect(header).toEqual(['Date', 'Narration', 'Withdrawal', 'Deposit', 'Balance']);
    expect(rows).toEqual([
      [
        '2026-04-01',
        'UPI-KUMAR STORES-KUMAR@OKAXIS- 0000609100001 HDFC0000001-609100001-VEGETABLES',
        '450.50',
        '',
        '9549.50',
      ],
      ['2026-04-02', 'NEFT CR-ACME TOOLS LTD-SALARY N0920001', '', '50000.00', '59549.50'],
      ['2026-04-03', 'POS 416021XXXXXX1234 FOREX 12.50 USD 0000000000 EXAMPLE SHOP', '1050.00', '', '58499.50'],
      ['2026-04-30', 'INTEREST PAID TILL 30-APR-2026', '', '120.00', '58619.50'],
    ]);
    expect(doubts).toEqual([]);
  });

  it('follows a balance below zero, and keeps a value date in the description', async () => {
    const { rows, doubts } = await read(sample.OVERDRAWN);
    expect(rows).toEqual([
      ['2026-04-02', 'ACH D- EXAMPLE CLEARING CORP-0001 Value Dt 02/04/2026', '5000.00', '', '-4000.00'],
      ['2026-04-02', 'ACH D- EXAMPLE CLEARING CORP-0001 Value Dt 02/04/2026 Ref 0002', '', '5000.00', '1000.00'],
      ['2026-04-05', 'NEFT CR-EXAMPLE LTD Value Dt 05/04/2026 Ref 0003', '', '250.00', '1250.00'],
    ]);
    expect(doubts).toEqual([]);
  });

  it('leaves points after the amount out, and a dot before the time', async () => {
    expect((await read(sample.CARD_POINTS, true)).rows).toEqual([
      ['2026-04-03', 'CORNER SHOP', '1200.00', ''],
      ['2026-04-04', 'Bill payment Payment', '', '80.00'],
    ]);
  });

  it('reads a transaction that shares its line with a panel beside the list', async () => {
    const { rows } = await read(sample.CARD_PANEL, true);
    expect(rows.map(([date, , out, back]) => [date, out, back])).toEqual([
      ['2026-04-05', '111.00', ''],
      ['2026-04-09', '', '2222.22'],
      ['2026-04-08', '333.00', ''],
    ]);
  });

  it('puts dates back together that a narrow column broke', async () => {
    const { rows, doubts } = await read(sample.BROKEN_DATES);
    expect(rows).toEqual([
      [
        '2026-04-01',
        'TO TRANSFER-UPI/DR/609200001/ TRANSFER TO RAVI KUMAR/SBIN/ravi@ybl 4897',
        '200.00',
        '',
        '4800.00',
      ],
      ['2026-04-05', 'BY TRANSFER-NEFT*EXAMPLE LTD', '', '1000.00', '5800.00'],
    ]);
    expect(doubts).toEqual([]);
  });

  it('follows the balance backwards when the newest comes first', async () => {
    const { rows, doubts } = await read(sample.NEWEST_FIRST);
    expect(rows).toEqual([
      ['2026-04-05', 'BIL/ONL/ELECTRICITY', '700.00', '', '1300.00'],
      ['2026-04-05', 'UPI/ASHA/LUNCH', '', '500.00', '2000.00'],
      ['2026-04-04', 'ATM CASH', '500.00', '', '1500.00'],
    ]);
    expect(doubts).toEqual([]);
  });

  it('understands Dr and Cr, also for an overdrawn account', async () => {
    const { rows, doubts } = await read(sample.MARKED);
    expect(rows).toEqual([
      ['2026-04-01', 'UPI/MILK', '100.00', '', '-400.00'],
      ['2026-04-02', 'CASH DEPOSIT', '', '1000.00', '600.00'],
    ]);
    expect(doubts).toEqual([]);
  });

  it('reads cards, and leaves out the box with the due date', async () => {
    expect(await read(sample.CARD, true)).toEqual({
      header: ['Date', 'Narration', 'Withdrawal', 'Deposit'],
      rows: [
        ['2026-04-03', 'SWIGGY BANGALORE', '450.00', ''],
        ['2026-04-09', 'EXAMPLE.COM SEATTLE USD', '2200.00', ''],
        ['2026-04-15', 'PAYMENT RECEIVED', '', '5000.00'],
      ],
      doubts: [],
    });
    expect((await read(sample.CARD_PLUS, true)).rows).toEqual([
      ['2026-04-03', 'METRO CARD', '300.00', ''],
      ['2026-04-04', 'REFUND SHOP', '', '80.00'],
    ]);
  });

  it('reads deposits before withdrawals, and leaves the sums at the end out', async () => {
    const { rows, doubts } = await read(sample.DEPOSITS_FIRST);
    expect(rows).toEqual([
      ['2026-04-02', 'UPI/609200001/Payment/ravi@ybl/ Example Bank/EXB000', '200.00', '', '9800.00'],
      ['2026-04-03', 'NEFT-ACME TOOLS', '', '5000.00', '14800.00'],
    ]);
    expect(doubts).toEqual([]);
  });

  it('says on which day the balance does not fit', async () => {
    const missing = sample.TWO_COLUMNS.filter(line => !(Array.isArray(line) && line[0]![1] === '02/04/26'));
    expect((await read(missing)).doubts).toEqual(['2026-04-03']);
  });

  it('refuses a scan and a file without transactions', async () => {
    await expect(read([null])).rejects.toThrow('scan');
    await expect(read([[[30, 'Dear customer, thank you.']]])).rejects.toThrow('No transactions');
  });
});
