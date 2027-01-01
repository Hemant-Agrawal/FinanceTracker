import type { Day, Paise } from '@richebutler/contract';
import { dayOf, endingOf, NOT_A_PAYMENT, plainText } from '@/core/bank-message';
import { parseAmount } from '@/core/statement';

// Many banks print what is left in the account at the end of a message. When in doubt this says nothing: a wrong
// balance would send someone looking for a payment that is not missing.

export interface PrintedBalance {
  date: Day;
  /** Below zero when overdrawn. */
  balance: Paise;
  /** Last digits of the account. */
  ending: string;
}

/** On a credit card, "Avl bal" is what may still be spent. */
const CARD = /(?<!debit )\bcard\b/i;
/** What an account should hold, not what it does. */
const WANTED = /\b(min(imum)?|average|avg|maintain|below|low|insufficient)\b/i;
const AMOUNT = String.raw`(-?[\d,]+(?:\.\d{1,2})?(?:\s?(?:cr|dr)\b)?)(?![\d,]|\.\d)`;
/** The currency can stand after "in A/c XX1234 as of 26-12-26 is", but not in the next sentence. */
const PRINTED = new RegExp(
  String.raw`(total |clear |ledger )?(?:\b|avl|avbl|avail|available)bal(?:ance)?\b` +
    String.raw`(?:(?:(?!\.\s|\bbal|\b(?:debited|credited|spent|sent|paid)\b)[^₹;]){0,60}?(?:\brs\.?|\binr\.?|₹)\s*:?\s*|\s*:?\s*(?:is\s+)?(?=-?[\d,]+\.\d{2}))` +
    AMOUNT,
  'gi'
);

/** `today` is used when the message has no date, or one that cannot be right. */
export function readBalance(text: string, today: Day): PrintedBalance | null {
  const clean = plainText(text);
  if (clean.length < 15 || clean.length > 1000) return null;
  if (NOT_A_PAYMENT.test(clean) || CARD.test(clean) || WANTED.test(clean)) return null;
  const ending = endingOf(clean);
  if (!ending) return null;
  const found = [...clean.matchAll(PRINTED)].map(match => ({
    isTotal: match[1] !== undefined,
    paise: parseAmount(match[2]!.replace(/\s/g, ''))?.paise,
  }));
  // What is available leaves out money on hold, which is still in the account.
  const totals = found.filter(item => item.isTotal);
  const amounts = new Set((totals.length > 0 ? totals : found).map(item => item.paise));
  const [balance] = amounts;
  if (amounts.size !== 1 || balance === undefined) return null;
  return { date: dayOf(clean, today), balance, ending };
}
