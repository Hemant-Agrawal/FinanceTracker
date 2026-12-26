import type { AssetKind, Paise } from '@financetracker/contract';

export const ASSET_KIND_NAMES = [
  'fd',
  'rd',
  'bonds',
  'ppf',
  'epf',
  'nps',
  'property',
  'gold',
  'vehicle',
  'insurance',
  'crypto',
  'foreign',
  'lent',
  'other',
  'home_loan',
  'car_loan',
  'personal_loan',
  'education_loan',
  'gold_loan',
  'other_loan',
] as const satisfies readonly AssetKind[];

export const LOAN_KINDS = ASSET_KIND_NAMES.filter(kind => kind.endsWith('_loan'));

/** Money that is owed. Its typed value is what is still to be paid, and counts against net worth. */
export const isLoan = (kind: string) => kind.endsWith('_loan');

const MAX_MONTHS = 600;

/**
 * How many more monthly payments a loan needs, at its yearly rate. Empty when something is not known, or when the
 * payment does not even cover the interest. `rate` is in hundredths of a percent, so 850 is 8.5%.
 */
export function monthsLeft(owed: Paise, rate: number | null, monthly: Paise | null): number | null {
  if (owed <= 0 || !monthly || rate === null) return null;
  const interest = rate / 10_000 / 12;
  let left = owed;
  for (let month = 1; month <= MAX_MONTHS; month++) {
    left += left * interest - monthly;
    // Lenders add a small rest to the last payment.
    if (left <= monthly / 100) return month;
    if (left >= owed) return null;
  }
  return null;
}
