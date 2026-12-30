import type { Paise } from '@richebutler/contract';

/** What money grows to, with the same amount added at the start of each month. One value for now and after each year. */
export function grow(start: Paise, monthly: Paise, yearlyPercent: number, years: number): Paise[] {
  const rate = (1 + yearlyPercent / 100) ** (1 / 12) - 1;
  let value = start;
  const values = [start];
  for (let month = 1; month <= years * 12; month++) {
    value = (value + monthly) * (1 + rate);
    if (month % 12 === 0) values.push(Math.round(value));
  }
  return values;
}
