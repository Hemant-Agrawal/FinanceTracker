import type { Day, HoldingEntryType, Paise, Price, Units } from '@richebutler/contract';
import { StatementError, parseDate } from '@/core/statement';
import { parseFixed } from '@/core/units';

/** One line of a fund's history. */
export interface CasEntry {
  date: Day;
  type: HoldingEntryType;
  text: string;
  amount: Paise | null;
  units: Units | null;
  price: Price | null;
  /** Units after this line, as printed. */
  balance: Units | null;
}

export interface ParsedScheme {
  folio: string;
  name: string;
  isin: string | null;
  opening: Units;
  closing: Units;
  price: Price | null;
  priceDate: Day | null;
  cost: Paise | null;
  entries: CasEntry[];
  /** Set when the printed numbers do not add up. Such a scheme is never imported. */
  problem: string | null;
}

export interface ParsedCas {
  from: Day;
  to: Day;
  schemes: ParsedScheme[];
}

const DATE = String.raw`\d{1,2}-[A-Za-z]{3}-\d{4}`;
const PERIOD = new RegExp(`(${DATE})\\s+to\\s+(${DATE})`, 'i');
const FOLIO = /folio\s*no\s*:?\s*([\w-]+(?:\s*\/\s*\w+)?)/i;
const ISIN = /\b(IN[A-Z0-9]{9}\d)\b/;
const OPENING = /opening\s+unit\s+balance\s*:?\s*([\d,.]+)/i;
const CLOSING = /closing\s+unit\s+balance\s*:?\s*([\d,.]+)/i;
const NAV = new RegExp(`nav\\s+(?:on|as\\s+on)\\s+(${DATE})\\s*:?\\s*(?:INR|Rs\\.?)?\\s*([\\d,.]+)`, 'i');
const COST = /total\s+cost\s+value\s*:?\s*(?:INR|Rs\.?)?\s*([\d,.]+)/i;
const ENTRY = new RegExp(`^(${DATE})\\s+(.+)$`);
/** A scheme's code before its name, such as "EX01-" or "127 CPGPG-". */
const CODE = /^(?:[A-Z0-9]{1,14}\s*-|\d[A-Z0-9]{0,13} [A-Z0-9]{1,14}-)\s*(?=\S)/;
/** An ISIN whose end was pushed to the next line, behind the name of the registrar. */
const BROKEN_ISIN = /ISIN\s*:\s*(INF[A-Z0-9]{0,8})(\s+Registrar\s*:\s*\w+)?\s+([A-Z0-9]{1,9})(?![A-Z0-9])/;
/** Numbers are only read when they stand alone, so "Rs.1.50 per unit" stays text. */
const NUMBER = /^[(-]?[\d,]*\.\d+\)?$/;
/** The largest rounding difference between printed units. */
const TOLERANCE = 10;

const units = (text: string) => parseFixed(text, 4);
const decimals = (text: string) => text.replace(')', '').split('.')[1]!.length;

