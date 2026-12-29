import type { ScanPage } from '@richebutler/contract';
import { describe, expect, it } from 'vitest';
import scans from '@/lib/fixtures/scans.json';
import type { PdfLine } from '@/lib/pdf-rows';
import { IsReceipt, readScan } from '@/lib/read-scan';
import { readReceipt } from '@/lib/receipt';
import { linesOfScan } from '@/lib/scan-lines';

const { photoOfMart, photoOfClinic, photoOfFuel } = scans as unknown as Record<string, ScanPage>;
const TODAY = '2026-12-29';
const linesFrom = (...texts: string[]): PdfLine[] =>
  texts.map((text, index) => ({
    page: 1,
    y: 800 - index * 12,
    pieces: [{ x: 0, y: 800 - index * 12, width: text.length * 5, text }],
  }));

describe('receipts', () => {
  it('reads real recognition results of tilted photos', () => {
    const read = (page: ScanPage) => readReceipt(linesOfScan([page]), TODAY);
    // The total before the discount and what was saved stand there too.
    expect(read(photoOfMart!)).toEqual({ amount: '800.00', date: '2026-11-21', shop: 'Sample Supermart' });
    expect(read(photoOfClinic!)).toEqual({ amount: '2500.00', date: '2026-11-06', shop: 'Example Dental Clinic' });
    expect(read(photoOfFuel!)).toEqual({ amount: '2000.00', date: '2026-11-09', shop: 'Example Fuels' });
  });

  it('takes what was paid, not cash given, change, tax or counts', () => {
    const amount = (...texts: string[]) => readReceipt(linesFrom('SHOP', ...texts), TODAY)?.amount;
    expect(amount('Sub Total 320.00', 'GST 16.00', 'Total 336.00', 'Cash 500.00', 'Change 164.00')).toBe('336.00');
    expect(amount('Total 100.00', 'Total Items 12', 'Net Payable 90.00')).toBe('90.00');
    expect(amount('GRAND TOTAL', 'Rs 1,25,000.50')).toBe('125000.50');
    expect(amount('Total Rs.450/-')).toBe('450.00');
    expect(amount('Hello', 'no sum here 42')).toBeUndefined();
  });

  it('finds the day in many forms, also when words stick to it', () => {
    const date = (text: string) => readReceipt(linesFrom('SHOP', text, 'Total 10.00'), TODAY)?.date;
    for (const text of [
      'Date:14-12-26Time:18:22',
      'Dt.14/12/2026',
      '14.12.2026 21:47',
      '14 Dec 2026, 9:15 pm',
      '14DEC2026',
      '14-Dec-26',
      '14th December 2026',
      'Dec 14, 2026',
      '2026-12-14 10:00',
    ]) {
      expect([text, date(text)]).toEqual([text, '2026-12-14']);
    }
    expect(date('Bill 14-12-26-7781')).toBeNull();
    expect(date('Tomorrow 14/12/2027')).toBeNull();
  });

  it('leaves out what it is not sure about', () => {
    expect(
      readReceipt(linesFrom('GSTIN 29AAAAA0000A1Z5', 'Exp 01/01/2025', 'Total 10.00', 'Valid till 05/05/2027'), TODAY)
    ).toEqual({
      amount: '10.00',
      date: null,
      shop: null,
    });
  });

  it('is noticed when it is opened as a statement', () => {
    try {
      readScan([photoOfMart!], false, TODAY);
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(IsReceipt);
      expect((error as IsReceipt).receipt.amount).toBe('800.00');
    }
  });
});
