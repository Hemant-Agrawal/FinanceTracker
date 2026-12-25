import type { Paise } from '@financetracker/contract';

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
  if (rupees >= CRORE) return `${sign}₹${(Math.floor(rupees / (CRORE / 100)) / 100).toFixed(2)} crore`;
  if (rupees >= LAKH) return `${sign}₹${(Math.floor(rupees / (LAKH / 100)) / 100).toFixed(2)} lakh`;
  return `${sign}₹${whole.format(rupees)}`;
}

/** Reads a typed amount such as "1,25,000.50". Works on the text itself, so no rounding can creep in. */
export function parseMoney(text: string): Paise | null {
  const match = /^(-?)(\d{1,10})(?:\.(\d{1,2}))?$/.exec(text.replace(/[₹,\s]/g, ''));
  if (!match) return null;
  const paise = Number(match[2]) * 100 + Number((match[3] ?? '').padEnd(2, '0'));
  return match[1] && paise ? -paise : paise;
}

/** Reads a typed number with up to 4 decimals, such as a share price, as whole steps of 0.0001. */
export function parseFine(text: string): number | null {
  const match = /^(\d{1,8})(?:\.(\d{1,4}))?$/.exec(text.replace(/[₹,\s]/g, ''));
  return match ? Number(match[1]) * 10_000 + Number((match[2] ?? '').padEnd(4, '0')) : null;
}
