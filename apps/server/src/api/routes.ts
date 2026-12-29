import type { Day } from '@richebutler/contract';
import { z } from 'zod';
import type { Actor } from '@/core/actor';
import { listAssets } from '@/core/assets';
import { listAttachments, readAttachment } from '@/core/attachments';
import { listBills } from '@/core/bills';
import { listBudgets } from '@/core/budgets';
import { cardData } from '@/core/card-data';
import { getEntry, updateEntry } from '@/core/edit';
import { requireFeature } from '@/core/features';
import { listGoals } from '@/core/goals';
import { getPortfolio } from '@/core/holdings';
import { listAccounts, listCategories, listTransactions, setDeleted } from '@/core/ledger';
import { addTransaction } from '@/core/moves';
import { getNetWorth } from '@/core/net-worth';
import { netWorthHistory } from '@/core/net-worth-history';
import { report } from '@/core/report';
import { listSpaces } from '@/core/spaces';
import { listTags, setTags } from '@/core/tags';
import { getToday } from '@/core/today';
import type { Database } from '@/db/client';
import * as input from '@/http/input';

export interface Call<Query = unknown, Body = unknown> {
  db: Database;
  actor: Actor;
  /** The day it is for the person whose key it is. */
  today: Day;
  id: string;
  query: Query;
  body: Body;
}

export interface Route {
  method: 'get' | 'post' | 'put' | 'delete';
  path: string;
  summary: string;
  /** Read keys are refused. */
  writes?: boolean;
  /** Answers with a file instead of JSON. */
  isFile?: boolean;
  query?: z.ZodType;
  body?: z.ZodType;
  run: (call: Call) => Promise<unknown>;
}

/** Ties what a route is given to the checks it names, so neither can change without the other. */
function route<Q extends z.ZodType = z.ZodType<object>, B extends z.ZodType = z.ZodType<undefined>>(
  definition: Omit<Route, 'run' | 'query' | 'body'> & {
    query?: Q;
    body?: B;
    run: (call: Call<z.infer<Q>, z.infer<B>>) => Promise<unknown>;
  }
): Route {
  return definition as Route;
}

const space = z.object({ space: z.union([z.literal('all'), z.uuid()]).default('all') });
const day = z.iso.date('Use a date like 2026-12-25.');
const { shape } = input.entryInput;
const entry = input.entryInput.extend({
  id: shape.id.describe('Your own UUID. Sending the same one twice adds the transaction once'),
  type: shape.type.describe('transfer is money moved between two accounts'),
  accountId: shape.accountId.describe('Account the money left, or arrived in for income'),
  toAccountId: shape.toAccountId.describe('For a transfer: the receiving account'),
  amount: shape.amount.describe('Above zero, in the smallest unit of the account: 12550 is ₹125.50'),
  category: shape.category.describe('For expense and income: a name from the categories of the space'),
  parts: shape.parts.describe('Instead of a category, to divide it over several. They add up to the amount'),
  toAmount: shape.toAmount.describe('For a transfer between two currencies: what arrived'),
  worth: shape.worth.describe('For an account in another currency: what it was worth, in paise'),
});

