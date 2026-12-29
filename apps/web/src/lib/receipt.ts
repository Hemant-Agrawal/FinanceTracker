import type { Day } from '@richebutler/contract';
import { textOf, type PdfLine } from '@/lib/pdf-rows';
import { readDay } from '@/lib/pdf-statement';

export interface Receipt {
  /** In rupees as it is typed, such as 1234.50. */
  amount: string | null;
  date: Day | null;
  shop: string | null;
}

const NUMBER =
  /(?<![\d.,/:-])-?\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?(?![\d/:-])|(?<![\d.,/:-])-?\d+(?:\.\d{1,2})?(?![\d/:-])/g;

/** Words beside the sum that was paid, the surest first. */
const PAID: RegExp[] = [
  /\b(grand\s*total|(total|net|bill|final)\s*(amount|amt|bill)?\.?\s*(payable|due|paid|to\s*pay)|net\s*(total|amount|amt|bill)|amount\s*(payable|paid|due)|(amount|total)\s*to\s*pay|you\s*pay|to\s*pay|balance\s*due|invoice\s*(total|value|amount))\b/i,
  /\b(total\s*(amount|amt|bill|fare|sale|rs|inr)|bill\s*(total|amount|amt)|total)\b/i,
  /\b(amount|amt|fare|sale|paid|cash|upi|card)\b/i,
];
/** Lines that have such a word but say something else. */
const NOT_PAID =
  /\b(sub[\s-]*total|total\s*(items?|qty|quantity|pcs|nos|savings?|discount|tax|gst|cgst|sgst|mrp|saved)|taxable|tax\s*(amount|amt)|gst\s*(amount|amt)|discount|sav(ed|ings?)|round(ed|ing)?(\s*off)?|change|tendered|received|given|refund|points?|mrp|before\s*tax|excl|advance|deposit|tip|per\s|rate|qty)\b/i;
/** Lines at the top that are not the name of the shop. */
const NOT_SHOP =
  /\b(tax\s*invoice|invoice|receipt|bill|memo|gst(in)?|fssai|original|duplicate|copy|welcome|thank|phone|ph|tel|mob(ile)?|www|email|date|time|table|order|token|cashier|customer|road|street|nagar|floor|near|opp|state|pin|cin|pan|dl\s*no|exp(iry)?|valid|total|amount|qty|rate)\b|@|\.com\b|^\W*\d/i;

const digits = (text: string) => Number(text.replace(/,/g, ''));

/** The numbers of a line that can be money, from left to right. */
function moneyIn(text: string): string[] {
  // As in Rs.450/-
  const plain = text.replace(/\b(rs|inr)\b\.?|₹|\/-/gi, ' ');
  const all = plain.match(NUMBER) ?? [];
  // Paise tell an amount from a count, such as "Total items 4".
  const exact = all.filter(item => /\.\d{1,2}$/.test(item));
  return (exact.length > 0 ? exact : all).filter(item => digits(item) > 0 && digits(item) < 1e7);
}

function findAmount(texts: string[]): string | null {
  for (const words of PAID) {
    const found: string[] = [];
    texts.forEach((text, index) => {
      if (!words.test(text) || NOT_PAID.test(text)) return;
      // Large print is sometimes set apart from its label, on the next line.
      const next = texts[index + 1] ?? '';
      const own = moneyIn(text.slice(text.search(words)));
      const below = /[a-z]{4,}/i.test(next) ? [] : moneyIn(next);
      const amount = own.at(-1) ?? below.at(-1);
      if (amount) found.push(amount);
    });
    // A total before tax stands above the one after it, and is smaller.
    if (found.length > 0) return found.reduce((most, item) => (digits(item) > digits(most) ? item : most));
  }
  return null;
}

/** Words beside a date often stick to it, as in "Date:14-12-26Time:18:22", so only digits may not follow or stand before. */
const DATES =
  /(?<!\d|\d[-/.])(\d{4}-\d{2}-\d{2}|\d{1,2}[-/.]\d{1,2}[-/.](?:20\d{2}|\d{2})|\d{1,2}[-/. ]?(?:st|nd|rd|th)?[-/. ]?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]{0,6}[-/.,]? ?'?(?:20\d{2}|\d{2})|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]{0,6} \d{1,2},? 20\d{2})(?!\d|[-/.]\d)/gi;

/** "6thNovember2026" and "30-Oct-2026" become the same kind of text. */
const spaced = (text: string) => text.replace(/^(\d{1,2})\W*(?:st|nd|rd|th)?\W*([a-z]{3,9})\W*(\d{2,4})$/i, '$1 $2 $3');

function findDate(texts: string[], today: Day): Day | null {
  const days = texts.flatMap(text =>
    // An expiry date or a licence is no day of buying.
    /\b(exp(iry)?|valid|mfg|due|licen[cs]e|since|return)\b/i.test(text)
      ? []
      : (text.match(DATES) ?? []).flatMap(item => readDay(spaced(item)) ?? [])
  );
  return days.find(day => day <= today) ?? null;
}

function findShop(texts: string[]): string | null {
  const name = texts
    .slice(0, 8)
    .map(text => text.replace(/^[^\p{L}\d]+|[^\p{L}\d).]+$/gu, ''))
    .find(text => (text.match(/\p{L}/gu)?.length ?? 0) >= 3 && !NOT_SHOP.test(text));
  if (!name) return null;
  const short = name.slice(0, 80);
  return short === short.toUpperCase()
    ? short.toLowerCase().replace(/(^|[\s.&(-])(\p{L})/gu, match => match.toUpperCase())
    : short;
}

/** Finds what a receipt says about the payment. Empty when there is no sum on it, because then it is no receipt. */
export function readReceipt(lines: PdfLine[], today: Day): Receipt | null {
  const texts = lines.map(textOf).filter(Boolean);
  const amount = findAmount(texts);
  if (amount === null) return null;
  return { amount: digits(amount).toFixed(2), date: findDate(texts, today), shop: findShop(texts) };
}
