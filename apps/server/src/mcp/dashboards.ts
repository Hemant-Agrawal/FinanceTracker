import { randomUUID } from 'node:crypto';
import type { CardData, DashboardCard, Paise } from '@richebutler/contract';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult, ToolAnnotations } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import type { Actor } from '@/core/actor';
import type { AiAction } from '@/core/ai';
import { cardData } from '@/core/card-data';
import { card as cardSchema, dashboardInput, MOST_CARDS, period } from '@/core/dashboard-input';
import { flowed, getDashboard, listDashboards } from '@/core/dashboards';
import { CoreError } from '@/core/errors';
import type { Database } from '@/db/client';

const SIZES = { small: { w: 4, h: 3 }, medium: { w: 6, h: 7 }, tall: { w: 4, h: 10 }, wide: { w: 12, h: 7 } };

const PERIOD = period.describe('fy is the Indian financial year, April to March');
const question = {
  show: z
    .enum(['spent', 'received', 'kept', 'count', 'average', 'net_worth'])
    .default('spent')
    .describe('kept is income less spending. count and average are about payments'),
  by: z
    .enum(['none', 'category', 'tag', 'payee', 'account', 'space', 'day', 'week', 'month', 'weekday'])
    .default('category')
    .describe('none gives one total. Not used for net_worth. kept only works over time, by account or by space'),
  split_by: z
    .enum(['category', 'tag', 'account', 'space'])
    .optional()
    .describe('A second level, such as categories within each month'),
  only_categories: z.array(z.string().max(80)).max(50).optional(),
  only_tags: z.array(z.string().max(40)).max(50).optional(),
  only_accounts: z.array(z.string().max(100)).max(50).optional().describe('Names from list_accounts'),
  search: z.string().max(100).optional().describe('Part of a description'),
  at_most: z.number().int().min(1).max(50).optional().describe('Groups to show. The rest becomes "Other"'),
};
const newCard = {
  ...question,
  show: z.enum([...question.show.unwrap().options, 'note']).default('spent'),
  title: z.string().trim().max(80).optional().describe('Leave out for a fitting one'),
  look: z
    .enum(['number', 'bars', 'columns', 'line', 'area', 'donut', 'table'])
    .optional()
    .describe('bars for names, columns or line over time, donut for parts of a whole, number for one total'),
  period: PERIOD.optional().describe('Leave out to follow the dashboard'),
  compare: z.boolean().optional().describe('Also says how much it differs from the same stretch before'),
  size: z.enum(['small', 'medium', 'tall', 'wide']).optional(),
  text: z.string().max(2000).optional().describe('Only for a note'),
};
type NewCard = z.infer<z.ZodObject<typeof newCard>>;

interface Parts {
  db: Database;
  actor: Actor;
  today: () => string;
  /** False when the connection may only read. */
  canChange: boolean;
  annotations: { read: ToolAnnotations; write: ToolAnnotations };
  answer: (run: () => Promise<unknown>) => Promise<CallToolResult>;
  change: (action: () => Promise<AiAction>, why: string | undefined) => Promise<CallToolResult>;
  spaceFilter: (name: string | undefined) => Promise<string>;
  accountIds: (names: string[], space: string | undefined) => Promise<string[]>;
  toRupees: (paise: Paise) => string;
  spaceName: z.ZodType<string | undefined>;
  reason: z.ZodType<string | undefined>;
}