/** Reads a detailed CAS from CAMS or KFintech, given as lines of text. Nothing personal is returned. */
export function parseCas(rows: string[]): ParsedCas {
  const period = rows.slice(0, 80).flatMap(row => PERIOD.exec(row) ?? []);
  const from = period.length > 0 ? parseDate(period[1]!, 'dmy') : null;
  const to = period.length > 0 ? parseDate(period[2]!, 'dmy') : null;
  if (!from || !to) {
    throw new StatementError('This does not look like a Consolidated Account Statement from CAMS or KFintech.');
  }

  const schemes: ParsedScheme[] = [];
  let folio = '';
  /** Lines since the last folio or scheme. The fund's name is somewhere in them, often broken in two. */
  let header: string[] = [];
  let current: ParsedScheme | null = null;
  /** The last finished fund. Its price and cost can stand on the lines below its closing balance. */
  let closed: ParsedScheme | null = null;

  /** A fund whose closing line never came is kept with a problem, so that it is never left out silently. */
  const giveUp = () => {
    if (current) schemes.push({ ...current, problem: 'The closing balance of this fund could not be read.' });
    current = null;
  };

  for (const row of rows) {
    // The description of a transaction can mention a folio too.
    const newFolio: RegExpExecArray | null = current && ENTRY.test(row) ? null : FOLIO.exec(row);
    if (newFolio) {
      // Some statements repeat the folio at the top of a new page.
      if (current?.folio === newFolio[1]!.replace(/\s+/g, '')) continue;
      giveUp();
      closed = null;
      folio = newFolio[1]!.replace(/\s+/g, '');
      header = [];
      continue;
    }
    const opening = OPENING.exec(row);
    if (opening && folio) {
      giveUp();
      closed = null;
      current = {
        ...readHeader(header),
        folio,
        opening: units(opening[1]!) ?? 0,
        closing: 0,
        price: null,
        priceDate: null,
        cost: null,
        entries: [],
        problem: null,
      };
      header = [];
      continue;
    }
    if (!current) {
      if (closed && readFooter(closed, row)) continue;
      header.push(row);
      continue;
    }
    const closing = CLOSING.exec(row);
    if (closing) {
      current.closing = units(closing[1]!) ?? 0;
      readFooter(current, row);
      schemes.push(current);
      closed = current;
      current = null;
      continue;
    }
    const entry = ENTRY.exec(row);
    if (entry) {
      const read = readEntry(entry[1]!, entry[2]!);
      if (read) current.entries.push(read);
    } else if (current.entries.length > 0 && !/\d{3}|page|^cams|^date\b|^\(inr\)|^amount\b/i.test(row)) {
      // A long description continues on the next line.
      const last = current.entries.at(-1)!;
      last.text = `${last.text} ${row}`.slice(0, 200);
    }
  }
  giveUp();
  for (const scheme of schemes) if (!scheme.problem) check(scheme);
  if (schemes.length === 0) {
    throw new StatementError('No transactions were found. Ask for the detailed statement, not the summary.');
  }
  return { from, to, schemes };
}

/** Price and cost, on the line of the closing balance or below it. Says whether the row had any of them. */
function readFooter(scheme: ParsedScheme, row: string): boolean {
  const nav = NAV.exec(row);
  if (nav) {
    scheme.price = units(nav[2]!);
    scheme.priceDate = parseDate(nav[1]!, 'dmy');
  }
  const cost = COST.exec(row);
  if (cost) scheme.cost = parseFixed(cost[1]!, 2);
  return nav !== null || cost !== null || /^(market value|valuation) on\b/i.test(row);
}

/** Whether the last digit of an ISIN fits the others, so that two pieces are only joined when they belong together. */
function isIsin(text: string): boolean {
  if (!/^INF[A-Z0-9]{8}\d$/.test(text)) return false;
  const digits = [...text].map(letter => parseInt(letter, 36)).join('');
  const sum = [...digits].reverse().reduce((total, digit, index) => {
    const value = Number(digit) * (index % 2 === 1 ? 2 : 1);
    return total + (value > 9 ? value - 9 : value);
  }, 0);
  return sum % 10 === 0;
}

