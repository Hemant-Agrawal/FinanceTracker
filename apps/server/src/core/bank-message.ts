import type { Day, Paise } from '@richebutler/contract';
import { payeeOf } from '@/core/payee';
import { addDays } from '@/core/schedule';
import { parseAmount, parseDate } from '@/core/statement';

// Reads the text messages Indian banks send for each payment. Only patterns, no outside service. When in doubt it says
// nothing: a payment that is missing is noticed later, one that never happened is not.

export interface BankMessage {
  date: Day;
  /** Below zero for money out. */
  amount: Paise;
  payee: string;
  /** Last digits of the account or card. */
  ending: string | null;
}

/** Codes, offers, reminders and things that did not go through. */
export const NOT_A_PAYMENT =
  /\b(otp|one[- ]time|password|verification code|will be (debited|deducted|charged|credited)|to be debited|is due|due (on|date|by)|total due|min(imum)? (amt|amount) due|overdue|reminder|request(ed|ing)?( money)?|collect request|declined|failed|unsuccessful|not (been )?(processed|successful)|insufficient|reversed due|pre-?approved|eligible|offer|apply now|win|cashback up ?to|statement (is|has been|for)|e-?mandate (is )?(registered|created)|autopay (is )?(set|registered))\b/i;
const MONEY = /(?:\brs\.?|\binr\.?|₹)\s*:?\s*([\d,]+(?:\.\d{1,2})?)/gi;
/** SBI writes "debited by 305.0" for UPI, without a currency. */
const BARE_MONEY = /\b(?:debited|credited) by ([\d,]+\.\d{1,2})\b/i;
/** What stands before an amount that is no payment. */
const BALANCE = /(bal(ance)?|limit|lmt|avl|avbl|available|outstanding)[^.\d]{0,25}$/i;
const OUT =
  /\b(?:(?:debited|spent|sent|paid|withdrawn|withdrawal|purchase|deducted|charged|dr|debit by)\b|used for (?=rs|inr|₹))/i;
const IN = /\b(credited|received|deposited|refund(ed)?|cr|credit by)\b/i;
const ENDING =
  /(?:\ba\/?c(?=x|\b)|\bacct?\b|\baccount\b|\bcard\b|\bbank(?= [*x]+\d))\.?\s*(?:no\.?|number|ending|ending with|ending in|:)?\s*[*xX.\-\s]{0,14}(\d{3,6})\b/i;
/** Year first is how HDFC dates its cards. It has to be tried first, or its end is taken for a short date. */
const DATE = /\b(\d{4}[-:]\d{2}[-:]\d{2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}|\d{1,2}[-/. ]?[a-z]{3}[-/. ]?\d{2,4})\b/gi;
/** What follows is about calling the bank, with numbers that are no names. */
const HELP = /\b(?:if )?not (?:you|u|done)\b/i;

