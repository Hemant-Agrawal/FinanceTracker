import type { ScanPage } from '@richebutler/contract';
import type { PdfStatement } from '@/lib/pdf-statement';
import { readStatement } from '@/lib/pdf-statement';
import { linesOfScan } from '@/lib/scan-lines';

/** Reads a statement from what text recognition found on its pages, with the same checks as a PDF. */
export function readScan(pages: ScanPage[], isCard: boolean): PdfStatement {
  const lines = linesOfScan(pages);
  if (lines.length === 0)
    throw new Error('No text was found in this picture. Take it again, straight and in good light.');
  try {
    return readStatement(lines, isCard);
  } catch {
    throw new Error(
      'No list of transactions was found in this picture. It has to show the dates and amounts of a statement. Receipts cannot be read this way yet.'
    );
  }
}
