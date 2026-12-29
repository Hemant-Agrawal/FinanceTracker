import { createHash } from 'node:crypto';
import type { Day, Minor, Rate } from '@richebutler/contract';
import { decimalsOf, RUPEE } from '@/core/currency';
import { localTime } from '@/core/schedule';
import { parseCsv, parseDate, StatementError } from '@/core/statement';

// Reads the export of the app "Wallet by BudgetBakers": one row for each record, with its account and category. Money
// moved between two accounts is two rows, one for each side. The column names are the same in every language.

const NEEDED = ['account', 'category', 'currency', 'amount', 'type', 'date', 'transfer'] as const;
/** Only needed for old exports, which have no minus in front of spending. */
const SPENT = /^(expenses?|gastos?|ausgaben?|d[ée]penses?|spese|despesas?)$/i;
const EARNED = /^(income|ingresos?|einnahmen?|einkommen|revenus?|entrate|receitas?)$/i;
/** How far apart the two sides of an exchange may be, because Wallet rounds what each is worth. */
const TOLERANCE = 0.03;

export interface WalletRow {
  line: number;
  /** Which account of the file, by name and currency. */
  account: string;
  category: string;
  date: Day;
  /** With the time, which both sides of moved money share. */
  moment: string;
  /** In its own currency. Negative for money out. */
  amount: Minor;
  /** What it was worth in the main currency of Wallet, in hundredths. */
  mainAmount: Minor | null;
  description: string;
  /** Everything that was written about it, so nothing is lost. */
  note: string;
  isMoved: boolean;
  key: string;
}

export interface WalletMove {
  out: WalletRow;
  into: WalletRow;
}

export interface ParsedWallet {
  accounts: Map<string, { name: string; currency: string }>;
  /** Spent and received, and moved money without its other side. */
  rows: WalletRow[];
  moves: WalletMove[];
  /** The main currency of Wallet was the rupee, so the file says what each row was worth. */
  isRupeeBased: boolean;
  leftOut: number;
  labelled: number;
}

export const accountKey = (name: string, currency: string) => `${currency}:${name}`;

