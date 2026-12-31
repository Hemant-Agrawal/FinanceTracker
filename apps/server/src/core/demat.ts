import type { Day, Paise, Price, Units } from '@richebutler/contract';
import type { ParsedCas } from '@/core/cas';
import { addDays } from '@/core/schedule';
import { parseDate, StatementError } from '@/core/statement';
import { parseFixed } from '@/core/units';

// The Consolidated Account Statement that NSDL and CDSL send each month. It lists what someone holds on one day, in
// demat accounts and in fund folios, but not what was paid for it.

export interface DematHolding {
  isin: string;
  name: string;
  /** As NSDL prints it. CDSL has only the name. */
  symbol: string | null;
  units: Units;
  price: Price;
  value: Paise;
}

export interface Folio extends DematHolding {
  folio: string;
  cost: Paise | null;
}

export interface ParsedDemat {
  date: Day;
  /** One for each demat account, by the last four characters of its number. */
  demats: { ending: string; holdings: DematHolding[] }[];
  folios: Folio[];
  /** Securities whose numbers do not add up or could not be read. */
  unread: { isin: string; name: string }[];
}

/** First line of what the browser sends for this kind of statement, with the day it is about. */
const TITLE = /^DEMAT CAS AS ON (\S+)$/;
const ACCOUNT = /^DEMAT ACCOUNT (\w{4})$/;
const ISIN = /\b(IN[A-Z0-9]{9}\d)\b/;
/** CDSL prints less than one unit as ".196". */
const NUMBER = /^\(?-?(\d[\d,]*(\.\d+)?|\.\d+)\)?%?$/;
const FOLIO = /^\d{5,16}(\/\d{1,3})?$/;

export const isDematCas = (rows: string[]) => TITLE.test(rows[0] ?? '');

interface Printed {
  text: string;
  value: number;
  decimals: number;
}

const printed = (text: string): Printed => {
  const clean = text.replace(/[(),%]/g, '');
  return { text, value: Number(clean), decimals: clean.split('.')[1]?.length ?? 0 };
};

/** Whether units times price make the value, as far as a rounded price allows. */
const fits = (units: Printed, price: Printed, value: Printed) =>
  Math.abs(units.value * price.value - value.value) <= units.value * 0.5 * 10 ** -price.decimals + 0.02;

/**
 * Finds units, price and value among the numbers of a row. Statements differ in what they print between them, such as
 * face value and pledged shares, so the sum decides which is which. Money has two decimals, which keeps lists of
 * movements out: 2.000 and 2.000 shares make 4.000 as well.
 */
function solve(numbers: Printed[]) {
  for (let last = numbers.length - 1; last >= 2; last--) {
    const value = numbers[last]!;
    if (value.value <= 0 || value.decimals !== 2) continue;
    // CDSL prints what a fund did cost between its price and its value.
    for (const at of [last - 1, last - 2]) {
      const price = numbers[at]!;
      if (price.value <= 0) continue;
      for (let first = at - 1; first >= 0; first--) {
        if (numbers[first]!.value > 0 && fits(numbers[first]!, price, value)) return { first, price: at, last };
      }
    }
  }
  return null;
}

export function parseDemat(rows: string[]): ParsedDemat {
  const day = TITLE.exec(rows[0] ?? '')?.[1];
  const date = day ? parseDate(day, 'dmy') : null;
  if (!date) throw new StatementError('The day of this statement could not be read.');
  const demats = new Map<string, Map<string, DematHolding>>();
  const folios = new Map<string, Folio>();
  const unread = new Map<string, string>();
  let ending = '';

  for (let at = 1; at < rows.length; at++) {
    const account = ACCOUNT.exec(rows[at]!);
    if (account) {
      ending = account[1]!;
      continue;
    }
    const isin = ISIN.exec(rows[at]!)?.[1];
    if (!isin) continue;
    let end = at + 1;
    while (end < rows.length && !ISIN.test(rows[end]!) && !ACCOUNT.test(rows[end]!)) end++;
    const block = rows.slice(at, end);
    const read = readBlock(isin, block);
    if (!read) {
      // Lists of movements name securities too, but never with a price and a value.
      unread.set(isin, unread.get(isin) ?? nameOf(isin, block));
      continue;
    }
    if (read.folio) folios.set(`${read.folio}|${isin}`, { ...read, folio: read.folio });
    else {
      const holdings = demats.get(ending) ?? new Map<string, DematHolding>();
      demats.set(ending, holdings);
      if (!holdings.has(isin)) holdings.set(isin, read);
    }
  }
  const known = new Set([
    ...[...demats.values()].flatMap(list => [...list.keys()]),
    ...[...folios.values()].map(item => item.isin),
  ]);
  if (known.size === 0) throw new StatementError('No shares or funds were found in this statement.');
  return {
    date,
    demats: [...demats].map(([key, holdings]) => ({ ending: key, holdings: [...holdings.values()] })),
    folios: [...folios.values()],
    unread: [...unread].filter(([isin]) => !known.has(isin)).map(([isin, name]) => ({ isin, name })),
  };
}

