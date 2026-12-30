import type { Day, LoanPlan, LoanStep, Paise, Prepayment, PrepaymentResult } from '@richebutler/contract';
import { addMonths, daysBetween } from '@/core/schedule';

// Loans in India are worked out with a monthly rest: each month the interest is a twelfth of the yearly rate on what is
// still owed, and the rest of the EMI makes the loan smaller. Rates are in hundredths of a percent, so 850 is 8.5%.

const MAX_MONTHS = 600;

export interface Loan {
  owed: Paise;
  rate: number;
  emi: Paise;
}

interface Extra {
  /** Paid at the start of a month, counted from 1, before its interest. */
  once: Paise;
  inMonth: number;
  /** Paid with every EMI from that month on. */
  monthly: Paise;
}

const NOTHING: Extra = { once: 0, inMonth: 1, monthly: 0 };

/** How a loan goes on until it is paid off. Empty when it would never end. */
export function payOff({ owed, rate, emi }: Loan, { once, inMonth, monthly }: Extra = NOTHING): LoanPlan | null {
  const part = rate / 10_000 / 12;
  if (owed * part >= emi && once === 0 && monthly === 0) return null;
  let left = owed;
  let interest = 0;
  for (let month = 1; month <= MAX_MONTHS; month++) {
    if (month === inMonth) left -= once;
    if (left <= 0) return { months: month - 1, interest: Math.round(interest) };
    interest += left * part;
    left += left * part - emi - (month >= inMonth ? monthly : 0);
    // Lenders add a small rest to the last payment.
    if (left <= emi / 100) return { months: month, interest: Math.round(interest) };
  }
  return null;
}

/** Every EMI that is still to come, and how much of it is interest. Empty when the loan would never end. */
export function stepsOf(loan: Loan, today: Day): LoanStep[] {
  const plan = payOff(loan);
  if (!plan) return [];
  const part = loan.rate / 10_000 / 12;
  let left = loan.owed;
  return Array.from({ length: plan.months }, (_, index) => {
    const interest = Math.round(left * part);
    // The last one takes whatever is left.
    const principal = index === plan.months - 1 ? left : Math.min(left, loan.emi - interest);
    left -= principal;
    return { date: addMonths(today, index + 1), interest, principal, left };
  });
}

/** The EMI that ends a loan in this many months. */
export function emiFor(owed: Paise, rate: number, months: number): Paise {
  const monthly = rate / 10_000 / 12;
  if (monthly === 0) return Math.ceil(owed / months);
  return Math.ceil((owed * monthly) / (1 - (1 + monthly) ** -months));
}

/**
 * What paying more would change. A single amount can come now or some months later. It either ends the loan sooner with
 * the same EMI, or keeps the end and makes the EMI smaller. A fee is taken off the saving.
 */
export function prepay(loan: Loan, { once, afterMonths, monthly, keep, feeRate }: Prepayment): PrepaymentResult | null {
  const now = payOff(loan);
  if (!now) return null;
  const fee = Math.round((once * feeRate) / 10_000);
  if (keep === 'emi') {
    const then = payOff(loan, { once, inMonth: afterMonths + 1, monthly });
    if (!then) return null;
    return {
      now,
      then,
      emi: loan.emi,
      fee,
      saved: now.interest - then.interest - fee,
      monthsSaved: now.months - then.months,
    };
  }
  // The same end with a smaller EMI, from the month after the payment on.
  const rate = loan.rate / 10_000 / 12;
  let left = loan.owed;
  let interest = 0;
  for (let month = 1; month <= afterMonths; month++) {
    interest += left * rate;
    left += left * rate - loan.emi;
  }
  left = Math.max(0, left - once);
  const months = now.months - afterMonths;
  if (left === 0 || months <= 0) {
    const then = { months: Math.min(now.months, afterMonths), interest: Math.round(interest) };
    return { now, then, emi: 0, fee, saved: now.interest - then.interest - fee, monthsSaved: now.months - then.months };
  }
  const emi = emiFor(left, loan.rate, months);
  const rest = payOff({ owed: left, rate: loan.rate, emi })!;
  const then = { months: afterMonths + rest.months, interest: Math.round(interest + rest.interest) };
  return { now, then, emi, fee, saved: now.interest - then.interest - fee, monthsSaved: 0 };
}

/** What a loan should come to on a later day, with interest for each day and the payments made in between. */
export function owedOn(owed: Paise, rate: number, from: Day, to: Day, payments: { date: Day; amount: Paise }[]): Paise {
  let left = owed;
  let day = from;
  const grow = (until: Day) => {
    left += left * (rate / 10_000) * (daysBetween(day, until) / 365);
    day = until;
  };
  for (const { date, amount } of [...payments].sort((a, b) => a.date.localeCompare(b.date))) {
    grow(date);
    left -= amount;
  }
  grow(to);
  return Math.round(left);
}

/** What a fixed deposit grows to. Banks add the interest every quarter. */
export function depositOn(value: Paise, rate: number, from: Day, to: Day): Paise {
  return Math.round(value * (1 + rate / 10_000 / 4) ** ((4 * daysBetween(from, to)) / 365));
}
