import type { Day, Paise, Price, TaxEstimate, TaxKind, TaxPart } from '@richebutler/contract';
import type { Lot } from '@/core/returns';
import { addDays, addMonths } from '@/core/schedule';
import { valueOf } from '@/core/units';

// Capital gains in India, as they are since 23 July 2024 and were kept for the financial year 2026-27. Rates are in
// hundredths of a percent. Units bought before February 2018 can cost less tax than this says, and surcharge is left out.

const SHORT = 2000;
const LONG = 1250;
/** Long-term gains on shares and equity funds that are free in one financial year, over everything someone sells. */
const FREE: Paise = 1_25_000_00;
const CESS = 1.04;
/** Debt funds bought from this day on are always taxed like income. */
const DEBT_CHANGED: Day = '2023-04-01';

export interface TaxInput {
  kind: TaxKind;
  /** The person's own income tax rate, for debt funds. */
  incomeRate: number;
  /** What was already used of the free part in this financial year. */
  used: Paise;
  /** Only so much is sold. Everything when left out. */
  amount?: Paise;
}

const longFrom = (lot: Lot) => addDays(addMonths(lot.date, 12), 1);
const isLong = (lot: Lot, kind: TaxKind, day: Day) =>
  kind === 'equity' ? longFrom(lot) <= day : lot.date < DEBT_CHANGED;

function taxOn(short: Paise, long: Paise, { kind, incomeRate, used }: TaxInput) {
  // A short-term loss lowers long-term gains too. A long-term loss does not lower short-term ones.
  const rest = Math.max(0, long + Math.min(0, short));
  const exempt = kind === 'equity' ? Math.min(rest, Math.max(0, FREE - used)) : 0;
  const shortRate = kind === 'equity' ? SHORT : incomeRate;
  const tax = Math.round(((Math.max(0, short) * shortRate + (rest - exempt) * LONG) / 10_000) * CESS);
  return { shortRate, exempt, tax };
}

export function estimateTax(lots: Lot[], price: Price, today: Day, input: TaxInput): TaxEstimate {
  const { kind } = input;
  const part = (): TaxPart => ({ units: 0, cost: 0, value: 0, gain: 0 });
  const [short, long] = [part(), part()];
  let open = input.amount ?? Infinity;
  const sold: Lot[] = [];
  for (const lot of lots) {
    if (open <= 0) break;
    const whole = valueOf(lot.units, price);
    const share = whole <= open || whole === 0 ? 1 : open / whole;
    const units = Math.round(lot.units * share);
    const value = share === 1 ? whole : Math.round(open);
    const cost = Math.round(lot.cost * share);
    const target = isLong(lot, kind, today) ? long : short;
    target.units += units;
    target.cost += cost;
    target.value += value;
    target.gain += value - cost;
    sold.push({ date: lot.date, units, cost });
    open -= value;
  }
  const { shortRate, exempt, tax } = taxOn(short.gain, long.gain, input);

  let next: TaxEstimate['next'] = null;
  const waiting = kind === 'equity' ? sold.filter(lot => !isLong(lot, kind, today)) : [];
  if (waiting.length > 0) {
    const date = longFrom(waiting[0]!);
    const turning = waiting.filter(lot => longFrom(lot) === date);
    const units = turning.reduce((sum, lot) => sum + lot.units, 0);
    const gain = valueOf(units, price) - turning.reduce((sum, lot) => sum + lot.cost, 0);
    next = { date, units, gain, saves: Math.max(0, tax - taxOn(short.gain - gain, long.gain + gain, input).tax) };
  }
  return { short, long, shortRate, longRate: LONG, exempt, tax, left: short.value + long.value - tax, next };
}
