import { expect, it } from 'vitest';
import { slotsOf } from '@/dashboards/colours';

const all = ['Bills', 'Eating out', 'Fuel', 'Fun', 'Groceries', 'Health', 'Home', 'Shopping', 'Travel', 'Zoo'];

it('gives a name the same colour on every card, whatever its amount', () => {
  const one = slotsOf(['Home', 'Fuel', 'Other'], all);
  const two = slotsOf(['Groceries', 'Fuel', 'Fun', 'Home'], all);
  expect(one.get('Home')).toBe(two.get('Home'));
  expect(one.get('Fuel')).toBe(two.get('Fuel'));
  expect(one.has('Other')).toBe(false);
});

it('never uses a colour twice on one card', () => {
  // Bills and Travel are eight apart, so they would share one.
  const slots = slotsOf(['Travel', 'Bills', 'Zoo'], all);
  expect(new Set(slots.values()).size).toBe(3);
  expect(slotsOf(all, all).size).toBe(8);
});
