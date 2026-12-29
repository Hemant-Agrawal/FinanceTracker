import type { ReadRow } from '@richebutler/contract';
import type { PdfLine } from '@/lib/pdf-rows';
import { wordsOf } from '@/lib/pdf-statement';
import { toCsv } from '@/lib/spreadsheet';

/** About as wide as one letter in a statement. */
const LETTER = 5;
/** Wider than a space between two words. */
const COLUMN_GAP = 12;

/** Keeps the columns of a PDF apart with spaces, so money out and money in can still be told apart. */
export function laidOut(lines: PdfLine[]): string {
  return lines
    .map(line => {
      let text = '';
      let end = 0;
      for (const word of wordsOf(line)) {
        const isColumn = text === '' ? word.x > COLUMN_GAP : word.x - end > COLUMN_GAP;
        if (isColumn) text = text.padEnd(Math.max(text.length + 2, Math.round(word.x / LETTER)));
        else if (text !== '') text += ' ';
        text += word.text;
        end = word.end;
      }
      return text;
    })
    .join('\n');
}

/**
 * Hides what identifies a person and is not needed to read transactions: PAN, email addresses, and long numbers such as
 * accounts, cards, phones and references, of which only the last four digits stay. Names and addresses cannot be found
 * reliably, so the person sees the text before it is sent.
 */
export function hidePersonal(text: string): string {
  return text
    .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/gi, 'XXXXXXXXXX')
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, 'XXXX')
    .replace(/(?:\+91[ -]?)?\b\d{5}[ -]\d{5}\b/g, 'XXXXXXXXXX')
    .replace(/\b(?:\d{4}[ -]){3}(\d{4})\b/g, 'XXXX XXXX XXXX $1')
    .replace(/(?<![\d.,])\d{5,}(\d{4})(?![\d,]|\.\d)/g, 'XXXX$1');
}

const PART_LINES = 60;
const PART_LETTERS = 9000;

/** Splits a long statement, so each answer stays short. Every part starts with the names of the columns. */
export function partsOf(text: string): string[] {
  const lines = text.split('\n').filter(line => line.trim() !== '');
  const header = lines.find(
    line => /\bdate\b/i.test(line) && /balance|amount|debit|credit|withdraw|deposit/i.test(line) && line.length < 300
  );
  const parts: string[][] = [];
  let letters = 0;
  for (const line of lines) {
    const part = parts.at(-1);
    if (!part || part.length >= PART_LINES || letters + line.length > PART_LETTERS) {
      parts.push(parts.length > 0 && header ? [header, line] : [line]);
      letters = line.length;
    } else {
      part.push(line);
      letters += line.length;
    }
  }
  return parts.map(part => part.join('\n').slice(0, 20_000));
}

/** As the same kind of table that the app's own reader makes, so everything after it works the same. */
export function tableOf(rows: ReadRow[]): string {
  const hasBalance = rows.length > 0 && rows.every(row => row.balance !== null);
  return toCsv([
    ['Date', 'Narration', 'Withdrawal', 'Deposit', ...(hasBalance ? ['Balance'] : [])],
    ...rows.map(row => [
      row.date,
      row.description,
      row.direction === 'out' ? row.amount : '',
      row.direction === 'in' ? row.amount : '',
      ...(hasBalance ? [row.balance!] : []),
    ]),
  ]);
}
