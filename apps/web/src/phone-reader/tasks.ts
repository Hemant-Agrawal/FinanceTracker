import type { Account, Day, ReadRow, ScanPage } from '@richebutler/contract';
import { partsOf, tableOf } from '@/lib/ai-text';
import { dematRows } from '@/lib/demat-rows';
import { t } from '@/lib/i18n';
import { openForAi } from '@/lib/open-for-ai';
import { readPdf } from '@/lib/open-pdf';
import { bytesOf, isPdf, openStatement, openTable, PasswordNeeded } from '@/lib/open-table';
import { readPassbook, type PassbookKind } from '@/lib/passbook';
import { withoutPersonalDetails } from '@/lib/pdf-rows';
import { NoTransactions } from '@/lib/pdf-statement';
import { IsReceipt, readReceiptScan, readScan } from '@/lib/read-scan';
import { toCsv } from '@/lib/spreadsheet';
import { accountFor, passwordLabel, recognise, type Recognised } from '@/lib/statement-kind';

// What the mobile app has done by the same code that reads files in the browser. The app shows everything and talks to
// the server. In here there is no network.

/** The first password that opens the file. */
async function withAny<T>(passwords: string[], read: (password: string) => Promise<T>): Promise<[T, string]> {
  let first: unknown;
  for (const password of passwords) {
    try {
      return [await read(password), password];
    } catch (error) {
      if (!(error instanceof PasswordNeeded)) throw error;
      first ??= error;
    }
  }
  throw first;
}

/** Of a data address, what comes after the start that says it is a picture. */
const bare = (address: string) => address.slice(address.indexOf(',') + 1);

export const tasks = {
  /** What kind of statement it is, and the account it most likely belongs to. */
  async recognise(file: File, { passwords, accounts }: { passwords: string[]; accounts: Account[] }) {
    const answer = (found: Recognised, password: string) => ({
      ...found,
      password,
      label: passwordLabel(found, file.name),
      accountId: accountFor(found, accounts)?.id ?? null,
    });
    // Some can be told by their names. Then nobody has to find the password of one that cannot be read anyway.
    const byName = recognise([], file.name);
    if (byName.kind !== 'money') return answer(byName, '');
    if (!isPdf(await bytesOf(file))) {
      const { text } = await openTable(file);
      return answer(recognise(text.split('\n'), file.name), '');
    }
    const [rows, password] = await withAny(passwords, one => readPdf(file, one));
    return answer(recognise(rows, file.name), password);
  },

  open: (file: File, { password, isCard }: { password: string; isCard: boolean }) =>
    openStatement(file, password, isCard),

  /** The text of a file, or its pages as JPEG when it has none. */
  async content(file: File, { password, asPictures }: { password: string; asPictures: boolean }) {
    const { text, pictures } = await openForAi(file, password, { asPictures });
    return { text: text ?? null, pictures: (pictures ?? []).map(bare) };
  },

  async scan(_: File, { pages, isCard, today }: { pages: ScanPage[]; isCard: boolean; today: Day }) {
    const { table, doubts } = readScan(pages, isCard, today);
    return { text: toCsv(table), doubts, hasBalance: table[0]!.includes(t('Balance')) };
  },

  receipt: async (_: File, { pages, today }: { pages: ScanPage[]; today: Day }) => readReceiptScan(pages, today),

  parts: async (_: File, { text }: { text: string }) => partsOf(text),

  /** The lines of a CAS that the server needs, without the address, PAN and the like. */
  async holdings(file: File, { password, kind }: { password: string; kind: 'cas' | 'demat' }) {
    const all = await readPdf(file, password);
    const rows = kind === 'demat' ? dematRows(all) : withoutPersonalDetails(all);
    if (rows.length > 0) return rows;
    throw new Error(t('No funds were found in this PDF. It may be a scan, or saved again with "Print to PDF".'));
  },

  passbook: async (file: File, { password, kind }: { password: string; kind: PassbookKind }) =>
    readPassbook(await readPdf(file, password), kind),

  /** The trades of a broker as CSV. */
  trades: async (file: File) => (await openTable(file)).text,

  table: async (_: File, { rows }: { rows: ReadRow[] }) => tableOf(rows),
};

/** What the app has to tell apart. Everything else is only said. */
export function problemOf(error: unknown): { kind: string; message: string; receipt?: unknown } {
  const { message } = error as Error;
  if (error instanceof PasswordNeeded) return { kind: 'password', message };
  if (error instanceof NoTransactions) return { kind: 'noTransactions', message };
  if (error instanceof IsReceipt) return { kind: 'receipt', message, receipt: error.receipt };
  return { kind: 'other', message };
}