/** Where the name of the other side ends. */
const END = String.raw`(?=\s+(?:on|dated|ref|refno|via|upi|using|from|avl|avbl|not|if|info|bal|thru|umrn|umn)\b|\s*[.;(\n]|\s*,\s|\s+-|$)`;
/** What can follow "to" or "from" without being a name. */
const NOT_NAME = String.raw`(?!(?:a\/?c|acct|account|your|block|dispute|report|vpa|rs|inr|card|transfer|reversal)\b|rs\.?\d|₹)`;
/** Axis puts the way of paying, the reference and the name between slashes. */
const UPI_PATH = /\bupi\/p2[am]\/\d+\/([^/]{2,60}?)(?=\/|\s+-|$)/i;
const NAMES = {
  out: [
    UPI_PATH,
    /\b(?:to|at)\s+vpa\s+([\w.-]+@\w+)/i,
    new RegExp(String.raw`\b(?:at|towards|trf to|transfer to)\s+(.{2,60}?)${END}`, 'i'),
    new RegExp(String.raw`[;,]\s*([A-Za-z][\w &.']{2,50}?)\s+credited\b`, 'i'),
    new RegExp(String.raw`\bto\s+${NOT_NAME}(.{2,60}?)${END}`, 'i'),
    new RegExp(String.raw`\binfo:?\s*(.{2,60}?)${END}`, 'i'),
    // ICICI cards say "on" twice, first before the date. Axis cards have only the time before the name.
    new RegExp(String.raw`\bon\s+\d\S*\s+on\s+(.{2,60}?)${END}`, 'i'),
    /\d{2}:\d{2}:\d{2}(?:\s+IST)?\s+(.{2,60}?)(?=\s+avb?l\.?\s+(?:limit|lmt)\b)/i,
    /\bautopay for\s+(.{2,60}?)\s+of\b/i,
  ],
  in: [
    UPI_PATH,
    /\b(?:from|by)\s+vpa\s+([\w.-]+@\w+)/i,
    new RegExp(String.raw`\b(?:from|by)\s+${NOT_NAME}(.{2,60}?)${END}`, 'i'),
    new RegExp(String.raw`\bfor\s+((?:neft|rtgs|imps)\b.{2,100}?)${END}`, 'i'),
    new RegExp(String.raw`\binfo:?\s*(.{2,60}?)${END}`, 'i'),
  ],
};

/** A payment address such as swiggy.rzp@icici starts with a name, or with a phone number that says nothing. */
function nameOf(found: string): string | null {
  const [address, bank] = found.split('@');
  const text = bank === undefined ? found : address!.split(/[.\-_]/)[0]!;
  // Addresses are written small, and banks shout. Both become ordinary names.
  const name = payeeOf(text.replace(/\s+/g, ' ').trim().toUpperCase());
  return /\p{L}{2}/u.test(name) && !/^atm\b/i.test(name) ? name.slice(0, 80) : null;
}

/** What the patterns look at: one line, in ordinary letters. Some senders write in ones that only look like them. */
export const plainText = (text: string) => text.normalize('NFKC').replace(/\s+/g, ' ').trim();

export const endingOf = (clean: string) => ENDING.exec(clean)?.[1]?.slice(-4) ?? null;

export function dayOf(clean: string, today: Day): Day {
  for (const [, found] of clean.matchAll(DATE)) {
    // "26Dec26" and "2026:12:26" need the usual dashes.
    const day = parseDate(found!.replace(/^(\d{1,2})([a-z]{3})(\d+)$/i, '$1-$2-$3').replace(/:/g, '-'), 'dmy');
    if (!day || day > addDays(today, 1) || day < addDays(today, -31)) continue;
    return day;
  }
  return today;
}

/** `today` is used when the message has no date, or one that cannot be right. */
export function readMessage(text: string, today: Day): BankMessage | null {
  const clean = plainText(text);
  if (clean.length < 15 || clean.length > 1000 || NOT_A_PAYMENT.test(clean)) return null;
  const money = [...clean.matchAll(MONEY)].find(match => !BALANCE.test(clean.slice(0, match.index)));
  const written = money?.[1] ?? BARE_MONEY.exec(clean)?.[1];
  const paise = written && parseAmount(written)?.paise;
  if (!paise || paise <= 0) return null;

  // "debited from yours and credited to theirs" is money out, so the first word counts.
  const [out, into] = [clean.search(OUT), clean.search(IN)];
  if (out === -1 && into === -1) return null;
  const isOut = into === -1 || (out !== -1 && out < into);

  const names = isOut ? NAMES.out : NAMES.in;
  const told = clean.split(HELP)[0]!;
  let payee: string | null = null;
  for (const pattern of names) {
    const found = pattern.exec(told)?.[1];
    payee = found ? nameOf(found) : null;
    if (payee) break;
  }
  if (!payee)
    payee = /\batm\b|cash withdrawal|withdrawn/i.test(clean) ? 'Cash withdrawal' : isOut ? 'Payment' : 'Money received';

  return { date: dayOf(clean, today), amount: isOut ? -paise : paise, payee, ending: endingOf(clean) };
}
