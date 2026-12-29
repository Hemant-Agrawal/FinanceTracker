import { t } from '@/lib/i18n';
import type { Day, ScanPage } from '@richebutler/contract';
import { readStatement, type PdfStatement } from '@/lib/pdf-statement';
import { readReceipt, type Receipt } from '@/lib/receipt';
import { linesOfScan } from '@/lib/scan-lines';

/** Someone chose a receipt where a statement belongs. It is read already, so they can go on with it. */
export class IsReceipt extends Error {
  constructor(readonly receipt: Receipt) {
    super(t('This looks like a receipt, not a statement.'));
  }
}

const NO_TEXT = t('No text was found in this picture. Take it again, straight and in good light.');

/** Reads a statement from what text recognition found on its pages, with the same checks as a PDF. */
export function readScan(pages: ScanPage[], isCard: boolean, today: Day): PdfStatement {
  const lines = linesOfScan(pages);
  if (lines.length === 0) throw new Error(NO_TEXT);
  let statement: PdfStatement | null = null;
  try {
    statement = readStatement(lines, isCard);
  } catch {
    // Said below, in words for a picture.
  }
  // The first line of the table holds the names of the columns.
  if (statement && statement.table.length > 2) return statement;
  // A single row with a date and an amount can also be the end of a receipt.
  const receipt = readReceipt(lines, today);
  if (receipt) throw new IsReceipt(receipt);
  if (statement) return statement;
  throw new Error(
    'No list of transactions was found in this picture. It has to show the dates and amounts of a statement.'
  );
}

export function readReceiptScan(pages: ScanPage[], today: Day): Receipt {
  const lines = linesOfScan(pages);
  if (lines.length === 0) throw new Error(NO_TEXT);
  const receipt = readReceipt(lines, today);
  if (!receipt) throw new Error('No total was found on this receipt. Take the photo again, or type it in.');
  return receipt;
}
