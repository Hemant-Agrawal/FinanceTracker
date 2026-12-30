import type { ForeignAmount, Minor, Paise, Rate } from '@richebutler/contract';
import { LOCALE, t } from '@/lib/i18n';

const LAKH = 1_00_000;
const CRORE = 1_00_00_000;

const whole = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

/** Formats an absolute amount with Indian grouping, showing paise only when there are any. */
export function formatMoney(amount: Paise): string {
  const abs = Math.abs(amount);
  const rupees = whole.format(Math.floor(abs / 100));
  const paise = abs % 100;
  return `₹${rupees}${paise ? `.${String(paise).padStart(2, '0')}` : ''}`;
}

/** Adds a sign for money in and out. Uses a true minus so digits stay aligned. */
export function formatSigned(amount: Paise): string {
  if (amount === 0) return formatMoney(0);
  return `${amount < 0 ? '−' : '+'}${formatMoney(amount)}`;
}

/** Shortens large totals to lakh and crore. Rounds down, so a total is never overstated. */
export function formatShort(amount: Paise): string {
  const rupees = Math.floor(Math.abs(amount) / 100);
  const sign = amount < 0 ? '−' : '';
  if (rupees >= CRORE)
    return t('{sign}₹{toFixed} crore', { sign, toFixed: (Math.floor(rupees / (CRORE / 100)) / 100).toFixed(2) });
  if (rupees >= LAKH)
    return t('{sign}₹{toFixed} lakh', { sign, toFixed: (Math.floor(rupees / (LAKH / 100)) / 100).toFixed(2) });
  return `${sign}₹${whole.format(rupees)}`;
}

/** Formats the size of an amount in another currency, with its own symbol and decimals only when there are any. */
export function formatForeign({ currency, decimals, amount }: ForeignAmount): string {
  const size = Math.abs(amount);
  const shown = size % 10 ** decimals ? decimals : 0;
  const options = { style: 'currency', currency, minimumFractionDigits: shown, maximumFractionDigits: shown } as const;
  return new Intl.NumberFormat('en', options).format(size / 10 ** decimals);
}

/** Such as $ or €. Currencies without a sign of their own show their letters. */
export const symbolOf = (currency: string): string =>
  new Intl.NumberFormat('en', { style: 'currency', currency }).formatToParts(0).find(part => part.type === 'currency')!
    .value;

/** Such as "US dollars", or "US dollar" for a single one. */
export function currencyName(currency: string, count = 2): string {
  if (currency === 'INR') return t('rupees');
  const options = { style: 'currency', currency, currencyDisplay: 'name' } as const;
  const parts = new Intl.NumberFormat(LOCALE, { ...options, maximumFractionDigits: 0 }).formatToParts(count);
  return parts.find(part => part.type === 'currency')!.value;
}

/** Reads a typed amount such as "1,25,000.50". Works on the text itself, so no rounding can creep in. */
export function parseMoney(text: string, decimals = 2): Minor | null {
  const match = /^(-?)(\d{1,10})(?:\.(\d+))?$/.exec(text.replace(/[₹,\s]/g, ''));
  const fraction = match?.[3] ?? '';
  if (!match || fraction.length > decimals) return null;
  const amount = Number(match[2]) * 10 ** decimals + Number(fraction.padEnd(decimals, '0'));
  return match[1] && amount ? -amount : amount;
}

/**
 * Puts the commas into an amount while it is typed: 1,25,000 for rupees and 125,000 for everything else. Works on the
 * text itself, so a point or zero that was just typed stays. Anything that is not an amount is left alone.
 */
export function groupMoney(text: string, currency = 'INR'): string {
  const match = /^([-+−]?)(\d*)(\.\d*)?$/.exec(text.replace(/[₹,\s]/g, ''));
  if (!match) return text;
  const [, sign, digits, fraction = ''] = match;
  const groups = currency === 'INR' ? /\B(?=(\d{2})*\d{3}$)/g : /\B(?=(\d{3})+$)/g;
  return `${sign}${digits!.replace(groups, ',')}${fraction}`;
}

const SIGNS = /([+\-−])/;
/** Whether something is added or taken off, and not only a sign in front. */
export const isSum = (text: string) => SIGNS.test(text.trim().slice(1));

/** The same for "1250 + 300", where each number gets its commas. */
export function groupSum(text: string, currency = 'INR'): string {
  const parts = text.replace(/\s/g, '').split(SIGNS);
  return parts.map(part => groupMoney(part, currency)).join('');
}

/** Reads "1,250 + 300 - 50" as one amount. A sign at the end waits for the next number, and changes nothing yet. */
export function sumMoney(text: string, decimals = 2): Minor | null {
  const parts = text
    .replace(/\s/g, '')
    .replace(/[+\-−]$/, '')
    .split(SIGNS);
  let total = parseMoney(parts[0]!, decimals);
  for (let index = 1; index < parts.length && total !== null; index += 2) {
    const next = parseMoney(parts[index + 1]!, decimals);
    total = next === null ? null : parts[index] === '+' ? total + next : total - next;
  }
  return total;
}

/** An amount as it is typed, for a field that already has one. */
export function typedMoney(amount: Minor, decimals = 2): string {
  const digits = String(Math.abs(amount)).padStart(decimals + 1, '0');
  const fraction = decimals ? digits.slice(-decimals) : '';
  const rest = whole.format(Number(digits.slice(0, digits.length - decimals)));
  return Number(fraction) ? `${rest}.${fraction}` : rest;
}

/** Reads what one unit of a currency costs in rupees, with up to 6 decimals. */
export function parseRate(text: string): Rate | null {
  const match = /^(\d{1,5})(?:\.(\d{1,6}))?$/.exec(text.replace(/[₹,\s]/g, ''));
  const rate = match ? Number(match[1]) * 1_000_000 + Number((match[2] ?? '').padEnd(6, '0')) : 0;
  return rate > 0 ? rate : null;
}

export const typedRate = (rate: Rate): string => String(rate / 1_000_000);

/** What a foreign amount is about worth, to show while typing. The server works out what is saved. */
export const roughly = (amount: Minor, decimals: number, rate: Rate): Paise =>
  Math.round((amount / 10 ** decimals) * (rate / 10_000));

/** What rupees are about worth in another currency, the other way round. */
export const inCurrency = (value: Paise, decimals: number, rate: Rate): Minor =>
  Math.round((value / 100 / (rate / 1_000_000)) * 10 ** decimals);

/** Reads a typed number with up to 4 decimals, such as a share price, as whole steps of 0.0001. */
export function parseFine(text: string): number | null {
  const match = /^(\d{1,8})(?:\.(\d{1,4}))?$/.exec(text.replace(/[₹,\s]/g, ''));
  return match ? Number(match[1]) * 10_000 + Number((match[2] ?? '').padEnd(4, '0')) : null;
}
