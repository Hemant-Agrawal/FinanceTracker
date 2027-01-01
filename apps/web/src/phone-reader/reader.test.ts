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

  it('tells apart what the app has to', async () => {
    const weekly = await tasks.recognise(new File(['x'], 'WFL_1.pdf'), { passwords: [''], accounts });
    expect(weekly.kind).toBe('upstoxFunds');
    const empty = { width: 1, height: 1, words: [] };
    const failed = await tasks.scan(none, { pages: [empty], isCard: false, today: '2026-12-31' }).catch(problemOf);
    expect(failed).toMatchObject({ kind: 'other', message: expect.stringContaining('No text was found') });
  });
});
