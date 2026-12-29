import { randomUUID } from 'node:crypto';
import type { CardQuery, DashboardPeriod } from '@richebutler/contract';
import { beforeAll, describe, expect, it } from 'vitest';
import * as access from '@/core/access';
import type { Actor } from '@/core/actor';
import { cardData, rangeOf } from '@/core/card-data';
import { card, cardQuery, dashboardInput } from '@/core/dashboard-input';
import * as dashboards from '@/core/dashboards';
import { addEntry } from '@/core/ledger';
import { report } from '@/core/report';
import { createFamilySpace } from '@/core/spaces';
import type { Database } from '@/db/client';
import { APP_URL, createAdmin, createDatabase, createMember, openAccount, privateSpace, tokenOf } from './helpers';

const TODAY = '2026-12-28';
let db: Database;
let admin: Actor;
let asha: Actor;
let own: string;
let bank: string;
let card1: string;

beforeAll(async () => {
  ({ db } = await createDatabase());
  admin = await createAdmin(db);
  asha = await createMember(db, admin, 'asha');
  own = await privateSpace(db, asha);
  bank = await openAccount(db, asha, own, 'HDFC', 1_00_000_00);
  card1 = await openAccount(db, asha, own, 'Card', 0);
  const spend = (date: string, category: string, rupees: number, description: string, accountId = bank) =>
    addEntry(db, asha, { type: 'expense', accountId, category, amount: rupees * 100, description, date });
  await spend('2026-12-02', 'Groceries', 1000, 'DMart');
  await spend('2026-12-05', 'Groceries', 500, 'Blinkit', card1);
  await spend('2026-12-05', 'Travel', 300, 'Metro');
  await spend('2026-12-20', 'Fun', 200, 'Cinema', card1);
  await spend('2026-11-10', 'Groceries', 700, 'DMart');
  await spend('2026-11-29', 'Fun', 900, 'Concert');
  const entry = { accountId: bank, date: '2026-12-01', description: 'Salary' };
  await addEntry(db, asha, { ...entry, type: 'income', category: 'Salary', amount: 5000_00 });
  await addEntry(db, asha, { ...entry, type: 'transfer', toAccountId: card1, amount: 400_00, description: 'Moved' });
});

const ask = (
  query: Partial<CardQuery>,
  { actor = asha, period = 'this_month' as DashboardPeriod, compare = false, space = 'all' } = {}
) => cardData(db, actor, cardQuery.parse(query), { period, space, today: TODAY, compare });

describe('periods', () => {
  it('compare the same stretch of time', () => {
    expect(rangeOf('this_month', TODAY)).toEqual({
      from: '2026-12-01',
      to: TODAY,
      before: { from: '2026-11-01', to: '2026-11-28' },
    });
    expect(rangeOf('last_month', TODAY)).toEqual({
      from: '2026-11-01',
      to: '2026-11-30',
      before: { from: '2026-10-01', to: '2026-10-31' },
    });
    // The end of March has no twin in February.
    expect(rangeOf('this_month', '2027-03-30').before).toEqual({ from: '2027-02-01', to: '2027-02-28' });
    expect(rangeOf('last_30_days', TODAY)).toEqual({
      from: '2026-11-29',
      to: TODAY,
      before: { from: '2026-10-30', to: '2026-11-28' },
    });
    expect(rangeOf('last_6_months', TODAY)).toMatchObject({ from: '2026-07-01', before: { from: '2026-01-01' } });
    expect(rangeOf('this_fy', TODAY)).toMatchObject({ from: '2026-04-01', to: TODAY, before: { from: '2025-04-01' } });
    expect(rangeOf('last_fy', '2027-02-01')).toMatchObject({ from: '2025-04-01', to: '2026-03-31' });
    expect(rangeOf('last_year', TODAY)).toMatchObject({ from: '2025-01-01', to: '2025-12-31' });
  });
});

