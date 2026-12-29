import type {
  CardGroup,
  CardLook,
  CardMeasure,
  CardQuery,
  CardSplit,
  DashboardCard,
  DashboardPeriod,
  DashboardSpacing,
  DashboardWidth,
} from '@richebutler/contract';
import { formatDay, formatFullDay, formatMonth, formatShortMonth } from '@/lib/date';
import { lower, t } from '@/lib/i18n';
import { categoryTitle } from '@/lib/wording';

export const PERIODS: Record<DashboardPeriod, string> = {
  this_month: t('This month'),
  last_month: t('Last month'),
  last_30_days: t('Last 30 days'),
  last_90_days: t('Last 90 days'),
  last_6_months: t('Last 6 months'),
  last_12_months: t('Last 12 months'),
  this_fy: t('This financial year'),
  last_fy: t('Last financial year'),
  this_year: t('This calendar year'),
  last_year: t('Last calendar year'),
};

export const MEASURES: Record<CardMeasure, string> = {
  spent: t('Spent'),
  received: t('Received'),
  kept: t('Kept'),
  count: t('Number of payments'),
  average: t('Average payment'),
};

export const GROUPS: Record<CardGroup, string> = {
  none: t('One total'),
  category: t('Category'),
  tag: t('Tag'),
  payee: t('Shop or person'),
  account: t('Account'),
  space: t('Space'),
  day: t('Day'),
  week: t('Week'),
  month: t('Month'),
  weekday: t('Day of the week'),
};

export const SPLITS: Record<CardSplit, string> = {
  category: t('Category'),
  tag: t('Tag'),
  account: t('Account'),
  space: t('Space'),
};

export const LOOKS: Record<CardLook, string> = {
  number: t('Number'),
  bars: t('Bars'),
  columns: t('Columns'),
  line: t('Line'),
  area: t('Area'),
  donut: t('Ring'),
  table: t('Table'),
};

export const WIDTHS: Record<DashboardWidth, string> = { normal: t('Normal'), wide: t('Wide'), full: t('Whole window') };
export const SPACINGS: Record<DashboardSpacing, string> = {
  close: t('Close|spacing'),
  normal: t('Normal'),
  roomy: t('Roomy'),
};

export const entriesOf = <K extends string>(names: Record<K, string>) => Object.entries(names) as [K, string][];

const TIME: CardGroup[] = ['day', 'week', 'month', 'weekday'];
export const isTime = (group: CardGroup) => TIME.includes(group);

/** Only looks that can say what the question asks for. */
export function looksFor({ source, measure, group, split }: CardQuery): CardLook[] {
  if (source === 'text') return ['number'];
  if (source === 'net_worth') return ['line', 'area', 'columns', 'number', 'table'];
  if (group === 'none') return ['number'];
  if (group === 'weekday') return ['columns', 'bars', 'table', 'number'];
  if (isTime(group)) return ['columns', 'line', 'area', 'table', 'number'];
  // A ring shows parts of a whole, which averages and leftovers are not.
  // Neither are tags, because one payment can have several.
  const isWhole = !split && group !== 'tag' && measure !== 'average' && measure !== 'kept';
  return isWhole ? ['bars', 'columns', 'donut', 'table', 'number'] : ['bars', 'columns', 'table', 'number'];
}

/** Changes made to one part of a question can make another part impossible. This keeps the rest that still fits. */
export function repaired(card: DashboardCard): DashboardCard {
  const next = { ...card };
  if (next.measure === 'kept' && (next.group === 'category' || next.group === 'payee')) next.group = 'month';
  const canSplit =
    next.source === 'entries' &&
    next.group !== 'none' &&
    next.measure !== 'average' &&
    next.split !== next.group &&
    !(next.measure === 'kept' && next.split === 'category');
  if (!canSplit) next.split = null;
  const looks = looksFor(next);
  if (!looks.includes(next.look)) next.look = looks[0]!;
  return next;
}

/** What a card is called when it was not given a name. */
export function titleOf(card: DashboardCard): string {
  if (card.title) return card.title;
  if (card.source === 'text') return t('Note');
  if (card.source === 'net_worth') return t('Net worth');
  const measure = MEASURES[card.measure];
  const group = lower(GROUPS[card.group]);
  return card.group === 'none' ? measure : t('{measure} by {group}', { measure, group });
}

const WEEKDAYS = [t('Monday'), t('Tuesday'), t('Wednesday'), t('Thursday'), t('Friday'), t('Saturday'), t('Sunday')];

/** Names of days and months, as short as they can be on an axis. */
/** What is left over, which the server calls "Other". */
const REST = t('Other');

export function labelOf({ source, group }: CardQuery, label: string, short = false): string {
  if (source === 'net_worth') return short ? formatShortMonth(label.slice(0, 7)) : formatFullDay(label);
  if (group === 'day') return formatDay(label);
  if (group === 'week') return short ? formatDay(label) : t('Week of {label}', { label: formatDay(label) });
  if (group === 'month') return short ? formatShortMonth(label) : formatMonth(label);
  if (group === 'weekday') return WEEKDAYS[Number(label) - 1]!.slice(0, short ? 3 : undefined);
  if (label === 'Other') return REST;
  return group === 'category' ? categoryTitle(label) : label;
}

/** The name of a line or a part of a column. */
export function seriesOf({ split }: CardQuery, name: string): string {
  if (name === 'Other') return REST;
  return split === 'category' ? categoryTitle(name) : name;
}
