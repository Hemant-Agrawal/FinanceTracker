import { beforeAll, describe, expect, it } from 'vitest';
import type { Actor } from '@/core/actor';
import { closeAsset, createAsset } from '@/core/assets';
import { getCalendar } from '@/core/forecast';
import { addGoalEntry, createGoal, listGoals } from '@/core/goals';
import { addEntry, createAccount } from '@/core/ledger';
import { levelsPassed, listMilestones } from '@/core/milestones';
import { addTransaction } from '@/core/moves';
import { saveCardTerms } from '@/core/rewards';
import type { Database } from '@/db/client';
import { createAdmin, createDatabase, createMember, privateSpace } from './helpers';

const LAKH = 1_00_000_00;
const TODAY = '2026-12-28';

describe('milestones', () => {
  let db: Database;
  let actor: Actor;
  let other: Actor;
  let spaceId: string;
  beforeAll(async () => {
    ({ db } = await createDatabase());
    const admin = await createAdmin(db);
    actor = await createMember(db, admin, 'asha');
    other = await createMember(db, admin, 'bala');
    spaceId = await privateSpace(db, actor);
  });
  const december = (who = actor) =>
    listMilestones(db, who, { space: 'all', from: '2026-12-01', to: '2026-12-31', today: TODAY });

  it('names a level of net worth only the first time', () => {
    const day = (date: string, net: number) => ({ date, net: net * LAKH });
    expect(levelsPassed([4 * LAKH], [day('a', 4.5), day('b', 11), day('c', 9), day('d', 10.5), day('e', 26)])).toEqual([
      { date: 'b', amount: 10 * LAKH },
      { date: 'e', amount: 25 * LAKH },
    ]);
    // The first balances someone types are no achievement.
    expect(levelsPassed([0, 0], [day('a', 20)])).toEqual([]);
    expect(levelsPassed([12 * LAKH, 8 * LAKH], [day('a', 11)])).toEqual([]);
  });

  it('finds homes, loans, prepayments, goals, cards and net worth', async () => {
    const bank = await createAccount(db, actor, {
      spaceId,
      name: 'HDFC',
      kind: 'bank',
      holder: null,
      openingBalance: 8 * LAKH,
      date: '2026-01-01',
    });
    const assetOf = (name: string, kind: 'property' | 'car_loan' | 'home_loan', date: string, value: number) =>
      createAsset(db, actor, {
        target: { spaceId, name, holder: null },
        kind,
        date,
        value,
        invested: null,
        maturesOn: null,
        maturityValue: null,
        provider: null,
        rate: null,
        monthly: null,
      });
    const { accountId: car } = await assetOf('Car loan', 'car_loan', '2026-11-01', 1_000_00);
    const { accountId: loan } = await assetOf('Home loan', 'home_loan', '2026-11-01', 50_000_00);
    await assetOf('Flat in Pune', 'property', '2026-12-05', 50 * LAKH);
    await closeAsset(db, actor, car, { date: '2026-12-10', payout: null });
    await addTransaction(db, actor, {
      type: 'transfer',
      accountId: bank,
      toAccountId: loan,
      amount: 10_000_00,
      date: '2026-12-12',
      description: 'Extra',
      loanPayment: 'prepayment',
    });
    await createGoal(db, actor, { spaceId, name: 'Goa trip', target: 5_000_00, targetDate: null, accountIds: [] });
    const [goal] = await listGoals(db, actor, 'all', TODAY);
    for (const [date, amount] of [
      ['2026-12-02', 2_000_00],
      ['2026-12-15', 3_000_00],
    ] as const)
      await addGoalEntry(db, actor, goal!.id, { date, person: 'Asha', amount });
    const card = await createAccount(db, actor, {
      spaceId,
      name: 'ICICI',
      kind: 'card',
      holder: null,
      openingBalance: 0,
      date: '2026-01-01',
    });
    await saveCardTerms(db, actor, card, {
      statementDay: null,
      annualFee: 0,
      feeDate: null,
      skipsUnrewarded: false,
      goals: [{ kind: 'lounge', label: '2 lounge visits', spend: 1_000_00, period: 'quarter', worth: null }],
    });
    for (const date of ['2026-12-18', '2026-12-20', '2026-12-22'])
      await addEntry(db, actor, {
        type: 'expense',
        accountId: card,
        category: 'Shopping',
        amount: 500_00,
        date,
        description: 'Shop',
      });
    expect((await december()).map(item => [item.date, item.kind, item.name || item.amount])).toEqual([
      ['2026-12-05', 'worth', 50 * LAKH],
      ['2026-12-05', 'home', 'Flat in Pune'],
      ['2026-12-10', 'loan', 'Car loan'],
      ['2026-12-12', 'prepayment', 'Home loan'],
      ['2026-12-15', 'goal', 'Goa trip'],
      ['2026-12-20', 'lounge', 'ICICI'],
    ]);
    expect(await december(other)).toEqual([]);
    await expect(
      listMilestones(db, actor, { space: 'all', from: '2026-01-01', to: '2026-12-31', today: TODAY })
    ).rejects.toThrow(/45 days/);
  });

  it('shows the week around a day, also across months', async () => {
    const week = await getCalendar(db, actor, {
      space: 'all',
      month: '2026-12',
      today: TODAY,
      everyday: false,
      week: '2027-01-02',
    });
    expect(week.days.map(day => day.date)).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ]);
  });
});
