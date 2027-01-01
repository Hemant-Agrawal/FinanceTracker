// @vitest-environment node
import 'pdfjs-dist/legacy/build/pdf.worker.mjs';
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import type { Account } from '@richebutler/contract';
import { drawPdf, TWO_COLUMNS } from '@/lib/sample-statements';
import { problemOf, tasks } from '@/phone-reader/tasks';
import { READER_FILES, scriptOf } from '../../dev/phone-reader';

const accounts = [
  { id: 'a1', name: 'Example Savings', kind: 'bank', endings: ['1234'] },
  { id: 'a2', name: 'Another', kind: 'bank', endings: [] as string[] },
] as Account[];
const none = new File([], '');

describe('what the mobile app reads files with', () => {
  it('is up to date. If not, run: npm run reader -w @richebutler/web', async () => {
    for (const entry of ['main', 'pdf'] as const) {
      expect((await readFile(READER_FILES[entry], 'utf8')) === (await scriptOf(entry)), entry).toBe(true);
    }
  }, 60_000);

  it('finds the account of a protected PDF with the password that fits, and reads its rows', async () => {
    const pdf = new File([(await drawPdf(TWO_COLUMNS, 'made up')) as BlobPart], 'April.pdf');
    const refused = await tasks.recognise(pdf, { passwords: [''], accounts }).catch(problemOf);
    expect(refused).toMatchObject({ kind: 'password', message: 'This file needs its password.' });
    const found = await tasks.recognise(pdf, { passwords: ['wrong', 'made up'], accounts });
    expect(found).toMatchObject({ kind: 'money', accountId: 'a1', password: 'made up' });
    const { text, doubts } = await tasks.open(pdf, { password: 'made up', isCard: false });
    expect(text.split('\n')[1]).toMatch(/^2026-04-01,UPI-KUMAR STORES/);
    expect(doubts).toEqual([]);
    // What would go to AI, with long numbers hidden.
    const { text: sent, pictures } = await tasks.content(pdf, { password: 'made up', asPictures: false });
    expect(sent).toContain('XXXX1234');
    expect(pictures).toEqual([]);
  });

  it('leaves what is personal out of a CAS, and reads passbooks and trades', async () => {
    const drawn = async (rows: string[]) =>
      new File([(await drawPdf(rows.map(row => [[30, row]]))) as BlobPart], 'a.pdf');
    const demat = await drawn([
      'NSDL Consolidated Account Statement as on 30-Nov-2026',
      'MR TEST PERSON PAN AAAPA0000A',
      'DP ID IN300000 Client ID 10005678',
      'INE000X01AA1 DEMO BANK LIMITED 1.00 10 410.50 4,105.00',
    ]);
    const found = await tasks.recognise(demat, { passwords: [''], accounts });
    expect(found.kind).toBe('demat');
    expect(await tasks.holdings(demat, { password: '', kind: 'demat' })).toEqual([
      'DEMAT CAS AS ON 30-Nov-2026',
      'DEMAT ACCOUNT 5678',
      expect.stringContaining('DEMO BANK LIMITED'),
    ]);
    const pension = await drawn([
      'National Pension System. Holdings as on March 31, 2026',
      '5,12,345.67 60 4,20,000.00 10,000.00 1,02,345.67 0.00',
    ]);
    expect((await tasks.recognise(pension, { passwords: [''], accounts })).kind).toBe('nps');
    const value = { day: '2026-03-31', value: 5_12_345_67, invested: 4_10_000_00 };
    expect(await tasks.passbook(pension, { password: '', kind: 'nps' })).toEqual(value);
    expect(await tasks.trades(new File(['Symbol,Quantity\nTCS,2\n'], 'trades.csv'))).toContain('TCS,2');
    const none = await tasks
      .holdings(new File([(await drawPdf([])) as BlobPart], 'b.pdf'), { password: '', kind: 'cas' })
      .catch(problemOf);
    expect(none).toMatchObject({ kind: 'other' });
  });

  it('tells apart what the app has to', async () => {
    const weekly = await tasks.recognise(new File(['x'], 'WFL_1.pdf'), { passwords: [''], accounts });
    expect(weekly.kind).toBe('upstoxFunds');
    const empty = { width: 1, height: 1, words: [] };
    const failed = await tasks.scan(none, { pages: [empty], isCard: false, today: '2026-12-31' }).catch(problemOf);
    expect(failed).toMatchObject({ kind: 'other', message: expect.stringContaining('No text was found') });
  });
});
