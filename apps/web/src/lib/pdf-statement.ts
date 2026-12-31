import { t } from '@/lib/i18n';
import type { Day, Paise } from '@richebutler/contract';
import { GAP, type PdfLine } from '@/lib/pdf-rows';
import type { Table } from '@/lib/spreadsheet';

// Finds the transactions in the PDF of a bank or card. Every bank draws its own, so nothing here knows a bank. A
// transaction is a line that starts with a date and ends with amounts. Where a balance is printed, it decides whether
// money went out or came in, and shows when a row is missing or was read wrongly.

export interface PdfStatement {
  /** The same table a CSV file would have. */
  table: Table;
  /** Days on which the printed balance does not fit the amounts. */
  doubts: Day[];
}

interface Word {
  text: string;
  x: number;
  end: number;
}

interface Money {
  /** Without a sign. */
  paise: Paise;
  mark: 'in' | 'out' | null;
  x: number;
  end: number;
}

interface Row {
  date: Day;
  text: string[];
  money: Money[];
  page: number;
  /** Where the description starts, and where the amounts do. Its next lines lie between them. */
  from: number;
  to: number;
  /** Height of the last line that belongs to it. */
  y: number;
}

/** The file was opened, but holds no list of transactions as text. */
export class NoTransactions extends Error {}

type Columns = Record<'out' | 'in' | 'balance', number | null>;

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const NUMERIC = /^(\d{1,2})[-/.](\d{1,2}|[a-z]{3,9})[-/.,](\d{4}|\d{2})$/i;
const SPOKEN = /^(\d{1,2}) ([a-z]{3,9})[,.]? ?'?(\d{4}|\d{2})$/i;
const YEAR_FIRST = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_FIRST = /^([a-z]{3,9}) (\d{1,2}),? (\d{4})$/i;
const TIME = /^\|?\d{1,2}:\d{2}(:\d{2})?([ap]m)?$/i;
const AMOUNT = /^([-+(]*)(?:₹|rs\.?|inr)?([-+]?)(\d[\d,]*)\.(\d{2})\)?\(?(cr|dr|c|d)?\)?\.?$/i;
/** Lines that end a transaction, because they belong to the page or to the sums. */
const NOT_PART =
  /^(page\b|statement\b|closing\b|opening\b|(grand |sub ?|transaction )?total\b|generated\b|this is\b|\*|note\b|brought\b|carried\b|b\/f|c\/f|date\b|summary\b|continued\b|end of\b|computer\b|regd\b|registered\b|www\.|disclaimer\b)/i;
const LINE_HEIGHT = 18;

/** Words with their place. Some files have whole lines in one piece, and some have every letter on its own. */
export function wordsOf(line: PdfLine): Word[] {
  const words: Word[] = [];
  let end = -Infinity;
  for (const piece of line.pieces) {
    const wide = piece.width / piece.text.length;
    for (const part of piece.text.matchAll(/\S+/g)) {
      const x = piece.x + part.index * wide;
      const last = words.at(-1);
      if (last && part.index === 0 && piece.x - end < GAP) {
        last.text += part[0];
        last.end = x + part[0].length * wide;
      } else words.push({ text: part[0], x, end: x + part[0].length * wide });
    }
    end = piece.x + piece.width - (/\s$/.test(piece.text) ? GAP + 1 : 0);
  }
  return words;
}

function dayOf(year: string, month: string, day: string): Day | null {
  const number = /^\d+$/.test(month) ? Number(month) : MONTHS.indexOf(month.slice(0, 3).toLowerCase()) + 1;
  const full = year.length === 2 ? 2000 + Number(year) : Number(year);
  const date = new Date(Date.UTC(full, number - 1, Number(day)));
  const isReal = date.getUTCMonth() === number - 1 && date.getUTCDate() === Number(day);
  return isReal && full >= 1990 && full <= 2100 ? date.toISOString().slice(0, 10) : null;
}