function amountOf(text: string, decimals: number): Minor | null {
  const match = /^([-+]?)(\d{1,12})(?:[.,](\d+))?$/.exec(text.replace(/[\s']/g, ''));
  if (!match) return null;
  // Rounded from the text, because Wallet may write more places than the currency has.
  const size = Math.round(Number(`${match[2]}.${match[3] ?? '0'}`) * 10 ** decimals);
  return match[1] === '-' && size !== 0 ? -size : size;
}

function dayOf(text: string, timezone: string): Day | null {
  // The web version writes the time in UTC, so an evening in India would land on the wrong day.
  if (/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(text)) {
    const moment = new Date(text);
    return Number.isNaN(moment.getTime()) ? null : localTime(moment, timezone).day;
  }
  return parseDate(text, 'ymd');
}

export function parseWallet(text: string, timezone: string): ParsedWallet {
  const [header = [], ...lines] = parseCsv(text);
  const names = header.map(name => name.toLowerCase());
  const missing = NEEDED.filter(name => !names.includes(name));
  if (missing.length > 0) {
    throw new StatementError(
      'This is not an export of Wallet by BudgetBakers. For a statement of your bank, use Import a statement.'
    );
  }
  const at = (cells: string[], name: string) => cells[names.indexOf(name)] ?? '';
  const isSigned = lines.some(cells => at(cells, 'amount').startsWith('-'));

  const accounts: ParsedWallet['accounts'] = new Map();
  const found: WalletRow[] = [];
  const seen = new Map<string, number>();
  let [leftOut, labelled] = [0, 0];
  lines.forEach((cells, index) => {
    if (cells.every(cell => cell === '')) return;
    const name = at(cells, 'account').slice(0, 80);
    const currency = at(cells, 'currency').toUpperCase();
    const moment = at(cells, 'date');
    const date = dayOf(moment, timezone);
    const decimals = /^[A-Z]{3}$/.test(currency) ? decimalsOf(currency) : null;
    let amount = decimals === null ? null : amountOf(at(cells, 'amount'), decimals);
    if (!name || !date || !amount) {
      leftOut++;
      return;
    }
    if (!isSigned) {
      const type = at(cells, 'type');
      if (SPENT.test(type)) amount = -amount;
      else if (!EARNED.test(type)) {
        throw new StatementError(
          `Line ${index + 2} does not say if money was spent or received. Set the language of Wallet to English, and export again.`
        );
      }
    }
    const [category, payee, note, labels] = ['category', 'payee', 'note', 'labels'].map(column => at(cells, column));
    if (labels) labelled++;
    const isMoved = /^(true|1)$/i.test(at(cells, 'transfer'));
    const words = [payee, note?.replace(/\s+/g, ' ')].filter(Boolean).join(', ');
    const account = accountKey(name, currency);
    accounts.set(account, { name, currency });

    // The same file, or a longer one, can be read again later without adding anything twice.
    const identity = [account, moment, amount, category, payee, note].join('|');
    const count = seen.get(identity) ?? 0;
    seen.set(identity, count + 1);
    found.push({
      line: index + 2,
      account,
      category: category!.slice(0, 80) || (isMoved ? 'Moved' : 'No category'),
      date,
      moment,
      amount,
      mainAmount: amountOf(at(cells, 'ref_currency_amount'), 2),
      description: (words || (isMoved ? 'Moved' : category) || 'No description').slice(0, 200),
      note: [payee, note, labels].filter(Boolean).join(' | ').slice(0, 1000),
      isMoved,
      key: createHash('sha256').update(`${identity}|${count}`).digest('base64url'),
    });
  });
  if (found.length === 0) throw new StatementError('There are no transactions in this file.');

  const inRupees = found.filter(row => row.account.startsWith(`${RUPEE}:`));
  const isRupeeBased =
    inRupees.length > 0 && inRupees.every(row => Math.abs(row.mainAmount ?? 0) === Math.abs(row.amount));
  const { moves, rest } = pairMoves(found.filter(row => row.isMoved));
  return {
    accounts,
    rows: [...found.filter(row => !row.isMoved), ...rest].sort((a, b) => a.line - b.line),
    moves,
    isRupeeBased,
    leftOut,
    labelled,
  };
}

/** Finds the two sides of moved money: written at the same moment, one out and one in, and worth the same. */
function pairMoves(rows: WalletRow[]): { moves: WalletMove[]; rest: WalletRow[] } {
  const currencyOf = (row: WalletRow) => row.account.slice(0, 3);
  const isSame = (out: WalletRow, into: WalletRow) => {
    if (out.account === into.account) return false;
    if (currencyOf(out) === currencyOf(into)) return out.amount === -into.amount;
    const [one, other] = [Math.abs(out.mainAmount ?? 0), Math.abs(into.mainAmount ?? 0)];
    return one > 0 && other > 0 && Math.abs(one - other) <= Math.max(one, other) * TOLERANCE;
  };
  const moves: WalletMove[] = [];
  const used = new Set<WalletRow>();
  const pair = (groupOf: (row: WalletRow) => string) => {
    for (const group of Map.groupBy(
      rows.filter(row => !used.has(row)),
      groupOf
    ).values()) {
      for (const out of group.filter(row => row.amount < 0)) {
        const into = group.find(row => row.amount > 0 && !used.has(row) && isSame(out, row));
        if (!into) continue;
        used.add(out).add(into);
        moves.push({ out, into });
      }
    }
  };
  pair(row => row.moment);
  // One side may have been corrected later, but then it is still the same day.
  pair(row => row.date);
  return { moves, rest: rows.filter(row => !used.has(row)) };
}

/** Rupees for one unit, times a million, from the newest row that says so. */
export function rateIn(rows: WalletRow[]): Rate | null {
  const newest = rows
    .filter(row => row.mainAmount)
    .reduce<WalletRow | null>((best, row) => (!best || row.date >= best.date ? row : best), null);
  if (!newest) return null;
  const decimals = decimalsOf(newest.account.slice(0, 3));
  const rate = Math.round((Math.abs(newest.mainAmount!) / 100 / (Math.abs(newest.amount) / 10 ** decimals)) * 1e6);
  return rate > 0 ? rate : null;
}

/** Which starting category fits one of Wallet's own. The first that matches wins. */
const FITTING: [RegExp, string][] = [
  [/grocer/i, 'Groceries'],
  [/restaurant|fast.?food|\bbar\b|caf[eé]|food/i, 'Eating out'],
  [/fuel/i, 'Fuel'],
  [/health|doctor|drug|chemist|wellness|medic/i, 'Health'],
  [/rent\b|mortgage|housing|maintenance, repairs|home|garden/i, 'Home'],
  [/energy|utilit|phone|internet|communication|insurance|postal|\btv\b/i, 'Bills'],
  [/transport|taxi|long distance|trip|travel|holiday|hotel|parking/i, 'Travel'],
  [/entertainment|hobb|sport|culture|book|software|game|free time|event/i, 'Fun'],
  [/shopping|clothes|shoes|jewel|electronic|gift|stationery|kids/i, 'Shopping'],
];
const FITTING_INCOME: [RegExp, string][] = [
  [/wage|salary|invoice/i, 'Salary'],
  [/interest|dividend/i, 'Interest'],
];

export const fittingCategory = (name: string, kind: 'expense' | 'income'): string | null =>
  (kind === 'income' ? FITTING_INCOME : FITTING).find(([pattern]) => pattern.test(name))?.[1] ?? null;
