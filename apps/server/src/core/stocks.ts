import type { Day, HoldingEntryType, Paise, Price, Units } from '@financetracker/contract';

/** What a stock's history is made of. Splits and bonuses only have a ratio, because the units depend on the day. */
export interface StockEntry {
  date: Day;
  position: number;
  type: HoldingEntryType;
  text: string;
  amount: Paise | null;
  units: Units | null;
  price: Price | null;
  /** Split: `ratioFrom` shares became `ratioTo`. Bonus: for every `ratioFrom` held, `ratioTo` more were given. */
  ratioFrom: number | null;
  ratioTo: number | null;
}

const WHOLE = 10_000;

/** A split counts before trades of its day, and purchases before sales, because the file may list them in any order. */
const rank = (entry: StockEntry) => (entry.ratioFrom ? 0 : entry.type === 'sell' ? 2 : 1);

export interface Replayed<T> {
  /** In order, with the units that each split or bonus really added. */
  entries: T[];
  units: Units;
  /** Set when more was sold than there was. */
  problem: string | null;
}

/**
 * Goes through the history day by day. Nothing is stored about the result, so a trade or split that is added later, but
 * happened earlier, is always counted correctly.
 */
export function replay<T extends StockEntry>(history: T[]): Replayed<T> {
  const ordered = [...history].sort(
    (a, b) => a.date.localeCompare(b.date) || rank(a) - rank(b) || a.position - b.position
  );
  let units = 0;
  let problem: string | null = null;
  const entries = ordered.map(entry => {
    let change = entry.units ?? 0;
    if (entry.ratioFrom && entry.ratioTo) {
      const { ratioFrom, ratioTo } = entry;
      // Part of a share is paid out in cash, so only whole ones are added.
      const whole = (value: number) => (units % WHOLE === 0 ? Math.floor(value / WHOLE) * WHOLE : Math.floor(value));
      const result = whole((units * ratioTo) / ratioFrom);
      change = entry.type === 'split' ? result - units : result;
    }
    units += change;
    if (units < 0 && !problem) {
      problem = `More was sold by ${entry.date} than was bought before. An earlier purchase, an IPO, a split or a bonus may be missing.`;
    }
    return { ...entry, units: entry.type === 'payout' ? null : change };
  });
  return { entries, units, problem };
}

/** A price from before a split, as it would be after it. */
export function adjustPrice(price: Price, date: Day, history: StockEntry[]): Price {
  const factor = history.reduce((product, { type, date: day, ratioFrom, ratioTo }) => {
    if (!ratioFrom || !ratioTo || day <= date) return product;
    return product * (type === 'split' ? ratioTo / ratioFrom : (ratioFrom + ratioTo) / ratioFrom);
  }, 1);
  return Math.round(price / factor);
}

/** The price of the last trade, used until there is a newer one. */
export function lastTraded(history: StockEntry[]): { price: Price; date: Day } | null {
  const trades = history.filter(entry => entry.price && (entry.type === 'buy' || entry.type === 'sell'));
  const last = trades.reduce<StockEntry | null>(
    (best, entry) => (!best || entry.date >= best.date ? entry : best),
    null
  );
  return last && { price: last.price!, date: last.date };
}
