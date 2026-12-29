import type { ScanPage } from '@richebutler/contract';
import { describe, expect, it } from 'vitest';
import scans from '@/lib/fixtures/scans.json';
import { textOf } from '@/lib/pdf-rows';
import { readScan } from '@/lib/read-scan';
import { linesOfScan } from '@/lib/scan-lines';

// What text recognition really gave for made-up statements, photographed at an angle, in uneven light and a bit blurred.
const { photoOfNewestFirst, photoOfCard, photoOfDrCr } = scans as unknown as Record<string, ScanPage>;

const TODAY = '2026-12-29';

describe('statements in a photo', () => {
  it('follows tilted lines, and checks the rows against the balance', () => {
    const { table, doubts } = readScan([photoOfNewestFirst!], false, TODAY);
    expect(table.map(row => [row[0], ...row.slice(2)])).toEqual([
      ['Date', 'Withdrawal', 'Deposit', 'Balance'],
      ['2026-04-05', '700.00', '', '1300.00'],
      ['2026-04-05', '', '500.00', '2000.00'],
      ['2026-04-04', '500.00', '', '1500.00'],
    ]);
    expect(doubts).toEqual([]);
  });

  it('understands Dr and Cr, and a card with what came back', () => {
    expect(
      readScan([photoOfDrCr!], false, TODAY)
        .table.slice(1)
        .map(row => row.slice(2))
    ).toEqual([
      ['100.00', '', '-400.00'],
      ['', '1000.00', '600.00'],
    ]);
    expect(
      readScan([photoOfCard!], true, TODAY)
        .table.slice(1)
        .map(row => row.slice(2))
    ).toEqual([
      ['300.00', ''],
      ['', '80.00'],
    ]);
  });

  const page = (...words: [x: number, y: number, text: string][]): ScanPage => ({
    width: 595,
    height: 800,
    words: words.map(([x, y, text]) => {
      const right = x + text.length * 5;
      return {
        text,
        score: 1,
        box: [
          [x, y],
          [right, y],
          [right, y + 10],
          [x, y + 10],
        ],
      };
    }),
  });

  it('repairs commas and lines that were misread, and leaves other text alone', () => {
    const lines = linesOfScan([
      page([0, 10, '03/04/2026112:33'], [0, 30, '88.816.07'], [0, 50, '07.11.2026'], [0, 70, '12.34.567.89']),
    ]);
    expect(lines.map(textOf)).toEqual(['03/04/2026 12:33', '88,816.07', '07.11.2026', '12,34,567.89']);
  });

  it('keeps several pages in order, and says when there is nothing to read', () => {
    const lines = linesOfScan([page([0, 700, 'first']), page([0, 10, 'second'])]);
    expect(lines.map(line => [line.page, textOf(line)])).toEqual([
      [1, 'first'],
      [2, 'second'],
    ]);
    expect(() => readScan([page()], false, TODAY)).toThrow('No text was found');
    expect(() => readScan([page([0, 10, 'Hello there'])], false, TODAY)).toThrow('No list of transactions');
  });
});
