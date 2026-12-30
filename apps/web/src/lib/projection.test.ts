import { expect, it } from 'vitest';
import { grow } from '@/lib/projection';

it('grows by the yearly rate, and by what is added', () => {
  expect(grow(1000_00, 0, 10, 2)).toEqual([1000_00, 1100_00, 1210_00]);
  expect(grow(0, 100_00, 0, 1)).toEqual([0, 1200_00]);
  // The first payment of a year grows for all of it.
  expect(grow(0, 100_00, 12, 1)[1]).toBeGreaterThan(1260_00);
  expect(grow(500_00, 0, -50, 1)).toEqual([500_00, 250_00]);
});
