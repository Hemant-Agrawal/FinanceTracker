import type { ReadRow } from '@richebutler/contract';
import { describe, expect, it } from 'vitest';
import { hidePersonal, laidOut, partsOf, tableOf } from '@/lib/ai-text';

describe('text for an AI model', () => {
  it('hides what identifies a person, and keeps dates and amounts', () => {
    expect(hidePersonal('PAN AAAPA0000A, a.b@example.test, +91 98765 43210, A/c 000123456789')).toBe(
      'PAN XXXXXXXXXX, XXXX, XXXXXXXXXX, A/c XXXX6789'
    );
    expect(hidePersonal('Card 4111 1111 1111 1111')).toBe('Card XXXX XXXX XXXX 1111');
    const line = '05/11/2026 UPI/tea@okaxis/412345678901 1,23,45,678.00 123456789.50 20261105';
    expect(hidePersonal(line)).toBe('05/11/2026 UPI/tea@okaxis/XXXX8901 1,23,45,678.00 123456789.50 20261105');
  });

  it('keeps columns apart', () => {
    const piece = (x: number, text: string) => ({ x, y: 1, width: text.length * 5, text });
    const text = laidOut([
      { page: 1, y: 1, pieces: [piece(0, 'Date'), piece(100, 'Debit'), piece(200, 'Credit')] },
      { page: 1, y: 0, pieces: [piece(0, '05/11/2026'), piece(200, '40.00')] },
    ]);
    const [header, row] = text.split('\n');
    expect(row!.indexOf('40.00')).toBe(header!.indexOf('Credit'));
    const sentence = [piece(0, 'Paid'), piece(23, 'to'), piece(36, 'Example')];
    expect(laidOut([{ page: 1, y: 0, pieces: sentence }])).toBe('Paid to Example');
  });

  it('splits long texts without losing a line, and repeats the column names', () => {
    const lines = [
      'Bank of Examples',
      'Date  Narration  Debit  Balance',
      ...Array.from({ length: 150 }, (_, i) => `row ${i}`),
    ];
    const parts = partsOf(lines.join('\n'));
    expect(parts).toHaveLength(3);
    expect(parts[1]!.split('\n')[0]).toBe(lines[1]);
    const again = parts.flatMap((part, index) => part.split('\n').slice(index === 0 ? 0 : 1));
    expect(again).toEqual(lines);
    expect(partsOf('  \n')).toEqual([]);
  });

  it('makes the table an import expects', () => {
    const row: ReadRow = {
      date: '2026-11-05',
      description: 'Tea, stall',
      direction: 'out',
      amount: '40.00',
      balance: '960.00',
    };
    expect(tableOf([row])).toBe('Date,Narration,Withdrawal,Deposit,Balance\n2026-11-05,"Tea, stall",40.00,,960.00');
    expect(tableOf([row, { ...row, direction: 'in', balance: null }])).toBe(
      'Date,Narration,Withdrawal,Deposit\n2026-11-05,"Tea, stall",40.00,\n2026-11-05,"Tea, stall",,40.00'
    );
  });
});
