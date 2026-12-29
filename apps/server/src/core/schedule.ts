import type { Day, Frequency } from '@richebutler/contract';

const MONTHS: Partial<Record<Frequency, number>> = { monthly: 1, quarterly: 3, half_yearly: 6, yearly: 12 };

/** Calendar days are counted in UTC, where every day has 24 hours. No timezone is involved. */
const parse = (day: Day) => new Date(`${day}T00:00:00Z`);
const format = (date: Date): Day => date.toISOString().slice(0, 10);

export function addDays(day: Day, days: number): Day {
  const date = parse(day);
  date.setUTCDate(date.getUTCDate() + days);
  return format(date);
}

export function daysBetween(from: Day, to: Day): number {
  return (parse(to).getTime() - parse(from).getTime()) / 86_400_000;
}

export function endOfMonth(day: Day): Day {
  const date = parse(day);
  return format(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)));
}

/** Months later on the same date, or on the last day of a month that is too short. */
export function addMonths(day: Day, months: number): Day {
  const date = parse(day);
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months + 1, 0));
  last.setUTCDate(Math.min(date.getUTCDate(), last.getUTCDate()));
  return format(last);
}

/** How many months after the month of `from` the month of `to` is. */
export function monthsBetween(from: Day, to: Day): number {
  const count = (day: Day) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7));
  return count(to) - count(from);
}

/** The date `step` periods after the start. Empty when a one-time payment is over or the end date has passed. */
export function occurrence(start: Day, frequency: Frequency, step: number, end: Day | null): Day | null {
  if (frequency === 'once' && step > 0) return null;
  const months = MONTHS[frequency];
  const day = months ? addMonths(start, months * step) : addDays(start, 7 * step);
  return end && day > end ? null : day;
}

/** The calendar day and hour it is right now in a timezone. */
export function localTime(now: Date, timezone: string): { day: Day; hour: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const part = (type: string) => parts.find(item => item.type === type)!.value;
  return { day: `${part('year')}-${part('month')}-${part('day')}`, hour: Number(part('hour')) };
}

export function isTimezone(name: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: name });
    return true;
  } catch {
    return false;
  }
}
