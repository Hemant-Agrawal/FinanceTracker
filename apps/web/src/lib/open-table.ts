import { PasswordNeeded, readPdfLines } from '@/lib/open-pdf';
import { readStatement } from '@/lib/pdf-statement';
import { decodeText } from '@/lib/read-file';
import { readSpreadsheet, toCsv } from '@/lib/spreadsheet';

export { PasswordNeeded };

export const TABLE_FILES =
  '.csv,.txt,.tsv,.xls,.xlsx,text/csv,text/plain,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
export const STATEMENT_FILES = `${TABLE_FILES},.pdf,application/pdf`;

const MAX_BYTES = 15_000_000;

export interface OpenedTable {
  /** As CSV, which is all the server ever sees. */
  text: string;
  /** Days on which the balance printed in a PDF does not fit. */
  doubts: string[];
}

export async function bytesOf(file: File): Promise<Uint8Array> {
  if (file.size > MAX_BYTES) throw new Error('This file is larger than 15 MB. Download a shorter period.');
  return new Uint8Array(await file.arrayBuffer());
}

/** Opens CSV and Excel files on this device. */
export async function openTable(file: File): Promise<OpenedTable> {
  const bytes = await bytesOf(file);
  if (isPdf(bytes)) throw new Error('This is a PDF. Choose a CSV or Excel file.');
  const table = await readSpreadsheet(bytes, () => decodeText(bytes));
  return { text: table ? toCsv(table) : decodeText(bytes), doubts: [] };
}

/** Like openTable, and also reads the PDF of a bank or card. Asks for a password with PasswordNeeded. */
export async function openStatement(file: File, password: string, isCard: boolean): Promise<OpenedTable> {
  if (!isPdf(await bytesOf(file))) return openTable(file);
  const { table, doubts } = readStatement(await readPdfLines(file, password), isCard);
  return { text: toCsv(table), doubts };
}

/** Some files have a few bytes in front. */
export const isPdf = (bytes: Uint8Array) => decodeText(bytes.subarray(0, 1024)).includes('%PDF-');
