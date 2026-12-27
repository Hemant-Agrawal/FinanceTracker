import type { Day, Paise } from '@financetracker/contract';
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
const NOT_A_PAYMENT =
  /\b(otp|one[- ]time|password|verification code|will be (debited|deducted|charged|credited)|to be debited|is due|due (on|date|by)|total due|min(imum)? (amt|amount) due|overdue|reminder|request(ed|ing)?( money)?|collect request|declined|failed|unsuccessful|not (been )?(processed|successful)|insufficient|reversed due|pre-?approved|eligible|offer|apply now|win|cashback up ?to|statement (is|has been|for)|e-?mandate (is )?(registered|created)|autopay (is )?(set|registered))\b/i;
const MONEY = /(?:\brs\.?|\binr\.?|₹)\s*([\d,]+(?:\.\d{1,2})?)/gi;
/** What stands before an amount that is no payment. */
const BALANCE = /(bal(ance)?|limit|lmt|avl|avbl|available|outstanding)[^.\d]{0,25}$/i;
const OUT = /\b(debited|spent|sent|paid|withdrawn|withdrawal|purchase|deducted|charged|dr)\b/i;
const IN = /\b(credited|received|deposited|refund(ed)?|cr)\b/i;
const ENDING =
  /(?:\ba\/?c|\bacct|\baccount|\bcard)\b\.?\s*(?:no\.?|number|ending|ending with|ending in|:)?\s*[*xX.\-\s]{0,14}(\d{3,6})\b/i;
const DATE = /\b(\d{1,2}[-/. ]?(?:\d{1,2}|[a-z]{3})[-/. ]?\d{2,4})\b/gi;

/** Where the name of the other side ends. */
const END = String.raw`(?=\s+(?:on|dated|ref|refno|via|upi|using|from|avl|avbl|not|if|info|bal|thru)\b|\s*[.;(\n]|\s*,\s|\s+-|$)`;
/** What can follow "to" or "from" without being a name. */
const NOT_NAME = String.raw`(?!(?:a\/?c|acct|account|your|block|dispute|report|vpa|rs|inr|card)\b|rs\.?\d|₹)`;
const NAMES = {
  out: [
    /\b(?:to|at)\s+vpa\s+([\w.-]+@\w+)/i,
    new RegExp(String.raw`\b(?:at|towards|trf to|transfer to)\s+(.{2,60}?)${END}`, 'i'),
    new RegExp(String.raw`[;,]\s*([A-Za-z][\w &.']{2,50}?)\s+credited\b`, 'i'),
    new RegExp(String.raw`\bto\s+${NOT_NAME}(.{2,60}?)${END}`, 'i'),
    new RegExp(String.raw`\binfo:?\s*(.{2,60}?)${END}`, 'i'),
  ],
  in: [
    /\b(?:from|by)\s+vpa\s+([\w.-]+@\w+)/i,
    new RegExp(String.raw`\b(?:from|by)\s+${NOT_NAME}(.{2,60}?)${END}`, 'i'),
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

/** `today` is used when the message has no date, or one that cannot be right. */
export function readMessage(text: string, today: Day): BankMessage | null {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length < 15 || clean.length > 1000 || NOT_A_PAYMENT.test(clean)) return null;
  const money = [...clean.matchAll(MONEY)].find(match => !BALANCE.test(clean.slice(0, match.index)));
  const paise = money && parseAmount(money[1]!)?.paise;
  if (!paise || paise <= 0) return null;

  // "debited from yours and credited to theirs" is money out, so the first word counts.
  const [out, into] = [clean.search(OUT), clean.search(IN)];
  if (out === -1 && into === -1) return null;
  const isOut = into === -1 || (out !== -1 && out < into);

  const names = isOut ? NAMES.out : NAMES.in;
  let payee: string | null = null;
  for (const pattern of names) {
    const found = pattern.exec(clean)?.[1];
    payee = found ? nameOf(found) : null;
    if (payee) break;
  }
  if (!payee)
    payee = /\batm\b|cash withdrawal|withdrawn/i.test(clean) ? 'Cash withdrawal' : isOut ? 'Payment' : 'Money received';

  let date = today;
  for (const [, written] of clean.matchAll(DATE)) {
    const day = parseDate(written!, 'dmy');
    if (!day || day > addDays(today, 1) || day < addDays(today, -31)) continue;
    date = day;
    break;
  }
  return { date, amount: isOut ? -paise : paise, payee, ending: ENDING.exec(clean)?.[1]?.slice(-4) ?? null };
}