export function readDay(text: string): Day | null {
  const clean = text.replace(/[|']/g, '').trim();
  // Day first, as in India.
  let match = NUMERIC.exec(clean) ?? SPOKEN.exec(clean);
  if (match) return dayOf(match[3]!, match[2]!, match[1]!);
  if ((match = YEAR_FIRST.exec(clean))) return dayOf(match[1]!, match[2]!, match[3]!);
  if ((match = MONTH_FIRST.exec(clean))) return dayOf(match[3]!, match[1]!, match[2]!);
  return null;
}

/** A date made of the next one to three words. */
function dayAt(words: Word[], at: number): { day: Day; used: number } | null {
  for (const used of [1, 2, 3]) {
    if (at + used > words.length) break;
    const day = readDay(
      words
        .slice(at, at + used)
        .map(word => word.text)
        .join(' ')
    );
    if (day) return { day, used };
  }
  return null;
}

const isShortDay = (words: Word[], at: number) =>
  /^\d{1,2}$/.test(words[at]?.text ?? '') && MONTHS.includes((words[at + 1]?.text ?? '').toLowerCase());

interface Start {
  day: Day;
  /** The first word after the dates. */
  next: number;
  /** Years that stand on the line below, because the column is narrow. */
  years: number;
}

function readStart(words: Word[], below: Word[]): Start | null {
  // Some number their rows.
  for (const first of /^\d{1,5}\.?$/.test(words[0]?.text ?? '') ? [0, 1] : [0]) {
    let start: Start | null = null;
    const found = dayAt(words, first);
    if (found) start = { day: found.day, next: first + found.used, years: 0 };
    else if (
      isShortDay(words, first) &&
      /^\d{4}$/.test(below[0]?.text ?? '') &&
      Math.abs(below[0]!.x - words[first]!.x) < 15
    ) {
      const day = dayOf(below[0]!.text, words[first + 1]!.text, words[first]!.text);
      if (day) start = { day, next: first + 2, years: 1 };
    }
    if (!start) continue;
    // A second date is the day the bank counts interest from.
    for (let more = true; more;) {
      more = false;
      const text = words[start.next]?.text ?? '';
      const second = dayAt(words, start.next);
      if (TIME.test(text) || /^[|·•]$/.test(text)) start.next++;
      else if (second) start.next += second.used;
      else if (start.years && isShortDay(words, start.next) && /^\d{4}$/.test(below[start.years]?.text ?? '')) {
        start.next += 2;
        start.years++;
      } else break;
      more = true;
    }
    return start;
  }
  return null;
}

/** The last group of amounts in a line. A description can hold an amount too, but further to the left. */
function readMoney(words: Word[], from: number): { money: Money[]; first: number } {
  let money: Money[] = [];
  let first = words.length;
  let current: Money[] = [];
  let start = 0;
  let sign = '';
  let signEnd = 0;
  for (let at = from; at <= words.length; at++) {
    const word = words[at];
    // A dash far away only says that its own column is empty.
    if (word && word.x - signEnd > 8) sign = '';
    const match = word && AMOUNT.exec(word.text);
    if (match) {
      if (current.length === 0) start = sign && at > from ? at - 1 : at;
      const next = words[at + 1]?.text ?? '';
      // A single letter before another amount is how some fonts print the rupee sign.
      const isLast = !AMOUNT.test(words[at + 2]?.text ?? '');
      const after =
        match[5] ?? /^\(?(cr|dr)\)?\.?$/i.exec(next)?.[1] ?? (isLast ? /^([cd])$/i.exec(next)?.[1] : undefined);
      const before = `${sign}${match[1]}${match[2]}`;
      let mark: Money['mark'] = null;
      if (after) mark = /^c/i.test(after) ? 'in' : 'out';
      else if (before.includes('+')) mark = 'in';
      else if (/[-(]/.test(before)) mark = 'out';
      current.push({
        paise: Number(match[3]!.replace(/,/g, '')) * 100 + Number(match[4]),
        mark,
        x: word.x,
        end: word.end,
      });
      sign = '';
      continue;
    }
    const text = word?.text ?? '';
    if (/^[-+]$/.test(text)) {
      sign = text;
      signEnd = word!.end;
      continue;
    }
    if (word && /^(₹|rs\.?|inr|\(?(cr|dr|c|d)\)?\.?)$/i.test(text)) {
      signEnd = word.end;
      continue;
    }
    sign = '';
    if (current.length > 0) {
      [money, first] = [current, start];
      current = [];
    }
  }
  return { money, first };
}

/** Without signs, currency marks and a second date that stand between a description and its amounts. */
function withoutTail(words: Word[]): Word[] {
  let end = words.length;
  while (end > 0 && /^([-+|]|₹|rs\.?|inr|C)$/i.test(words[end - 1]!.text)) end--;
  for (const used of [3, 2, 1]) {
    const date = end > used ? dayAt(words.slice(0, end), end - used) : null;
    if (date?.used === used) return words.slice(0, end - used);
  }
  return words.slice(0, end);
}

const middle = (words: Word[]) => (words[0]!.x + words.at(-1)!.end) / 2;

/** Where the columns for money are, from the line with their names. */
function readColumns(words: Word[], isFirst: boolean): Columns | null {
  const find = (pattern: RegExp, not: RegExp) => {
    const at = words.findIndex(word => pattern.test(word.text) && !not.test(word.text));
    return at === -1 ? null : middle([words[at]!]);
  };
  const out = find(/withdraw|debit|^\(?dr\)?\.?$|^paid$/i, /deposit|credit/i);
  const received = find(/deposit|credit|^\(?cr\)?\.?$|^received$/i, /withdraw|debit/i);
  const balance = find(/balance/i, /^$/);
  const hasDate = words.some(word => /date/i.test(word.text));
  const known = [out, received, balance].filter(item => item !== null).length;
  // Sums at the end use the same names, but stand elsewhere.
  if (!hasDate && !(isFirst && known >= 2)) return null;
  if (known === 0) return null;
  return { out, in: received, balance };
}

const signed = ({ paise, mark }: Money): Paise => (mark === 'out' ? -paise : paise);
const isDescribed = (text: string) => /[a-z]{2}/i.test(text);

interface Found {
  rows: Row[];
  columns: Columns;
  opening: Paise | null;
}

/**
 * Some cards print a panel beside the list, such as the limits or the points. Its text comes before the date on the same
 * line. A date that stands exactly where other rows start is the start of a row too, if an amount follows.
 */
function withoutPanel(words: Word[][]): Word[][] {
  const starts = words.flatMap(line => (line.length > 0 && readStart(line, []) ? [line[0]!.x] : []));
  return words.map(line => {
    if (line.length === 0 || readStart(line, [])) return line;
    const at = line.findIndex(
      (word, index) => index > 0 && starts.some(x => Math.abs(x - word.x) <= 2) && dayAt(line, index) !== null
    );
    return at > 0 && readMoney(line, at).money.length > 0 ? line.slice(at) : line;
  });
}

function findRows(lines: PdfLine[]): Found {
  const words = withoutPanel(lines.map(wordsOf));
  const rows: Row[] = [];
  let columns: Columns = { out: null, in: null, balance: null };
  let opening: Paise | null = null;
  let row: Row | null = null;
  let years = 0;
  lines.forEach((line, index) => {
    const all = words[index]!;
    if (all.length === 0) return;
    const isBelow = lines[index + 1]?.page === line.page && line.y - lines[index + 1]!.y <= LINE_HEIGHT;
    // A long description can put a date at the start of its next line, but further right than the dates of the rows.
    const isInText =
      row !== null && line.page === row.page && row.y - line.y <= LINE_HEIGHT && all[0]!.x >= row.from - 8;
    const start = isInText ? null : readStart(all, isBelow ? words[index + 1]! : []);
    const whole = all.map(word => word.text).join(' ');
    if (!start) {
      const names = readColumns(all, rows.length === 0);
      if (names) columns = names;
    }
    const isSum = /opening balance|brought forward|\bb\/f\b/i.test(whole);
    if (isSum || /closing balance|carried forward|\bc\/f\b/i.test(whole)) {
      const { money } = readMoney(all, start?.next ?? 0);
      // Next to a limit, nothing says which of the amounts is the balance.
      const isAlone = all.filter(word => AMOUNT.test(word.text)).length === 1;
      if (isSum && rows.length === 0 && money.length === 1 && isAlone) opening = signed(money[0]!);
      row = null;
      return;
    }
    if (start) {
      const { money, first } = readMoney(all, start.next);
      const text = withoutTail(all.slice(start.next, first));
      row = {
        date: start.day,
        text: text.map(word => word.text),
        money,
        page: line.page,
        from: text[0]?.x ?? all[start.next - 1]!.end,
        to: money[0]?.x ?? Infinity,
        y: line.y,
      };
      ({ years } = start);
      rows.push(row);
      return;
    }
    if (!row) return;
    const rest = all.slice(years);
    const isNear = line.page === row.page && row.y - line.y <= LINE_HEIGHT;
    if (!isNear || (rest.length > 0 && NOT_PART.test(rest.map(word => word.text).join(' ')))) {
      row = null;
      return;
    }
    years = 0;
    row.y = line.y;
    if (rest.length === 0) return;
    const { money, first } = readMoney(rest, 0);
    // The amounts can stand beside the second line of a description.
    if (row.money.length === 0 && money.length > 0) {
      row.money = money;
      row.to = money[0]!.x;
      row.text.push(...rest.slice(0, first).map(word => word.text));
      return;
    }
    const part = rest.filter(word => word.x >= row!.from - 8 && word.x < row!.to);
    row.text.push(...part.map(word => word.text));
  });
  return { rows, columns, opening };
}

/** Money in is positive. `isSure` is false when nothing in the file says which one it is. */
function byLooks(money: Money, columns: Columns, isCard: boolean): { amount: Paise; isSure: boolean } {
  const { paise, mark, x, end } = money;
  if (columns.out !== null && columns.in !== null) {
    const at = (x + end) / 2;
    return { amount: Math.abs(at - columns.out) <= Math.abs(at - columns.in) ? -paise : paise, isSure: true };
  }
  if (mark) return { amount: mark === 'in' ? paise : -paise, isSure: true };
  // Cards only mark what comes back.
  return { amount: -paise, isSure: isCard };
}

export function readStatement(lines: PdfLine[], isCard: boolean): PdfStatement {
  if (lines.length === 0) {
    throw new NoTransactions(
      t('This PDF has no text, so it is probably a scan. Download the statement from your bank instead.')
    );
  }
  const { rows: found, columns, opening } = findRows(lines);
  const rows = found.filter(row => row.money.some(item => item.paise > 0));
  const several = rows.filter(row => row.money.length >= 2);
  const hasBalance = several.length > rows.length * 0.6 && (columns.balance !== null || !isCard);
  const read = hasBalance
    ? withBalance(several, columns, opening, isCard)
    : rows
        // The box with the due date and the sum to pay looks like a row, but says nothing.
        .filter(row => isDescribed(row.text.join(' ')))
        .map(row => {
          // The last one is in rupees. One before it is what was charged abroad.
          const used = row.money.at(-1)!;
          return {
            row,
            ...byLooks(used, row.money.length > 1 ? { ...columns, out: null } : columns, isCard),
            balance: null,
          };
        });
  if (read.length === 0) {
    throw new NoTransactions(
      t('No transactions were found in this PDF. Try the CSV or Excel file of the same statement.')
    );
  }
  const rupees = (paise: Paise) => (paise / 100).toFixed(2);
  return {
    table: [
      ['Date', 'Narration', 'Withdrawal', 'Deposit', ...(hasBalance ? ['Balance'] : [])],
      ...read.map(({ row, amount, balance }) => [
        row.date,
        row.text.join(' ') || 'No description',
        amount < 0 ? rupees(-amount) : '',
        amount > 0 ? rupees(amount) : '',
        ...(balance === null ? [] : [rupees(balance)]),
      ]),
    ],
    doubts: [...new Set(read.filter(item => !item.isSure).map(item => item.row.date))],
  };
}

function withBalance(rows: Row[], columns: Columns, opening: Paise | null, isCard: boolean) {
  const balanceOf = (row: Row) => signed(row.money.at(-1)!);
  const amountsOf = (row: Row) => row.money.slice(0, -1);
  const fits = (row: Row, before: Paise) => {
    const change = balanceOf(row) - before;
    return amountsOf(row).some(item => item.paise === Math.abs(change)) ? change : null;
  };
  // Some banks list the newest first. On a single day only the balances can tell.
  const score = (list: Row[]) =>
    list.slice(1).filter((row, index) => fits(row, balanceOf(list[index]!)) !== null).length;
  const reversed = [...rows].reverse();
  const isNewestFirst =
    rows[0] && rows[0].date !== rows.at(-1)!.date ? rows[0].date > rows.at(-1)!.date : score(reversed) > score(rows);
  const ordered = isNewestFirst ? reversed : rows;
  const read = ordered.map((row, index) => {
    const before = index === 0 ? opening : balanceOf(ordered[index - 1]!);
    const change = before === null ? null : fits(row, before);
    const balance = balanceOf(row);
    if (change !== null) return { row, amount: change, balance, isSure: true };
    const candidates = amountsOf(row);
    const used = candidates.find(item => item.paise > 0) ?? candidates[0]!;
    // Two amounts beside the balance are money out and money in, and one of them is zero.
    const looks =
      candidates.length === 2 && candidates.some(item => item.paise === 0)
        ? { amount: used === candidates[0] ? -used.paise : used.paise, isSure: true }
        : byLooks(used, columns, isCard);
    // Without a balance before it, the first row has nothing it could contradict.
    return { row, balance, amount: looks.amount, isSure: looks.isSure && before === null };
  });
  return isNewestFirst ? read.reverse() : read;
}
