import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { expect, it } from 'vitest';
import { dematRows, isDemat } from '@/lib/demat-rows';
import { rowsOf } from '@/lib/pdf-rows';
import { drawSampleCas } from '@/lib/sample-cas';
import { DEMAT_CAS, drawPdf } from '@/lib/sample-statements';

const open = async (data: Uint8Array) => rowsOf(await getDocument({ data, verbosity: 0 }).promise);

it('keeps only the day, account endings and lines about securities', async () => {
  const rows = await open(await drawPdf(DEMAT_CAS));
  expect(isDemat(rows)).toBe(true);
  expect(isDemat(await open(await drawSampleCas()))).toBe(false);
  const kept = dematRows(rows);
  expect(kept.slice(0, 4)).toEqual([
    'DEMAT CAS AS ON 30-Nov-2026',
    'DEMAT ACCOUNT 5678',
    'INE000X01AA1 DEMO BANK LIMITED 1.00 50 410.50 20,525.00',
    'DEMOBANK.NSE',
  ]);
  expect(kept).toContain('DEMAT ACCOUNT 4321');
  expect(kept.join('\n')).not.toMatch(/AAAPA0000A|PERSON|NOMINEE|STREET|1000567|12000000/);
});

it('never lends the shares of one account to another, however the account is written', () => {
  const kept = dematRows([
    'Statement for the period from 01-11-2026 to 30-11-2026',
    'DP Name : EXAMPLE BROKER BO ID : 1200000000004321',
    'DP Name : SAMPLE BROKER BO ID : BO ID: BO ஐடி : 1200000000008765',
    'DP Name : OTHER BROKER BO ID : IN30000010005678',
    'DP Name : LAST BROKER DPID : IN30000010001111',
    'DP ID: IN300000 Client ID: 10002222',
  ]);
  expect(kept.slice(1)).toEqual(['4321', '8765', '5678', '1111', '2222'].map(end => `DEMAT ACCOUNT ${end}`));
});
