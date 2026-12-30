import type { Day } from '@richebutler/contract';
import { LOCALE, t } from '@/lib/i18n';

const short = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short' });
const full = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' });
const long = new Intl.DateTimeFormat(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });

/** Reads a calendar day as local midnight, so it never slips to the day before. */
function toDate(day: Day): Date {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year!, month! - 1, date);
}

export function toDay(date: Date): Day {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const month = new Intl.DateTimeFormat(LOCALE, { month: 'long', year: 'numeric' });
/** `value` is a year and month, such as 2026-12. */
export const formatMonth = (value: string) => month.format(toDate(`${value}-01`));

const shortMonth = new Intl.DateTimeFormat(LOCALE, { month: 'short' });
export const formatShortMonth = (value: string) => shortMonth.format(toDate(`${value}-01`));

/** Monday first. */
export const WEEKDAYS = [t('Mon'), t('Tue'), t('Wed'), t('Thu'), t('Fri'), t('Sat'), t('Sun')];
export const weekdayOf = (day: Day) => (toDate(day).getDay() + 6) % 7;

/** For first days of a month, which every month has. */
export function addMonths(day: Day, months: number): Day {
  const date = toDate(day);
  return toDay(new Date(date.getFullYear(), date.getMonth() + months, 1));
}

export function addDays(day: Day, days: number): Day {
  const date = toDate(day);
  return toDay(new Date(date.getFullYear(), date.getMonth(), date.getDate() + days));
}

export const today = (): Day => toDay(new Date());
export const formatDay = (day: Day) => short.format(toDate(day));
export const formatFullDay = (day: Day) => full.format(toDate(day));
export const formatToday = () => long.format(new Date());

export function endOfMonth(day: Day): Day {
  const date = toDate(day);
  return toDay(new Date(date.getFullYear(), date.getMonth() + 1, 0));
}

const time = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium', timeStyle: 'short' });

/** For moments, such as when a backup ran. Calendar days use formatDay. */
export const formatTime = (moment: string) => time.format(new Date(moment));

export function daysBetween(from: Day, to: Day): number {
  // Rounded, because a day can be 23 or 25 hours long where clocks change.
  return Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000);
}

export function describeDue(due: Day): string {
  const days = daysBetween(today(), due);
  if (days < 0) return days === -1 ? t('1 day late') : t('{value} days late', { value: -days });
  if (days === 0) return t('Due today');
  if (days === 1) return t('Due tomorrow');
  return days <= 14 ? t('Due in {days} days', { days }) : t('Due {due}', { due: formatFullDay(due) });
}