/** Charts and dashboards. The questions are the same ones that people can put together on the screen. */
export function registerDashboardTools(server: McpServer, parts: Parts): void {
  const { db, actor, today, annotations, answer, change, spaceFilter, accountIds, toRupees, spaceName, reason } = parts;

  const toCard = async (input: NewCard, space?: string): Promise<DashboardCard> => {
    const isTime = ['day', 'week', 'month', 'weekday'].includes(input.by);
    const look =
      input.look ??
      (input.show === 'net_worth' ? 'area' : input.by === 'none' ? 'number' : isTime ? 'columns' : 'bars');
    const result = cardSchema.safeParse({
      id: randomUUID(),
      title: input.title,
      source: input.show === 'note' ? 'text' : input.show === 'net_worth' ? 'net_worth' : 'entries',
      measure: input.show === 'note' || input.show === 'net_worth' ? undefined : input.show,
      group: input.by,
      split: input.show === 'note' || input.show === 'net_worth' ? undefined : input.split_by,
      categories: input.only_categories,
      tags: input.only_tags,
      accounts: await accountIds(input.only_accounts ?? [], space),
      search: input.search,
      limit: input.at_most,
      look,
      period: input.period,
      compare: input.compare,
      text: input.text,
      x: 0,
      y: 0,
      ...SIZES[input.size ?? (look === 'number' ? 'small' : 'medium')],
    });
    if (result.success) return result.data;
    throw new CoreError('invalid', result.error.issues[0]!.message);
  };

  const shown = ({ from, to, unit, labels, series, total, before }: CardData) => {
    const value = unit === 'money' ? toRupees : (count: number) => count;
    return {
      from,
      to,
      total: value(total),
      before: before && { from: before.from, to: before.to, total: value(before.total) },
      // One row for each group, so that names and numbers cannot be mixed up.
      groups: labels.map((name, index) => ({
        name,
        ...(series.length === 1 && series[0]!.name === null
          ? { value: value(series[0]!.values[index]!) }
          : Object.fromEntries(series.map(item => [item.name ?? 'value', value(item.values[index]!)]))),
      })),
    };
  };

  server.registerTool(
    'chart_data',
    {
      title: 'Chart data',
      description:
        'Numbers for any chart: spending, income, what was kept, or net worth, by category, tag, shop, account or time, with filters and a second level. Someone with two tags is counted for both.',
      inputSchema: {
        ...question,
        period: PERIOD.default('this_month'),
        compare: z.boolean().default(false),
        space: spaceName,
      },
      annotations: annotations.read,
    },
    ({ period, compare, space, ...input }) =>
      answer(async () => {
        const card = await toCard(input, space);
        return shown(
          await cardData(db, actor, card, { period, compare, space: await spaceFilter(space), today: today() })
        );
      })
  );

  server.registerTool(
    'list_dashboards',
    {
      title: 'List dashboards',
      description: 'Dashboards the person put together, with the cards on each.',
      inputSchema: {},
      annotations: annotations.read,
    },
    () =>
      answer(async () => {
        const all = [];
        for (const { id } of await listDashboards(db, actor)) {
          const { name, period, cards } = await getDashboard(db, actor, id);
          const list = cards.map(({ title, source, measure, group, split, look }) => ({
            title: title || undefined,
            show: source === 'entries' ? measure : source === 'text' ? 'note' : source,
            by: source === 'entries' ? group : undefined,
            split_by: split ?? undefined,
            look,
          }));
          all.push({ id, name, period, cards: list });
        }
        return all;
      })
  );

  if (!parts.canChange) return;

  server.registerTool(
    'create_dashboard',
    {
      title: 'Create dashboard',
      description: 'Puts a new page of charts together for the person. Changes no money data.',
      inputSchema: {
        name: z.string().trim().min(1).max(60),
        period: PERIOD.default('this_month'),
        cards: z.array(z.object(newCard)).min(1).max(MOST_CARDS).describe('From top left to bottom right'),
        reason,
      },
      annotations: annotations.write,
    },
    ({ name, period, cards, reason: why }) =>
      change(async () => {
        const made: DashboardCard[] = [];
        for (const item of cards) made.push(await toCard(item));
        return { kind: 'add_dashboard', dashboard: dashboardInput.parse({ name, period, cards: flowed(made) }) };
      }, why)
  );

  server.registerTool(
    'add_dashboard_card',
    {
      title: 'Add dashboard card',
      description: 'Adds one card at the end of a dashboard. The person can move and resize it in the app.',
      inputSchema: { dashboard_id: z.uuid().describe('From list_dashboards'), ...newCard, reason },
      annotations: annotations.write,
    },
    ({ dashboard_id, reason: why, ...input }) =>
      change(async () => ({ kind: 'add_card', id: dashboard_id, card: await toCard(input) }), why)
  );
}
