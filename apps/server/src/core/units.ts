import type { Paise, Price, Units } from '@financetracker/contract';

/**
 * Reads a printed number such as "1,234.567" or "(100.000)" as a whole number with the given decimals. Works on the
 * text, so nothing is rounded. Brackets and a minus both mean below zero.
 */
export function parseFixed(text: string, decimals: number): number | null {
  const match = /^(\(|-)?([\d,]*)(?:\.(\d+))?\)?$/.exec(text.trim());
  if (!match || (!match[2] && !match[3])) return null;
  const fraction = match[3] ?? '';
  if (/[1-9]/.test(fraction.slice(decimals))) return null;
  const value = Number(
    `${(match[2] ?? '').replaceAll(',', '') || '0'}${fraction.slice(0, decimals).padEnd(decimals, '0')}`
  );
  if (!Number.isSafeInteger(value)) return null;
  return match[1] && value !== 0 ? -value : value;
}

/** Units times price, rounded to the nearest paisa. Uses big whole numbers, because the product can get very large. */
export function valueOf(units: Units, price: Price): Paise {
  const product = BigInt(units) * BigInt(price);
  const half = product < 0n ? -500_000n : 500_000n;
  return Number((product + half) / 1_000_000n);
}
