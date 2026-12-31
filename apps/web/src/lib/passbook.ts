import { t } from '@/lib/i18n';
import type { Day, Paise } from '@richebutler/contract';
import { readDay } from '@/lib/pdf-statement';

/** What a provident fund or pension statement says it is worth. The person compares it before it is saved. */
export interface PassbookValue {
  day: Day;
  value: Paise;
  /** Everything put in so far, when the statement says so. */
  invested: Paise | null;
}

export const PASSBOOK_KINDS = ['epf', 'nps'] as const;
export type PassbookKind = (typeof PASSBOOK_KINDS)[number];

const DAY = /\d{1,2}[-/ ](?:\d{1,2}|[A-Za-z]{3,9})[-/, ]+\d{4}|[A-Za-z]{3,9} \d{1,2},? \d{4}/g;
const lastDay = (row: string): Day | null =>
  (row.match(DAY) ?? []).map(text => readDay(text)).findLast(Boolean) ?? null;
const UNKNOWN = t('The value could not be read from this PDF. Enter it by hand.');

export function readPassbook(rows: string[], kind: PassbookKind): PassbookValue {
  const found = kind === 'epf' ? readEpf(rows) : readNps(rows);
  if (!found) throw new Error(UNKNOWN);
  return found;
}

/** The last three whole rupees of a row: the person's share, the employer's share, and the pension part. */
function shares(row: string): [number, number, number] | null {
  const numbers =
    row
      .replace(DAY, ' ')
      .replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')
      .match(/(?<![\w/.-])-?\d[\d,]*(?:\.\d{1,2})?(?![\w/-])/g) ?? [];
  if (numbers.length < 3) return null;
  return numbers.slice(-3).map(text => Math.round(Number(text.replace(/,/g, '')) * 100)) as [number, number, number];
}

/**
 * The EPFO passbook. The pension part is left out, because it pays a pension later and is no balance someone owns. A file
 * for one year starts with the balance before, and adds up to the one after.
 */
function readEpf(rows: string[]): PassbookValue | null {
  const last = (pattern: RegExp) => {
    const row = rows.findLast(item => pattern.test(item) && shares(item));
    return row ? { row, sum: shares(row)! } : null;
  };
  // Hindi names can stand before the English ones.
  const start = last(/\bob\b|opening balance/i);
  const paid = last(/total contributions?/i);
  const moved = last(/total transfer/i);
  const taken = last(/total withdrawals?/i);
  const interest = last(/^(?!.*\bob\b).*\bint(erest)?\b.*(updated|upto|credit)/i);
  const end = last(/closing balance/i);
  const own = (item: { sum: [number, number, number] } | null) => (item ? item.sum[0] + item.sum[1] : 0);
  const added = start && paid ? own(start) + own(paid) + own(moved) - own(taken) + own(interest) : null;
  if (end) {
    const day = lastDay(end.row);
    // Interest of the running year is printed, but not credited yet.
    const isRight = added === null || own(end) === added || own(end) === added - own(interest);
    if (!isRight)
      throw new Error(
        'The sums in this passbook do not add up, so it may have been read wrongly. Enter the value by hand.'
      );
    return day ? { day, value: own(end), invested: null } : null;
  }
  // The running year has no closing balance yet. Its newest payment says how far it goes.
  const days = rows.filter(row => /\bcr\b|cont\b|contribution/i.test(row)).flatMap(row => lastDay(row) ?? []);
  const day = days.reduce((newest, item) => (item > newest ? item : newest), '');
  return added !== null && day ? { day, value: added, invested: null } : null;
}

/** The transaction statement of the NPS. The value is what was put in, less what was taken out, plus the gain. */
function readNps(rows: string[]): PassbookValue | null {
  const amountsOf = (text: string) =>
    [...text.matchAll(/(\()?(-)?(?:₹|Rs\.?)?\s*(-)?(\d[\d,]*\.\d{2})(?!\d)/g)].map(
      match => Math.round(Number(match[4]!.replace(/,/g, '')) * 100) * (match[1] || match[2] || match[3] ? -1 : 1)
    );
  for (const [index, row] of rows.entries()) {
    const numbers = amountsOf(row).length >= 4 ? amountsOf(row) : amountsOf(`${row} ${rows[index + 1] ?? ''}`);
    for (let at = 0; at + 4 <= numbers.length; at++) {
      const [value, put, taken, gain] = numbers.slice(at, at + 4) as [number, number, number, number];
      if (value <= 0 || put <= 0 || taken < 0 || gain === 0 || Math.abs(put - taken + gain - value) > 100) continue;
      // The day stands in the heading above, or in the period of the statement.
      const near = rows
        .slice(Math.max(0, index - 8), index + 2)
        .filter(item => /as\s+(on|of|at)\b|holding/i.test(item));
      const day =
        near.map(lastDay).findLast(Boolean) ??
        rows.map(item => (/\bto\b/i.test(item) ? lastDay(item) : null)).find(Boolean);
      return day ? { day, value, invested: put - taken } : null;
    }
  }
  return null;
}
