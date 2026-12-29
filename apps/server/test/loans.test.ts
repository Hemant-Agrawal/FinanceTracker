import type { Prepayment } from '@richebutler/contract';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Actor } from '@/core/actor';
import { createAsset } from '@/core/assets';
import { createBill } from '@/core/bills';
import { checkPurchase } from '@/core/forecast';
import { addEntry } from '@/core/ledger';
import { depositOn, emiFor, owedOn, payOff, prepay } from '@/core/loan-math';
import { checkPrepayment, listLoans } from '@/core/loans';
import { addDays } from '@/core/schedule';
import type { Database } from '@/db/client';
import { createAdmin, createDatabase, createMember, openAccount, privateSpace } from './helpers';

const TODAY = '2026-12-28';
const HOME = { owed: 30_00_000_00, rate: 850, emi: 26_035_00 };
const plan = (change: Partial<Prepayment>): Prepayment => ({
  once: 0,
  afterMonths: 0,
  monthly: 0,
  keep: 'emi',
  feeRate: 0,
  ...change,
});
/** The textbook formula for the number of payments, to compare with counting them. */
const monthsFor = (owed: number, rate: number, emi: number) => {
  const part = rate / 10_000 / 12;
  return -Math.log(1 - (part * owed) / emi) / Math.log(1 + part);
};

describe('loan maths', () => {
  it('agrees with the usual formulas', () => {
    // 30 lakh at 8.5% for 20 years is the example every bank shows.
    expect(emiFor(HOME.owed, HOME.rate, 240) / 100).toBeCloseTo(26_034.7, 0);
    const now = payOff(HOME)!;
    expect(now.months).toBe(240);
    expect(now.interest / 100).toBeGreaterThan(32_47_000);
    expect(now.interest / 100).toBeLessThan(32_49_000);
    expect(payOff({ ...HOME, emi: 21_000_00 })).toBeNull();
    expect(payOff({ owed: 12_000_00, rate: 0, emi: 1_000_00 })).toEqual({ months: 12, interest: 0 });
  });

  it('says what one extra payment saves', () => {
    const { then, saved, monthsSaved, emi } = prepay(HOME, plan({ once: 2_00_000_00 }))!;
    expect(then.months).toBe(Math.ceil(monthsFor(28_00_000_00, 850, HOME.emi)));
    expect(monthsSaved).toBe(240 - then.months);
    expect(emi).toBe(HOME.emi);
    // All that is paid afterwards, less what is owed, is the interest.
    expect(Math.abs(then.interest - (monthsFor(28_00_000_00, 850, HOME.emi) * HOME.emi - 28_00_000_00))).toBeLessThan(
      15_000_00
    );
    const sooner = prepay(HOME, plan({ once: 2_00_000_00 }))!.saved;
    const later = prepay(HOME, plan({ once: 2_00_000_00, afterMonths: 24 }))!.saved;
    expect(later).toBeLessThan(sooner);
    expect(prepay(HOME, plan({ once: 2_00_000_00, feeRate: 200 }))).toMatchObject({
      fee: 4_000_00,
      saved: saved - 4_000_00,
    });
  });

  it('knows that a smaller EMI saves less than a shorter loan', () => {
    const shorter = prepay(HOME, plan({ once: 5_00_000_00 }))!;
    const smaller = prepay(HOME, plan({ once: 5_00_000_00, keep: 'end' }))!;
    expect(smaller.monthsSaved).toBe(0);
    expect(smaller.then.months).toBe(240);
    expect(smaller.emi).toBe(emiFor(25_00_000_00, 850, 240));
    expect(smaller.saved).toBeGreaterThan(0);
    expect(smaller.saved).toBeLessThan(shorter.saved);
    // Paying all of it saves all interest from then on.
    expect(prepay(HOME, plan({ once: HOME.owed }))).toMatchObject({ then: { months: 0, interest: 0 } });
    const all = prepay(HOME, plan({ once: HOME.owed, keep: 'end' }))!;
    expect(all).toMatchObject({ emi: 0, monthsSaved: 240, saved: all.now.interest });
  });

  it('adds up extra with every EMI', () => {
    const more = prepay(HOME, plan({ monthly: 5_000_00 }))!;
    expect(more.then.months).toBe(Math.ceil(monthsFor(HOME.owed, 850, HOME.emi + 5_000_00)));
  });

  it('follows a loan day by day, and a deposit by quarters', () => {
    expect(owedOn(1_00_000_00, 1200, '2026-01-01', '2027-01-01', [])).toBe(1_12_000_00);
    const paid = [{ date: '2026-07-02', amount: 50_000_00 }];
    // Half a year on all of it, and half a year on the rest.
    expect(owedOn(1_00_000_00, 1200, '2026-01-01', '2027-01-01', paid) / 100).toBeCloseTo(59_352, -1);
    expect(depositOn(1_00_000_00, 700, '2025-01-01', '2026-01-01') / 100).toBeCloseTo(1_07_185.9, 0);
  });
});

