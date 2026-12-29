import type { CardQuery, DashboardCard, DashboardInput } from '@richebutler/contract';
import { z } from 'zod';

/** Cards are kept as they are sent, so everything about them is checked here, for the app, the API and assistants. */

export const MOST_CARDS = 40;
export const COLUMNS = 12;

export const TIME_GROUPS = ['day', 'week', 'month', 'weekday'] as const;
const PERIODS = [
  'this_month',
  'last_month',
  'last_30_days',
  'last_90_days',
  'last_6_months',
  'last_12_months',
  'this_fy',
  'last_fy',
  'this_year',
  'last_year',
] as const;
export const period = z.enum(PERIODS);

const query = {
  source: z.enum(['entries', 'net_worth', 'text']).default('entries'),
  measure: z.enum(['spent', 'received', 'kept', 'count', 'average']).default('spent'),
  group: z
    .enum(['none', 'category', 'tag', 'payee', 'account', 'space', 'day', 'week', 'month', 'weekday'])
    .default('category'),
  split: z.enum(['category', 'tag', 'account', 'space']).nullable().default(null),
  categories: z.array(z.string().min(1).max(80)).max(50).default([]),
  tags: z.array(z.string().min(1).max(40)).max(50).default([]),
  accounts: z.array(z.uuid()).max(50).default([]),
  search: z.string().trim().max(100).default(''),
  limit: z.number().int().min(1).max(50).default(8),
};

function problemWith({ source, measure, group, split }: CardQuery): string | null {
  if (source !== 'entries') return null;
  if (split && split === group) return 'Split by something else than what is already shown.';
  if (split && group === 'none') return 'Choose what to show it by before splitting it.';
  if (split && measure === 'average') return 'An average cannot be split.';
  if (measure === 'kept' && (group === 'category' || group === 'payee' || split === 'category')) {
    return 'What was kept can be shown over time, by account or by space.';
  }
  return null;
}

const checked = <T extends z.ZodType<CardQuery>>(schema: T) =>
  schema.superRefine((card, context) => {
    const message = problemWith(card);
    if (message) context.addIssue({ code: 'custom', message, path: ['split'] });
  });

export const cardQuery = checked(z.object(query));

export const card = checked(
  z
    .object({
      ...query,
      id: z.uuid(),
      title: z.string().trim().max(80).default(''),
      look: z.enum(['number', 'bars', 'columns', 'line', 'area', 'donut', 'table']).default('bars'),
      period: period.nullable().default(null),
      compare: z.boolean().default(false),
      text: z.string().max(2000).default(''),
      x: z
        .number()
        .int()
        .min(0)
        .max(COLUMNS - 1),
      y: z.number().int().min(0).max(1000),
      w: z.number().int().min(2).max(COLUMNS),
      h: z.number().int().min(2).max(24),
    })
    .refine(({ x, w }) => x + w <= COLUMNS, 'A card does not fit on the page.')
) satisfies z.ZodType<DashboardCard>;

export const dashboardInput = z.object({
  name: z.string().trim().min(1, 'Enter a name.').max(60),
  period: period.default('this_month'),
  spaceId: z.uuid().nullable().default(null),
  width: z.enum(['normal', 'wide', 'full']).default('wide'),
  spacing: z.enum(['close', 'normal', 'roomy']).default('normal'),
  cards: z.array(card).max(MOST_CARDS, `A dashboard holds up to ${MOST_CARDS} cards.`),
}) satisfies z.ZodType<DashboardInput>;
