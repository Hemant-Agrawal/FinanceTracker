import type { Day, HoldingEntryType, Paise, Units } from '@richebutler/contract';
import { daysBetween } from '@/core/schedule';

export interface ReturnEntry {
  date: Day;
  type: HoldingEntryType;
  text: string;
  amount: Paise | null;
  units: Units | null;
}

export interface Flow {
  date: Day;
  /** Negative for money put in, positive for money taken out. */
  amount: Paise;
}

/** Below this, a yearly figure says more about luck than about the fund. */
const MIN_DAYS = 90;

/**
 * What the units still held have cost. The oldest units are sold first, as Indian tax rules do. Shares bought and sold on
 * one day never reach the demat account, so a sale takes that day's purchases before anything older.
 */
export function remainingCost(entries: ReturnEntry[]): Paise | null {
  return lotsOf(entries)?.reduce((sum, lot) => sum + lot.cost, 0) ?? null;
}

export interface Lot {
  date: Day;
  units: Units;
  cost: Paise;
}

/** The units still held, by the day they were bought, the oldest first. */
export function lotsOf(entries: ReturnEntry[]): Lot[] | null {
  const lots: Lot[] = [];
  for (const { date, type, units, amount } of entries) {
    if (type === 'opening') return null;
    if (!units) continue;
    if (type === 'split') {
      // More or fewer units for the same money. Rounding goes to the last lot, so the total stays exact.
      const total = lots.reduce((sum, lot) => sum + lot.units, 0);
      let left = total + units;
      lots.forEach((lot, index) => {
        lot.units = index === lots.length - 1 ? left : Math.round((lot.units * (total + units)) / total);
        left -= lot.units;
      });
      continue;
    }
    if (units > 0) {
      lots.push({ date, units, cost: type === 'bonus' ? 0 : Math.abs(amount ?? 0) });
      continue;
    }
    let left = -units;
    while (left > 0 && lots.length > 0) {
      // A reversal takes back the latest purchase, not the oldest.
      const today = type === 'sell' ? lots.find(item => item.date === date) : undefined;
      const lot = type === 'reversal' ? lots.at(-1)! : (today ?? lots[0]!);
      const taken = Math.min(left, lot.units);
      lot.cost -= Math.round((lot.cost * taken) / lot.units);
      lot.units -= taken;
      left -= taken;
      if (lot.units === 0) lots.splice(lots.indexOf(lot), 1);
    }
  }
  return lots;
}

/** Money that really went in or came out. Reinvested payouts did neither. Empty when the history is not complete. */
export function flowsOf(entries: ReturnEntry[]): Flow[] | null {
  if (entries.some(entry => entry.type === 'opening')) return null;
  return entries.flatMap(({ date, type, text, amount, units }) => {
    if (!amount || type === 'reinvest' || type === 'bonus' || type === 'split') return [];
    const size = Math.abs(amount);
    if (type === 'payout') return [{ date, amount: size }];
    if (type === 'charge') return /stamp/i.test(text) ? [{ date, amount: -size }] : [];
    return [{ date, amount: units! > 0 ? -size : size }];
  });
}

/**
 * Yearly return in percent that explains all money going in and out (XIRR). Found by halving the range, which always
 * ends, unlike faster methods that can jump away.
 */
export function yearlyReturn(flows: Flow[], value: Paise, today: Day): number | null {
  const all = value > 0 ? [...flows, { date: today, amount: value }] : flows;
  if (!all.some(flow => flow.amount < 0) || !all.some(flow => flow.amount > 0)) return null;
  const first = all.reduce((earliest, flow) => (flow.date < earliest ? flow.date : earliest), all[0]!.date);
  const last = all.reduce((latest, flow) => (flow.date > latest ? flow.date : latest), all[0]!.date);
  if (daysBetween(first, last) < MIN_DAYS) return null;
  const years = all.map(flow => ({ amount: flow.amount, years: daysBetween(first, flow.date) / 365 }));
  const worth = (rate: number) => years.reduce((sum, flow) => sum + flow.amount / (1 + rate) ** flow.years, 0);
  let [low, high] = [-0.9999, 10];
  if (worth(low) > 0 === worth(high) > 0) return null;
  for (let i = 0; i < 100; i++) {
    const middle = (low + high) / 2;
    if (worth(middle) > 0 === worth(low) > 0) low = middle;
    else high = middle;
  }
  return Math.round(((low + high) / 2) * 10_000) / 100;
}
