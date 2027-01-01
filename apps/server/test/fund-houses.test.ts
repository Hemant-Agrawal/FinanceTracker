import { expect, it } from 'vitest';
import { fundHouse } from '@/core/fund-houses';

it.each([
  ['HDFC Flexi Cap Fund - Direct Plan - Growth', 'HDFC'],
  ['quant Small Cap Fund', 'Quant'],
  ['Quantum Liquid Fund', 'Quantum'],
  ['PARAG  PARIKH FLEXI CAP FUND', 'PPFAS'],
  ['Example Liquid Fund', null],
])('tells who runs %s', (name, house) => {
  expect(fundHouse(name)).toBe(house);
});