function readBlock(isin: string, block: string[]) {
  // Everything is usually on the first line. In narrow columns, the numbers continue on the next ones.
  for (let lines = 1; lines <= block.length; lines++) {
    // A long folio number is broken before its end, such as "910121125 82/0".
    const text = block.slice(0, lines).join(' ');
    const words = text.replace(/\b(\d{5,14}) (\d{1,4}\/\d{1,3})(?= )/, '$1$2').split(' ');
    const numbers = words.filter(word => NUMBER.test(word) || FOLIO.test(word)).map(printed);
    const found = solve(numbers);
    if (!found) continue;
    const units = numbers[found.first]!;
    const [price, value] = [numbers[found.price]!, numbers[found.last]!];
    const before = numbers.slice(0, found.first).map(item => item.text);
    const folio = isin.startsWith('INF') ? before.findLast(text => FOLIO.test(text)) : undefined;
    // What a folio cost stands between its units and today's price.
    const between = numbers.slice(found.first + 1, found.price);
    let cost = between.length >= 2 && fits(units, between[0]!, between[1]!) ? between[1]! : null;
    if (found.price < found.last - 1) cost = numbers[found.last - 1]!;
    const read = {
      units: parseFixed(units.text, 4),
      price: parseFixed(price.text, 4),
      value: parseFixed(value.text, 2),
    };
    if (!read.units || !read.price || !read.value) return null;
    return {
      isin,
      name: nameOf(isin, block),
      symbol: /\b([A-Z0-9][A-Z0-9&-]{0,19})\.(NSE|BSE)\b/.exec(block.join(' '))?.[1] ?? null,
      units: read.units,
      price: read.price,
      value: read.value,
      folio: folio ?? null,
      cost: cost && parseFixed(cost.text, 2),
    };
  }
  return null;
}

function nameOf(isin: string, block: string[]): string {
  const [before, after] = block[0]!.split(isin) as [string, string];
  // CDSL starts a row of funds with the name, and the fund's code before it.
  const isAfter = !/[a-z]{3}/i.test(before);
  const words = (isAfter ? after.replace(/^\s*@/, '') : before.replace(/^\s*[A-Z0-9-]+\s+-\s+/, '')).trim().split(' ');
  const end = words.findIndex(word => word === '--' || (NUMBER.test(word) && /[.,]|\d{5}/.test(word)));
  const first = (end === -1 ? words : words.slice(0, end)).join(' ');
  // A long name goes on below, on lines without numbers.
  const isTitle = /folio|account|transaction|mutual fund|total|summary|statement|page/i;
  const next = block.slice(1).findIndex(line => isTitle.test(line));
  const more = block
    .slice(1, next === -1 ? undefined : next + 1)
    .filter(line => !/\d/.test(line) && !/\.(NSE|BSE)\b/.test(line) && line.length < 60);
  const name = [first, ...more.slice(0, 2)]
    .join(' ')
    .replace(/#.*$|\b(EQUITY SHARES?|FULLY PAID|EQ)\b.*$/i, '')
    .replace(/[\s-]+$/, '')
    .trim();
  return name.slice(0, 200) || isin;
}

/** The fund folios of a demat CAS, as a statement without any movements. */
export function foliosOf(rows: string[]): ParsedCas {
  const { date, folios } = parseDemat(rows);
  if (folios.length === 0) throw new StatementError('This statement has no fund folios.');
  return {
    // The units were there on that day, so they are booked on it.
    from: addDays(date, 1),
    to: date,
    schemes: folios.map(({ folio, name, isin, units, price, cost }) => ({
      folio,
      name,
      isin,
      opening: units,
      closing: units,
      price,
      priceDate: date,
      cost,
      entries: [],
      problem: null,
    })),
  };
}
