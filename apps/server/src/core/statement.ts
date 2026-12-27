import type { DateOrder, Day, Paise, StatementMapping } from '@financetracker/contract';

/** A file that cannot be read, worded for the person importing it. */
export class StatementError extends Error {}

export const MAX_LINES = 20_000;

/** Splits text into cells. Handles quotes, line breaks inside quotes, and commas, semicolons, tabs or bars between cells. */
export function parseCsv(text: string): string[][] {
  if (text.includes('\0') || text.startsWith('PK\x03\x04')) {
    throw new StatementError('This file has no rows of text. Choose the CSV or Excel file from your bank or broker.');
  }
  const clean = text.replace(/^\uFEFF/, '');
  const separator = guessSeparator(clean);
  const lines: string[][] = [];
  let cells: string[] = [];
  let cell = '';
  let quoted = false;
  const endLine = () => {
    cells.push(cell.trim());
    lines.push(cells);
    cells = [];
    cell = '';
    if (lines.length > MAX_LINES)
      throw new StatementError(`This file has more than ${MAX_LINES} lines. Split it into smaller ones.`);
  };
  for (let i = 0; i < clean.length; i++) {
    const char = clean[i]!;
    if (quoted) {
      if (char !== '"') cell += char;
      else if (clean[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (char === '"' && cell.trim() === '') {
      cell = '';
      quoted = true;
    } else if (char === separator) {
      cells.push(cell.trim());
      cell = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && clean[i + 1] === '\n') i++;
      endLine();
    } else cell += char;
  }
  if (cell !== '' || cells.length > 0) endLine();
  return lines;
}

function guessSeparator(text: string): string {
  const sample = text.split(/\r?\n|\r/, 60);
  const score = (separator: string) => sample.filter(line => line.split(separator).length >= 3).length;
  return [',', ';', '\t', '|'].reduce((best, next) => (score(next) > score(best) ? next : best));
}

const NAMES = {
  date: /^(txn|tran|trans|transaction|posting|value|post)?[\s.]*(date|dt)\b/i,
  description: /narration|description|particular|remark|detail|merchant|payee/i,
  moneyOut: /withdraw|debit|\bdr\b|paid out|money out/i,
  moneyIn: /deposit|credit|\bcr\b|paid in|money in/i,
  amount: /amount|\bamt\b|\binr\b/i,
  direction:
    /^(dr\s*[/|]\s*cr|cr\s*[/|]\s*dr|debit\s*[/|]\s*credit|credit\s*[/|]\s*debit|type|txn type|transaction type|dr cr|sign)\.?$/i,
  balance: /balance|\bbal\b/i,
};

/** Finds the line with column names. Banks often put the address and account details above it. */
export function findHeader(lines: string[][]): number {
  let best = { line: -1, score: 0 };
  lines.slice(0, 60).forEach((cells, line) => {
    const has = (pattern: RegExp) => cells.some(cell => cell.length < 60 && pattern.test(cell));
    if (cells.length < 3 || !has(NAMES.date)) return;
    const money = has(NAMES.amount) || has(NAMES.moneyOut) || has(NAMES.moneyIn);
    const score = 1 + Number(has(NAMES.description)) + Number(money) * 2 + Number(has(NAMES.balance));
    if (score > best.score) best = { line, score };
  });
  if (best.score < 3) {
    throw new StatementError('No line with column names was found. The file needs a date column and an amount column.');
  }
  return best.line;
}

/** A first guess at the columns, which the person can correct. */
export function guessMapping(lines: string[][], isCard: boolean): StatementMapping {
  const headerLine = findHeader(lines);
  const header = lines[headerLine]!;
  const find = (test: (cell: string) => boolean) => {
    const index = header.findIndex(test);
    return index === -1 ? null : index;
  };
  const direction = find(cell => NAMES.direction.test(cell));
  const balance = find(cell => NAMES.balance.test(cell));
  const plain = (pattern: RegExp) => (cell: string) =>
    pattern.test(cell) && header.indexOf(cell) !== direction && header.indexOf(cell) !== balance;
  let moneyOut = find(plain(NAMES.moneyOut));
  let moneyIn = find(cell => plain(NAMES.moneyIn)(cell) && header.indexOf(cell) !== moneyOut);
  let amount: number | null = null;
  if (moneyOut === null || moneyIn === null) {
    amount = find(plain(NAMES.amount)) ?? moneyOut ?? moneyIn;
    moneyOut = null;
    moneyIn = null;
  }
  // The day it happened is better than the day the bank counts interest from.
  const date = find(cell => NAMES.date.test(cell) && !/value/i.test(cell)) ?? find(cell => NAMES.date.test(cell)) ?? 0;
  const description =
    find(cell => NAMES.description.test(cell)) ??
    header.findIndex((_, index) => ![date, moneyOut, moneyIn, amount, direction, balance].includes(index));

  const body = lines.slice(headerLine + 1);
  const amounts = amount === null ? [] : body.flatMap(cells => parseAmount(cells[amount] ?? '') ?? []);
  // Only a minus or Dr shows how spending is written. Cards also mark refunds with Cr, and leave spending plain.
  const isMarked = direction !== null || amounts.some(item => item.paise < 0);
  return {
    headerLine,
    date,
    dateOrder: guessDateOrder(body.map(cells => cells[date] ?? '')),
    description: Math.max(0, description),
    moneyOut,
    moneyIn,
    amount,
    direction,
    spendingIsPositive: isCard && amount !== null && !isMarked,
    balance,
  };
}

/** Day first, as in India, unless the dates themselves rule it out. */
export function guessDateOrder(dates: string[]): DateOrder {
  let monthFirst = false;
  for (const text of dates) {
    const parts = /^(\d{1,4})[-/. ](\d{1,2})[-/. ]\d{1,4}/.exec(text.trim());
    if (!parts) continue;
    if (parts[1]!.length === 4) return 'ymd';
    if (Number(parts[1]) > 12) return 'dmy';
    if (Number(parts[2]) > 12) monthFirst = true;
  }
  return monthFirst ? 'mdy' : 'dmy';
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** Reads a date, ignoring a time after it. Empty when it is not a real calendar day. */
export function parseDate(text: string, order: DateOrder): Day | null {
  const match = /^'?(\d{1,4})[-/. ]+([a-z]{3,9}|\d{1,2})[-/., ]+(\d{2,4})(?!\d)/i.exec(text.trim());
  if (!match) return null;
  const [, first, second, third] = match as unknown as [string, string, string, string];
  let [year, month, day] = [third, second, first];
  if (first.length === 4) [year, day] = [first, third];
  else if (order === 'mdy' && /^\d+$/.test(second)) [month, day] = [first, second];
  const monthNumber = /^\d+$/.test(month) ? Number(month) : MONTHS.indexOf(month.slice(0, 3).toLowerCase()) + 1;
  const fullYear = year.length === 2 ? 2000 + Number(year) : Number(year);
  const date = new Date(Date.UTC(fullYear, monthNumber - 1, Number(day)));
  const isReal = date.getUTCMonth() === monthNumber - 1 && date.getUTCDate() === Number(day);
  if (!isReal || fullYear < 1990 || fullYear > 2100) return null;
  return date.toISOString().slice(0, 10);
}

/**
 * Reads an amount from its text, so nothing is rounded. Understands 1,23,456.78, (500.00), -500, 500 Dr and 500 Cr.
 * `marked` is true when the text itself says whether money went out or came in.
 */
export function parseAmount(text: string): { paise: Paise; marked: boolean } | null {
  const match = /^(\(?)([-+]?)(\d{1,12})?(?:\.(\d+))?\)?([-+]?)(dr|cr|d|c)?\.?$/i.exec(
    text.replace(/₹|rs\.?|inr|[,\s']/gi, '')
  );
  if (!match || (match[3] === undefined && match[4] === undefined)) return null;
  const [, bracket, sign, whole = '0', fraction = '', signAfter, mark] = match;
  // More than two decimals are only fine when they are zeros.
  if (/[1-9]/.test(fraction.slice(2))) return null;
  const paise = Number(whole) * 100 + Number(fraction.slice(0, 2).padEnd(2, '0'));
  const isOut = bracket === '(' || sign === '-' || signAfter === '-' || /^d/i.test(mark ?? '');
  return { paise: isOut && paise !== 0 ? -paise : paise, marked: isOut || mark !== undefined || sign === '+' };
}

export interface StatementRow {
  line: number;
  date: Day;
  bankText: string;
  /** Negative for money out. */
  amount: Paise;
  balance: Paise | null;
}

export function readRows(lines: string[][], mapping: StatementMapping): { rows: StatementRow[]; leftOut: number } {
  const rows: StatementRow[] = [];
  let leftOut = 0;
  lines.slice(mapping.headerLine + 1).forEach((cells, index) => {
    if (cells.every(cell => cell === '')) return;
    const cell = (column: number | null) => (column === null ? '' : (cells[column] ?? ''));
    const date = parseDate(cell(mapping.date), mapping.dateOrder);
    const amount = readAmount(cell, mapping);
    if (!date || !amount) {
      leftOut++;
      return;
    }
    rows.push({
      line: mapping.headerLine + index + 2,
      date,
      bankText: cell(mapping.description).replace(/\s+/g, ' ').slice(0, 500) || 'No description',
      amount,
      balance: parseAmount(cell(mapping.balance))?.paise ?? null,
    });
  });
  return { rows, leftOut };
}

function readAmount(cell: (column: number | null) => string, mapping: StatementMapping): Paise | null {
  if (mapping.amount === null) {
    const out = Math.abs(parseAmount(cell(mapping.moneyOut))?.paise ?? 0);
    const received = Math.abs(parseAmount(cell(mapping.moneyIn))?.paise ?? 0);
    return received - out || null;
  }
  const amount = parseAmount(cell(mapping.amount));
  if (!amount || amount.paise === 0) return null;
  const direction = cell(mapping.direction).trim();
  if (mapping.direction !== null) {
    if (/^(dr|d|debit|withdrawal|-)\b/i.test(direction) || direction === '-') return -Math.abs(amount.paise);
    if (/^(cr|c|credit|deposit|\+)\b/i.test(direction) || direction === '+') return Math.abs(amount.paise);
    return null;
  }
  // On a card, an unmarked amount is spending, and Cr is a refund or payment.
  if (mapping.spendingIsPositive) return amount.marked && amount.paise > 0 ? amount.paise : -amount.paise;
  return amount.paise;
}

/** The bank's balance after the last transaction, whether the file runs from old to new or the other way round. */
export function closingBalance(rows: StatementRow[]): { date: Day; balance: Paise } | null {
  if (rows.length === 0) return null;
  const isNewestFirst = rows[0]!.date > rows.at(-1)!.date;
  const last = isNewestFirst ? rows[0]! : rows.at(-1)!;
  if (last.balance === null) return null;
  // All on one day: the order cannot be known from dates, so check it against the balances.
  if (rows[0]!.date === rows.at(-1)!.date && rows.length > 1) {
    const [first, second] = [rows[0]!, rows[1]!];
    if (first.balance === null || second.balance === null) return null;
    if (first.balance + second.amount === second.balance) return { date: last.date, balance: last.balance };
    if (second.balance + first.amount === first.balance) return { date: first.date, balance: first.balance };
    return null;
  }
  return { date: last.date, balance: last.balance };
}