function readHeader(lines: string[]): Pick<ParsedScheme, 'name' | 'isin'> {
  const coded = lines.findLastIndex(line => CODE.test(line) && !/^ARN/.test(line));
  // The holder's name stands above the fund, and must not become a part of its name.
  const start = coded === -1 ? lines.findIndex(line => /isin\s*:|registrar\s*:|advisor\s*:/i.test(line)) : coded;
  const text = lines
    .slice(Math.max(0, start))
    .join(' ')
    .replace(BROKEN_ISIN, (whole, first: string, registrar: string | undefined, rest: string) =>
      isIsin(first + rest) ? `ISIN: ${first}${rest}${registrar ?? ''} ` : whole
    );
  const name = text
    .replace(CODE, '')
    // It can stand in the middle of a name, before "- Payout".
    .replace(/[\s-]*isin\s*:\s*INF[A-Z0-9]{9}/gi, '')
    .replace(/registrar\s*:.*?(cams|kfintech|kfin|karvy)/gi, '')
    .split(/\(\s*advisor|-?\s*isin\s*:?|nominee\s*1/i)[0]!
    .replace(/\((non[- ]?demat|demat)\)/gi, '')
    .replace(/\s+/g, ' ')
    .replace(/[\s-]+$/, '')
    .trim();
  return { name: name.slice(0, 200) || 'Unknown fund', isin: ISIN.exec(text)?.[1] ?? null };
}

function readEntry(dateText: string, rest: string): CasEntry | null {
  const date = parseDate(dateText, 'dmy');
  if (!date) return null;
  const words = rest.split(' ');
  const numbers: string[] = [];
  while (words.length > 0 && numbers.length < 4 && NUMBER.test(words.at(-1)!)) numbers.unshift(words.pop()!);
  const text = words.join(' ').replace(/\*/g, '').replace(/\s+/g, ' ').trim().slice(0, 200) || 'No description';

  let [amount, count, price, balance]: (string | undefined)[] = [];
  if (numbers.length === 4) [amount, count, price, balance] = numbers;
  // Units alone are the balance, beside a note such as a change of holder. Nothing was paid or moved.
  else if (numbers.length === 1 && decimals(numbers[0]!) > 2) return null;
  else if (numbers.length === 1) [amount] = numbers;
  else if (numbers.length === 2) [count, balance] = numbers;
  // Money has 2 decimals and units have 3 or more, which tells the two layouts apart.
  else if (numbers.length === 3 && decimals(numbers[0]!) > 2) [count, price, balance] = numbers;
  else if (numbers.length === 3) [amount, count, balance] = numbers;
  else return null;

  const read = {
    date,
    text,
    amount: amount ? parseFixed(amount, 2) : null,
    units: count ? units(count) : null,
    price: price ? units(price) : null,
    balance: balance ? units(balance) : null,
  };
  return { ...read, type: classify(text, read.units, read.amount) };
}

function classify(text: string, count: Units | null, amount: Paise | null): HoldingEntryType {
  if (!count) return /idcw|dividend|\bdiv\b/i.test(text) ? 'payout' : 'charge';
  if (/revers|reject|dishono|not received/i.test(text)) return 'reversal';
  if (count < 0) return /switch|\bs ?t ?p\b|systematic transfer/i.test(text) ? 'switch_out' : 'sell';
  if (/reinvest/i.test(text)) return 'reinvest';
  // KFintech writes "S T P".
  if (/switch|\bs ?t ?p\b|systematic transfer/i.test(text)) return 'switch_in';
  if (!amount || /bonus/i.test(text)) return 'bonus';
  return /\bsip\b|systematic|instal/i.test(text) ? 'sip' : 'buy';
}

/** Follows the printed balance line by line, so a missing or misread line is always noticed. */
function check(scheme: ParsedScheme): void {
  let balance = scheme.opening;
  for (const entry of scheme.entries) {
    if (entry.units === null) continue;
    const fits = (count: Units) => entry.balance !== null && Math.abs(balance + count - entry.balance) <= TOLERANCE;
    if (!fits(entry.units)) {
      // Some registrars print a reversal without brackets.
      if (!fits(-entry.units)) {
        scheme.problem = `The units do not add up on ${entry.date}. The statement may be incomplete.`;
        return;
      }
      entry.units = -entry.units;
      if (entry.amount !== null) entry.amount = -entry.amount;
      entry.type = classify(entry.text, entry.units, entry.amount);
    }
    // The printed balance is rounded the same way each time, so it is the safer one to go on from.
    entry.units = entry.balance! - balance;
    balance = entry.balance!;
  }
  if (Math.abs(balance - scheme.closing) > TOLERANCE)
    scheme.problem = 'The units do not add up to the closing balance.';
  else if (!scheme.isin) scheme.problem = 'The fund has no ISIN in this statement, so it cannot be recognised.';
  else if (!scheme.price && scheme.closing > 0) scheme.problem = 'The statement has no price for this fund.';
}