/** Everything other programs can do. The description for them is made from this list, so the two always agree. */
export const ROUTES: Route[] = [
  route({
    method: 'get',
    path: '/spaces',
    summary: 'Spaces this key may see',
    run: ({ db, actor }) => listSpaces(db, actor),
  }),
  route({
    method: 'get',
    path: '/accounts',
    summary: 'Accounts with their balances',
    query: space,
    run: ({ db, actor, query }) => listAccounts(db, actor, query.space),
  }),
  route({
    method: 'get',
    path: '/categories',
    summary: 'Names of categories in one space',
    query: z.object({ space: z.uuid('Name one space.') }),
    run: ({ db, actor, query }) => listCategories(db, actor, query.space),
  }),
  route({
    method: 'get',
    path: '/transactions',
    summary: 'Transactions, newest first unless asked otherwise',
    query: input.transactionQuery,
    run: ({ db, actor, query }) => listTransactions(db, actor, query),
  }),
  route({
    method: 'get',
    path: '/transactions/{id}',
    summary: 'One transaction',
    run: ({ db, actor, id }) => getEntry(db, actor, id),
  }),
  route({
    method: 'post',
    path: '/transactions',
    summary: 'Write down a payment, income or transfer. No money is moved',
    writes: true,
    body: entry,
    run: async ({ db, actor, body }) => ({ id: await addTransaction(db, actor, body) }),
  }),
  route({
    method: 'put',
    path: '/transactions/{id}',
    summary: 'Replace a transaction. Send all of its fields',
    writes: true,
    body: entry.omit({ id: true }),
    run: ({ db, actor, id, body }) => updateEntry(db, actor, id, body),
  }),
  route({
    method: 'delete',
    path: '/transactions/{id}',
    summary: 'Delete a transaction. It can be brought back with restore',
    writes: true,
    run: ({ db, actor, id }) => setDeleted(db, actor, id, true),
  }),
  route({
    method: 'post',
    path: '/transactions/{id}/restore',
    summary: 'Bring back a deleted transaction',
    writes: true,
    run: ({ db, actor, id }) => setDeleted(db, actor, id, false),
  }),
  route({
    method: 'put',
    path: '/transactions/{id}/tags',
    summary: 'Give a transaction exactly these tags, also one whose other parts are fixed',
    writes: true,
    body: input.tagsInput,
    run: ({ db, actor, id, body }) => setTags(db, actor, id, body.tags),
  }),
  route({
    method: 'get',
    path: '/tags',
    summary: 'Tags, with how many transactions have each',
    query: space,
    run: ({ db, actor, query }) => listTags(db, actor, query.space),
  }),
  route({
    method: 'get',
    path: '/transactions/{id}/files',
    summary: 'Receipts and invoices kept with a transaction',
    run: ({ db, actor, id }) => listAttachments(db, actor, id),
  }),
  route({
    method: 'get',
    path: '/files/{id}',
    summary: 'One of these files, as a picture or PDF',
    isFile: true,
    run: ({ db, actor, id }) => readAttachment(db, actor, id),
  }),
  route({
    method: 'get',
    path: '/summary',
    summary: 'This month at a glance, and what is due soon',
    query: space,
    run: ({ db, actor, query, today }) => getToday(db, actor, query.space, today),
  }),
  route({
    method: 'get',
    path: '/reports/totals',
    summary: 'Spending and income added up',
    query: space.extend({
      from: day,
      to: day,
      groupBy: z.enum(['category', 'day', 'month', 'account', 'description']).default('category'),
    }),
    run: async ({ db, actor, query }) => {
      await requireFeature(db, 'reports');
      return report(db, actor, query);
    },
  }),
  route({
    method: 'post',
    path: '/reports/card',
    summary: 'Works out one dashboard card, with filters, groups and a split',
    body: input.cardInput.omit({ today: true }).partial({ space: true, compare: true }),
    run: ({ db, actor, today, body: { card, period, space: filter = 'all', compare = false } }) =>
      cardData(db, actor, card, { period, space: filter, compare, today }),
  }),
  route({
    method: 'get',
    path: '/budgets',
    summary: 'Budgets, with what was spent this month',
    query: space,
    run: async ({ db, actor, query, today }) => {
      await requireFeature(db, 'budgets');
      return listBudgets(db, actor, query.space, today);
    },
  }),
  route({
    method: 'get',
    path: '/bills',
    summary: 'Bills, SIPs and expected income',
    query: space,
    run: async ({ db, actor, query }) => {
      await requireFeature(db, 'bills');
      return listBills(db, actor, query.space);
    },
  }),
  route({
    method: 'get',
    path: '/goals',
    summary: 'Savings goals',
    query: space,
    run: async ({ db, actor, query, today }) => {
      await requireFeature(db, 'goals');
      return listGoals(db, actor, query.space, today);
    },
  }),
  route({
    method: 'get',
    path: '/investments',
    summary: 'Funds and shares, and other things that are owned',
    query: space,
    run: async ({ db, actor, query }) => {
      await requireFeature(db, 'investments');
      const portfolio = await getPortfolio(db, actor, query.space);
      return { portfolio, assets: await listAssets(db, actor, query.space) };
    },
  }),
  route({
    method: 'get',
    path: '/net-worth',
    summary: 'Everything owned and owed, by class',
    query: space,
    run: ({ db, actor, query }) => getNetWorth(db, actor, query.space),
  }),
  route({
    method: 'get',
    path: '/net-worth/history',
    summary: 'Net worth at the end of each month',
    query: space.extend({ months: z.coerce.number().int().min(1).max(120).default(12) }),
    run: ({ db, actor, query, today }) =>
      netWorthHistory(db, actor, { space: query.space, months: query.months, today }),
  }),
];
