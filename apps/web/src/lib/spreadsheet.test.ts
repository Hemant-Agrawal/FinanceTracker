import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { readSpreadsheet, toCsv } from '@/lib/spreadsheet';

const open = async (name: string) =>
  readSpreadsheet(new Uint8Array(await readFile(new URL(`./fixtures/${name}`, import.meta.url))), () => '');
const page = (text: string) => readSpreadsheet(new TextEncoder().encode(text), () => text);

describe('spreadsheets', () => {
  // Made up, and written by other programs than ours.
  it.each(['statement.xlsx', 'statement.xls'])('reads texts, days and numbers from %s', async name => {
    const table = (await open(name))!.map(row => row.map(cell => cell.trim()));
    const header = table.findIndex(row => row[0] === 'Date');
    expect(table[header]).toEqual([
      'Date',
      'Narration',
      'Chq./Ref.No.',
      'Withdrawal Amt.',
      'Deposit Amt.',
      'Closing Balance',
    ]);
    const rows = table.slice(header + 1);
    expect(rows).toHaveLength(4);
    expect(rows[0]).toEqual(['2026-04-01', 'UPI-KUMAR STORES & SONS-kumar@okaxis', '0000101', '450.5', '', '99549.5']);
    expect(rows[1]!.slice(0, 5)).toEqual(['2026-04-02', 'NEFT CR-ACME TOOLS LTD-SALARY ₹', '0000102', '', '50000']);
    expect(rows[2]![1]).toBe('ATM WDL, "MG ROAD"');
    expect(rows[3]![4]).toBe('0.3');
    expect(toCsv([rows[2]!])).toBe('2026-04-03,"ATM WDL, ""MG ROAD""",0000103,2000,,147549.5');
  });

  it('reads a web page that calls itself an Excel file', async () => {
    const html = `<html><style>td{a:b}</style><table><tr><th>Date</th><th>Details</th><th>Amount</th></tr>
      <tr><td>01/04/2026</td><td>Tea &amp; <b>snacks</b><br>MG Road</td><td> 45.00 </td></tr><tr><td>02/04/2026<td>Bus<td>10.00</table>`;
    expect(await page(html)).toEqual([
      ['Date', 'Details', 'Amount'],
      ['01/04/2026', 'Tea & snacks MG Road', '45.00'],
      ['02/04/2026', 'Bus', '10.00'],
    ]);
  });

  it('leaves plain text alone, and says when a file is broken', async () => {
    expect(await page('Date,Details,Amount\n01/04/2026,Tea,45')).toBeNull();
    await expect(readSpreadsheet(new Uint8Array([0x50, 0x4b, 3, 4, 1, 2]), () => '')).rejects.toThrow('save it as CSV');
    const noBook = new Uint8Array(2048);
    noBook.set([0xd0, 0xcf, 0x11, 0xe0]);
    await expect(readSpreadsheet(noBook, () => '')).rejects.toThrow('save it as CSV');
  });
});
