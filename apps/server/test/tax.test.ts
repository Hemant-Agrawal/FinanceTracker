import { describe, expect, it } from 'vitest';
import { payOff, stepsOf } from '@/core/loan-math';
import { estimateTax } from '@/core/tax';

const TODAY = '2026-12-28';
const equity = { kind: 'equity' as const, incomeRate: 3000, used: 0 };
/** 100 units each, now at ₹30. */
const lot = (date: string, cost: number) => ({ date, units: 1_000_000, cost });
const PRICE = 30_0000;

describe('tax on selling', () => {
  it('tells short from long term, to the day', () => {
    const { short, long } = estimateTax([lot('2025-12-27', 1000_00), lot('2025-12-28', 2000_00)], PRICE, TODAY, equity);
    expect(long).toEqual({ units: 1_000_000, cost: 1000_00, value: 3000_00, gain: 2000_00 });
    expect(short).toEqual({ units: 1_000_000, cost: 2000_00, value: 3000_00, gain: 1000_00 });
  });

  it('taxes short term at 20%, and long term at 12.5% above what is free', () => {
    const lots = [{ date: '2024-01-01', units: 1_000_000_00, cost: 1_00_000_00 }, lot('2026-06-01', 1000_00)];
    const found = estimateTax(lots, PRICE, TODAY, equity);
    // 2,00,000 long, of which 1,25,000 is free, and 2,000 short. With 4% cess.
    expect(found).toMatchObject({ exempt: 1_25_000_00, shortRate: 2000, longRate: 1250 });
    expect(found.tax).toBe(Math.round((75_000_00 * 0.125 + 2000_00 * 0.2) * 1.04));
    expect(found.left).toBe(3_03_000_00 - found.tax);
    expect(estimateTax(lots, PRICE, TODAY, { ...equity, used: 5_00_000_00 }).exempt).toBe(0);
  });

  it('says when the next units turn long term, and what waiting saves', () => {
    const { next } = estimateTax([lot('2026-03-10', 1000_00), lot('2026-06-01', 1000_00)], PRICE, TODAY, equity);
    expect(next).toEqual({ date: '2027-03-11', units: 1_000_000, gain: 2000_00, saves: 416_00 });
    expect(estimateTax([lot('2020-01-01', 1)], PRICE, TODAY, equity).next).toBeNull();
  });

  it('lets a short-term loss lower the long-term gain, and not the other way round', () => {
    const used = 1_25_000_00;
    const down = [lot('2020-01-01', 1000_00), lot('2026-06-01', 4000_00)];
    expect(estimateTax(down, PRICE, TODAY, { ...equity, used }).tax).toBe(Math.round(1000_00 * 0.125 * 1.04));
    const other = [lot('2020-01-01', 4000_00), lot('2026-06-01', 1000_00)];
    expect(estimateTax(other, PRICE, TODAY, { ...equity, used }).tax).toBe(Math.round(2000_00 * 0.2 * 1.04));
  });

  it('sells the oldest first when only a part is sold', () => {
    const lots = [lot('2020-01-01', 1000_00), lot('2026-06-01', 1000_00)];
    const found = estimateTax(lots, PRICE, TODAY, { ...equity, amount: 4500_00 });
    expect(found.long.value).toBe(3000_00);
    expect(found.short).toEqual({ units: 500_000, cost: 500_00, value: 1500_00, gain: 1000_00 });
  });

  it('taxes debt funds like income, unless they were bought before April 2023', () => {
    const debt = { kind: 'debt' as const, incomeRate: 3000, used: 0 };
    const found = estimateTax([lot('2023-03-31', 1000_00), lot('2023-04-01', 1000_00)], PRICE, TODAY, debt);
    expect(found).toMatchObject({ exempt: 0, shortRate: 3000, next: null });
    expect(found.tax).toBe(Math.round((2000_00 * 0.125 + 2000_00 * 0.3) * 1.04));
  });
});

it('EMIs to come end at zero, and their interest is that of the plan', () => {
  const loan = { owed: 10_00_000_00, rate: 850, emi: 20_000_00 };
  const steps = stepsOf(loan, TODAY);
  const plan = payOff(loan)!;
  expect(steps).toHaveLength(plan.months);
  expect(steps[0]).toEqual({ date: '2027-01-28', interest: 7083_33, principal: 12916_67, left: 987083_33 });
  expect(steps.at(-1)!.left).toBe(0);
  const interest = steps.reduce((sum, step) => sum + step.interest, 0);
  expect(Math.abs(interest - plan.interest)).toBeLessThan(plan.months);
  expect(stepsOf({ ...loan, emi: 100 }, TODAY)).toEqual([]);
});