describe('a card', () => {
  it('says the same as the reports', async () => {
    const data = await ask({ group: 'category' }, { compare: true });
    expect(data.labels).toEqual(['Groceries', 'Travel', 'Fun']);
    expect(data.series).toEqual([{ name: null, values: [1500_00, 300_00, 200_00] }]);
    expect(data.before).toEqual({ from: '2026-11-01', to: '2026-11-28', total: 700_00 });
    const rows = await report(db, asha, { space: 'all', from: '2026-12-01', to: TODAY, groupBy: 'category' });
    expect(data.total).toBe(rows.filter(row => row.type === 'expense').reduce((sum, row) => sum + row.total, 0));
    expect((await ask({ measure: 'received', group: 'none' })).total).toBe(5000_00);
    expect((await ask({ measure: 'kept', group: 'none' })).total).toBe(3000_00);
    expect(await ask({ measure: 'count', group: 'none' })).toMatchObject({ total: 4, unit: 'count' });
    expect((await ask({ measure: 'average', group: 'none' })).total).toBe(500_00);
  });

  it('shows every day and month, also empty ones', async () => {
    const days = await ask({ group: 'day' });
    expect(days.labels).toHaveLength(28);
    expect(days.series[0]!.values[4]).toBe(800_00);
    const months = await ask({ group: 'month' }, { period: 'last_6_months' });
    expect(months.labels).toEqual(['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12']);
    expect(months.series[0]!.values).toEqual([0, 0, 0, 0, 1600_00, 2000_00]);
    const weeks = await ask({ group: 'week' });
    expect(weeks.labels[0]).toBe('2026-11-30');
    expect(weeks.series[0]!.values.reduce((sum, value) => sum + value, 0)).toBe(2000_00);
    expect((await ask({ group: 'weekday' })).labels).toHaveLength(7);
  });

  it('splits, filters, and puts what is left under Other without losing anything', async () => {
    const split = await ask({ group: 'category', split: 'account' });
    expect(split.series).toEqual([
      { name: 'HDFC', values: [1000_00, 300_00, 0] },
      { name: 'Card', values: [500_00, 0, 200_00] },
    ]);
    const top = await ask({ group: 'category', limit: 1 });
    expect(top).toMatchObject({ labels: ['Groceries', 'Other'], series: [{ values: [1500_00, 500_00] }] });
    expect((await ask({ measure: 'average', group: 'category', limit: 1 })).labels).toEqual(['Groceries']);
    expect((await ask({ accounts: [card1], group: 'none' })).total).toBe(700_00);
    expect((await ask({ categories: ['Fun', 'Travel'], group: 'none' })).total).toBe(500_00);
    // What people type is never a pattern.
    expect((await ask({ search: '%', group: 'none' })).total).toBe(0);
    expect((await ask({ search: 'dmart', group: 'none' })).total).toBe(1000_00);
  });

  it('shows net worth up to today', async () => {
    const data = await ask({ source: 'net_worth' }, { period: 'last_6_months', compare: true });
    expect(data.labels.at(-1)).toBe(TODAY);
    expect(data.total).toBe(1_00_000_00 + 5000_00 - 3600_00);
  });

  it('is empty, and not broken, without any payments', async () => {
    const newcomer = await createMember(db, admin, 'newcomer');
    expect(await ask({ group: 'category' }, { actor: newcomer })).toMatchObject({ labels: [], total: 0 });
    expect(await ask({ source: 'net_worth' }, { actor: newcomer })).toMatchObject({ total: 0 });
  });

  it('refuses questions that make no sense', () => {
    for (const query of [
      { group: 'category', split: 'category' },
      { group: 'none', split: 'account' },
      { group: 'month', split: 'account', measure: 'average' },
      { group: 'category', measure: 'kept' },
    ])
      expect(cardQuery.safeParse(query).success, JSON.stringify(query)).toBe(false);
    const place = { id: randomUUID(), y: 0, h: 4 };
    expect(card.safeParse({ ...place, x: 8, w: 6 }).success).toBe(false);
    expect(card.safeParse({ ...place, x: 6, w: 6 }).success).toBe(true);
  });
});

describe('who sees what', () => {
  it('a card never shows a space the person is not in', async () => {
    const other = await createMember(db, admin, 'other');
    expect((await ask({ group: 'none' }, { actor: other })).total).toBe(0);
    expect((await ask({ group: 'none', accounts: [bank] }, { actor: other })).total).toBe(0);
    await expect(ask({ group: 'none' }, { actor: other, space: own })).rejects.toMatchObject({ kind: 'missing' });
    // An assistant that may only see a family sees nothing private.
    const family = await createFamilySpace(db, asha, 'Home');
    const assistant: Actor = { ...asha, via: 'ai', spaces: [family.id] };
    expect((await ask({ group: 'none' }, { actor: assistant })).total).toBe(0);
    // A family member sees the family's spending, and only that.
    const joint = await openAccount(db, asha, family.id, 'Joint', 1000_00);
    const rent = { type: 'expense', accountId: joint, category: 'Home', amount: 90_00 } as const;
    await addEntry(db, asha, { ...rent, description: 'Rent', date: '2026-12-03' });
    const invite = await access.createInvite(db, asha, APP_URL, { spaceId: family.id, role: 'viewer' });
    await access.acceptInvite(db, other, tokenOf(invite.url));
    expect((await ask({ group: 'none' }, { actor: other })).total).toBe(90_00);
  });

  it('dashboards belong to one person, and two windows cannot overwrite each other', async () => {
    const other = await createMember(db, admin, 'reader');
    const input = dashboardInput.parse({ name: 'Mine', cards: [{ id: randomUUID(), x: 0, y: 0, w: 6, h: 6 }] });
    const { id } = await dashboards.createDashboard(db, asha, input);
    expect(await dashboards.getDashboard(db, asha, id)).toEqual({ id, version: 1, ...input });
    expect(await dashboards.listDashboards(db, other)).toEqual([]);
    const attempts = await Promise.allSettled([
      dashboards.getDashboard(db, other, id),
      dashboards.saveDashboard(db, other, id, { ...input, version: 1 }),
      dashboards.removeDashboard(db, other, id),
      dashboards.createDashboard(db, other, { ...input, spaceId: own }),
    ]);
    for (const attempt of attempts) expect(attempt).toMatchObject({ status: 'rejected', reason: { kind: 'missing' } });

    expect(await dashboards.saveDashboard(db, asha, id, { ...input, name: 'New', version: 1 })).toEqual({ version: 2 });
    await expect(dashboards.saveDashboard(db, asha, id, { ...input, version: 1 })).rejects.toMatchObject({
      kind: 'conflict',
    });
    await dashboards.removeDashboard(db, asha, id);
    expect(await dashboards.listDashboards(db, asha)).toEqual([]);
  });
});
