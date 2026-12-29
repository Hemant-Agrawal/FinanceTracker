import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { expect, it } from 'vitest';
import { rowsOf, withoutPersonalDetails } from '@/lib/pdf-rows';
import { drawSampleCas } from '@/lib/sample-cas';

it('reads the lines of a protected statement, in reading order', async () => {
  const data = await drawSampleCas('AAAPA0000A');
  await expect(getDocument({ data: data.slice(), verbosity: 0 }).promise).rejects.toMatchObject({
    name: 'PasswordException',
  });
  await expect(getDocument({ data: data.slice(), password: 'wrong', verbosity: 0 }).promise).rejects.toMatchObject({
    code: 2,
  });
  const rows = await rowsOf(await getDocument({ data, password: 'AAAPA0000A', verbosity: 0 }).promise);
  expect(rows).toContain('01-Apr-2026 To 24-Dec-2026');
  expect(rows).toContain('05-Apr-2026 Purchase - Systematic Instalment (1/36) 14,999.25 299.985 50.0000 299.985');
  expect(rows).toContain('10-Sep-2026 Redemption less TDS, STT (5,500.00) (100.000) 55.0000 491.233');
  expect(rows.some(row => row.includes('ISIN: INF000X01AA1') && row.endsWith('Registrar : CAMS'))).toBe(true);

  const sent = withoutPersonalDetails(rows);
  expect(sent[0]).toBe('01-Apr-2026 To 24-Dec-2026');
  expect(sent.join('\n')).not.toMatch(/AAAPA0000A|example\.test/);
  expect(sent).toContain('10-Sep-2026 Redemption less TDS, STT (5,500.00) (100.000) 55.0000 491.233');
});
