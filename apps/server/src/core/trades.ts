import type { Day, Paise, Price, TradeMapping, Units } from '@financetracker/contract';
import { guessDateOrder, parseDate, StatementError } from '@/core/statement';
import { valueOf } from '@/core/units';

/** One purchase or sale from a broker's file. */
export interface Trade {
  date: Day;
  type: 'buy' | 'sell';
  units: Units;
  price: Price;
  /** What was paid or received in total, with charges when the file has them. */
  amount: Paise;
  /** The exchange's own number for the trade, when the file has it. */
  tradeId: string | null;
}

export interface TradedStock {
  /** Identifies the stock between the preview and the import of one file. */
  key: string;
  symbol: string;
  /** The one of its newest trade. */
  isin: string | null;
  trades: Trade[];
}

const NAMES = {
  date: /^(trade|order|execution|exec|txn|transaction|contract)?\s*(date|dt)\b|execution (date|time)/i,
  symbol: /symbol|scrip|stock|security|instrument|company|^name$/i,
  isin: /\bisin\b/i,
  side: /(trade|transaction|txn|order) type|buy\s*(\/|or)?\s*sell|^side$|^type$|^action$|^b\s*\/\s*s$/i,
  quantity: /\bqty\b|quantity|\bshares\b|^units$/i,
  price: /price|\brate\b/i,
  amount: /value|amount|consideration/i,
  charges: /brokerage|charges|\bfees?\b/i,
  tradeId: /trade (id|no|num|number)\b/i,
  segment: /^segment$/i,
  status: /status/i,
};
/** Larger numbers are a wrong column, not a trade. */
export const MAX_AMOUNT = 1e14;

const headings = (line: string[]) => line.map(cell => cell.replace(/[_.]+/g, ' ').replace(/\s+/g, ' ').trim());

/** A first guess at the columns, which the person can correct. */
export function guessTradeMapping(lines: string[][]): TradeMapping {
  const headerLine = lines.slice(0, 60).findIndex(line => {
    const names = headings(line);
    const has = (pattern: RegExp) => names.some(name => name.length < 60 && pattern.test(name));
    return has(NAMES.date) && has(NAMES.quantity) && (has(NAMES.price) || has(NAMES.amount));
  });
  if (headerLine === -1) {
    throw new StatementError(
      'No line with column names was found. The file needs a date, a stock, a quantity and a price for each trade.'
    );
  }
  const names = headings(lines[headerLine]!);
  const used = new Set<number>();
  const find = (pattern: RegExp) => {
    const index = names.findIndex((name, column) => !used.has(column) && pattern.test(name));
    if (index === -1) return null;
    used.add(index);
    return index;
  };
  const date = find(NAMES.date)!;
  // Narrow names come first, so that "Trade ID" is not taken for a trade type, or "ISIN" for a stock.
  const isin = find(NAMES.isin);
  const tradeId = find(NAMES.tradeId);
  const side = find(NAMES.side);
  const quantity = find(NAMES.quantity)!;
  const price = find(NAMES.price);
  const charges = find(NAMES.charges);
  const amount = find(NAMES.amount);
  const symbol = find(/symbol/i) ?? find(NAMES.symbol) ?? isin ?? 0;
  return {
    headerLine,
    date,
    dateOrder: guessDateOrder(lines.slice(headerLine + 1).map(cells => cells[date] ?? '')),
    symbol,
    isin,
    side,
    quantity,
    price,
    amount,
    charges,
    tradeId,
  };
}

/** Reads a number into whole steps. Brokers print average prices with many decimals, so this one rounds. */
function readNumber(text: string, steps: number): number | null {
  const clean = text.replace(/₹|rs\.?|inr|[,\s']/gi, '');
  if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(clean)) return null;
  const value = Math.round(Number(clean) * steps);
  return Number.isSafeInteger(value) ? value : null;
}

/** The same share is written as INFY, INFY-EQ or INFY.NS, depending on the broker. */
export const cleanSymbol = (text: string) =>
  text
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/(-(EQ|BE|BZ)|\.(NS|BO))$/, '')
    .slice(0, 100);

const isIsin = (text: string) => /^IN[A-Z0-9]{9}\d$/.test(text);

export function readTrades(lines: string[][], mapping: TradeMapping): { stocks: TradedStock[]; leftOut: number } {
  const names = headings(lines[mapping.headerLine] ?? []);
  const segment = names.findIndex(name => NAMES.segment.test(name));
  const status = names.findIndex(name => NAMES.status.test(name));
  const stocks: TradedStock[] = [];
  const isins = new Map<string, TradedStock>();
  let leftOut = 0;

  for (const cells of lines.slice(mapping.headerLine + 1)) {
    if (cells.every(cell => cell === '')) continue;
    const cell = (column: number | null) => (column === null || column === -1 ? '' : (cells[column] ?? '').trim());
    // Futures, options and orders that never happened are not shares someone holds.
    const isOther = /^(fo|f&o|fno|nfo|bfo|cds|com|mcx|futures|options|currency|commodity)\b/i.test(cell(segment));
    const isDead = /reject|cancel|fail|pending|open/i.test(cell(status));
    const trade = isOther || isDead ? null : readTrade(cell, mapping);
    const isinText = cell(mapping.isin).toUpperCase();
    const isin = isIsin(isinText) ? isinText : null;
    const symbol = cleanSymbol(cell(mapping.symbol));
    if (!trade || !(symbol || isin)) {
      leftOut++;
      continue;
    }
    // A split gives a share a new ISIN, and a new name keeps the old one. Either is enough to recognise it.
    let stock = (isin && isins.get(isin)) || stocks.find(item => symbol && item.symbol === symbol);
    if (!stock) {
      stock = { key: isin ?? symbol, symbol: symbol || isin!, isin, trades: [] };
      stocks.push(stock);
    }
    if (isin) {
      isins.set(isin, stock);
      if (!stock.isin || stock.trades.every(item => item.date <= trade.date)) stock.isin = isin;
    }
    stock.trades.push(trade);
  }
  return { stocks: stocks.sort((a, b) => a.symbol.localeCompare(b.symbol)), leftOut };
}

function readTrade(cell: (column: number | null) => string, mapping: TradeMapping): Trade | null {
  const date = parseDate(cell(mapping.date), mapping.dateOrder);
  const quantity = readNumber(cell(mapping.quantity), 10_000);
  if (!date || !quantity) return null;
  const side = cell(mapping.side);
  let type: Trade['type'];
  if (mapping.side === null) type = quantity < 0 ? 'sell' : 'buy';
  else if (/^(b|buy|bought|purchase|p)\b/i.test(side)) type = 'buy';
  else if (/^(s|sell|sold|sale)\b/i.test(side)) type = 'sell';
  else return null;

  const units = Math.abs(quantity);
  const printed = Math.abs(readNumber(cell(mapping.amount), 100) ?? 0);
  const price = Math.abs(readNumber(cell(mapping.price), 10_000) ?? 0) || Math.round((printed * 1_000_000) / units);
  const value = printed || valueOf(units, price);
  const charges = Math.abs(readNumber(cell(mapping.charges), 100) ?? 0);
  const amount = type === 'buy' ? value + charges : value - charges;
  if (!price || amount <= 0 || value > MAX_AMOUNT || amount > MAX_AMOUNT) return null;
  return { date, type, units, price, amount, tradeId: cell(mapping.tradeId) || null };
}
