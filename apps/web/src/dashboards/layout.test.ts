import type { DashboardCard } from '@richebutler/contract';
import { describe, expect, it } from 'vitest';
import { bottomOf, COLUMNS, flowed, inOrder, moved, tidied } from '@/dashboards/layout';
import { looksFor, repaired } from '@/dashboards/words';

const card = (id: string, place: Partial<DashboardCard>): DashboardCard => ({
  id,
  title: '',
  source: 'entries',
  measure: 'spent',
  group: 'category',
  split: null,
  categories: [],
  tags: [],
  accounts: [],
  search: '',
  limit: 8,
  look: 'bars',
  period: null,
  compare: false,
  text: '',
  x: 0,
  y: 0,
  w: 6,
  h: 4,
  ...place,
});

const overlap = (a: DashboardCard, b: DashboardCard) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const isClean = (cards: DashboardCard[]) =>
  cards.every(a => a.x + a.w <= COLUMNS && cards.every(b => a === b || !overlap(a, b)));

describe('placing cards', () => {
  it('never leaves two on top of each other, or one outside the page', () => {
    const next = tidied([card('a', {}), card('b', { x: 3 }), card('c', { x: 9, y: 9, w: 6 })]);
    expect(isClean(next)).toBe(true);
    expect(next.map(item => item.id)).toEqual(['a', 'b', 'c']);
  });

  it('fills rows from left to right', () => {
    const next = flowed([card('a', { w: 8 }), card('b', { w: 4 }), card('c', { w: 5 })]);
    expect(next.map(({ x, y }) => [x, y])).toEqual([
      [0, 0],
      [8, 0],
      [0, 4],
    ]);
  });

  it('moves one earlier or later, and stops at the ends', () => {
    const cards = flowed([card('a', {}), card('b', {}), card('c', {})]);
    const order = (list: DashboardCard[]) => inOrder(list).map(item => item.id);
    expect(order(moved(cards, 'c', -1))).toEqual(['a', 'c', 'b']);
    expect(order(moved(cards, 'a', -1))).toEqual(['a', 'b', 'c']);
    expect(isClean(moved(cards, 'a', 1))).toBe(true);
    expect(bottomOf(cards)).toBe(8);
    expect(bottomOf([])).toBe(0);
  });
});

describe('a changed question', () => {
  it('keeps what still fits, and drops what does not', () => {
    expect(repaired(card('a', { measure: 'kept' }))).toMatchObject({ group: 'month', look: 'columns' });
    expect(repaired(card('a', { group: 'account', split: 'account' })).split).toBeNull();
    expect(repaired(card('a', { group: 'none' })).look).toBe('number');
    expect(repaired(card('a', { group: 'month', split: 'category', look: 'area' }))).toMatchObject({
      split: 'category',
      look: 'area',
    });
    expect(looksFor(card('a', { measure: 'average' }))).not.toContain('donut');
  });
});
