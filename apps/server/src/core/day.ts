import type { Day } from '@richebutler/contract';
import { z } from 'zod';
import { CoreError } from '@/core/errors';
import { addDays } from '@/core/schedule';

const FIRST = '1900-01-01';
const LAST = '2199-12-31';

/** A real calendar day in a time people live in. A year such as 0206 or 20226 is always a typing mistake. */
export const day = z.iso
  .date('Use a date like 2026-12-25.')
  .refine(value => value >= FIRST && value <= LAST, 'Choose a year between 1900 and 2199.');

const fromNow = (days: number): Day => addDays(new Date().toISOString().slice(0, 10), days);

/** For what happened, or will soon. Someone may write down a payment of next month, but not one of 2062. */
export function refuseFarAhead(date: Day): void {
  if (date > fromNow(366)) {
    throw new CoreError('invalid', 'This date is more than a year ahead. Check the year.');
  }
}

/** For what is still to come. Every missed payment since then would be listed as late. */
export function refuseLongAgo(date: Day): void {
  if (date < fromNow(-3653)) {
    throw new CoreError('invalid', 'This date is more than 10 years ago. Check the year.');
  }
}

/** A date in the future would hide every price until then. One day of room, because it can be tomorrow elsewhere. */
export function refuseFuture(day: Day): void {
  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  if (day > tomorrow) throw new CoreError('invalid', 'This date is in the future.');
}