describe('loans and purchases of a person', () => {
  let db: Database;
  let admin: Actor;
  beforeAll(async () => {
    ({ db } = await createDatabase());
    admin = await createAdmin(db);
  });

  async function person(name: string, opening: number) {
    const actor = await createMember(db, admin, name);
    const spaceId = await privateSpace(db, actor);
    const bank = await openAccount(db, actor, spaceId, 'HDFC', opening);
    const loan = async (title: string, value: number, rate: number | null, monthly: number | null) =>
      (
        await createAsset(db, actor, {
          target: { spaceId, name: title, holder: null },
          kind: 'home_loan',
          date: '2026-12-01',
          value,
          invested: null,
          maturesOn: null,
          maturityValue: null,
          provider: 'SBI',
          rate,
          monthly,
        })
      ).accountId;
    const bill = (change: object) =>
      createBill(db, actor, {
        name: 'Rent',
        kind: 'bill',
        amount: 15_000_00,
        accountId: bank,
        category: 'Home',
        frequency: 'monthly',
        nextDue: '2027-01-01',
        endDate: null,
        remindDaysBefore: 3,
        responsibleId: null,
        ...change,
      });
    return { actor, spaceId, bank, loan, bill };
  }

  it('lists the dearest first, with what is left to pay, and only to those who may see it', async () => {
    const { actor, loan } = await person('asha', 5_00_000_00);
    const home = await loan('Home', HOME.owed, HOME.rate, HOME.emi);
    await loan('Personal', 2_00_000_00, 1400, 10_000_00);
    await loan('Unknown', 1_00_000_00, null, null);
    const { loans, spare } = await listLoans(db, actor, 'all', TODAY);
    expect(loans.map(item => [item.name, item.plan?.months ?? null])).toEqual([
      ['Personal', 23],
      ['Home', 240],
      ['Unknown', null],
    ]);
    expect(loans[1]!.endsOn).toBe('2046-12-28');
    expect(spare).toMatchObject([{ account: 'HDFC', amount: 5_00_000_00 }]);
    const { result, later } = await checkPrepayment(db, actor, home, TODAY, plan({ once: 2_00_000_00 }));
    expect(result.saved).toBeGreaterThan(5_00_000_00);
    expect(later.map(item => item.afterMonths)).toEqual([0, 3, 6, 12, 24]);
    expect(later.every((item, index) => index === 0 || item.saved < later[index - 1]!.saved)).toBe(true);

    const check = (input: Partial<Prepayment>, who = actor) => checkPrepayment(db, who, home, TODAY, plan(input));
    await expect(check({})).rejects.toThrow(/above zero/);
    await expect(check({ once: HOME.owed + 1 })).rejects.toThrow(/more than you still owe/);
    await expect(check({ once: 1, afterMonths: 240 })).rejects.toThrow(/ended/);
    await expect(check({ monthly: 1, keep: 'end' })).rejects.toThrow(/sooner/);
    await expect(check({ once: 1 }, admin)).rejects.toMatchObject({ kind: 'missing' });
    expect((await listLoans(db, admin, 'all', TODAY)).loans).toEqual([]);
  });

  it('only calls money spare that no bill or usual spending needs', async () => {
    const { actor, bank, loan, bill } = await person('bala', 1_50_000_00);
    await loan('Home', HOME.owed, HOME.rate, HOME.emi);
    await bill({ amount: 30_000_00 });
    for (let n = 1; n <= 90; n += 10) {
      await addEntry(db, actor, {
        type: 'expense',
        accountId: bank,
        category: 'Groceries',
        amount: 3_000_00,
        date: addDays(TODAY, -n),
        description: 'Food',
      });
    }
    // 1,23,000 now, less two rents, 60 days of food at 333, and 30 more days kept back.
    expect((await listLoans(db, actor, 'all', TODAY)).spare).toMatchObject([{ amount: 33_000_00 }]);
  });

  it('says whether a purchase fits, and from when', async () => {
    const { actor, bank, bill } = await person('chitra', 40_000_00);
    await bill({});
    await bill({ name: 'Salary', kind: 'income', category: 'Salary', amount: 60_000_00, nextDue: '2027-01-05' });
    const check = (amount: number, date = TODAY, months = 1) =>
      checkPurchase(db, actor, { accountId: bank, amount, date, months, today: TODAY });
    expect(await check(20_000_00)).toMatchObject({
      fits: true,
      before: { date: '2027-01-01', balance: 25_000_00 },
      after: { balance: 5_000_00 },
      fitsFrom: null,
    });
    // Too much before the rent, but fine once the salary is there.
    expect(await check(60_000_00)).toMatchObject({ fits: false, fitsFrom: '2027-01-05' });
    expect(await check(5_00_000_00)).toMatchObject({ fits: false, fitsFrom: null });
    // In three parts the first one is small enough.
    expect(await check(60_000_00, TODAY, 3)).toMatchObject({ fits: true });
    await expect(check(1, '2026-12-01')).rejects.toThrow(/later day/);
    await expect(
      checkPurchase(db, admin, { accountId: bank, amount: 1, date: TODAY, months: 1, today: TODAY })
    ).rejects.toMatchObject({ kind: 'missing' });
  });
});
