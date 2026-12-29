import type { DashboardCard, DashboardSpacing, DashboardWidth } from '@richebutler/contract';
import { verticalCompactor } from 'react-grid-layout/core';
import { t } from '@/lib/i18n';

export const COLUMNS = 12;
export const ROW_HEIGHT = 40;
export const MIN_SIZE = 2;
export const MOST_ROWS = 24;
export const GAPS: Record<DashboardSpacing, number> = { close: 6, normal: 12, roomy: 20 };
export const PAGE_WIDTHS: Record<DashboardWidth, string> = { normal: '960px', wide: '1360px', full: 'none' };

export const SIZES = [
  { label: t('Small'), w: 3, h: 3 },
  { label: t('Medium'), w: 6, h: 7 },
  { label: t('Tall'), w: 4, h: 10 },
  { label: t('Wide'), w: 12, h: 7 },
];

export const inOrder = (cards: DashboardCard[]) => [...cards].sort((a, b) => a.y - b.y || a.x - b.x);

type Place = Pick<DashboardCard, 'x' | 'y' | 'w' | 'h'> & { i: string };

export function placed(cards: DashboardCard[], places: readonly Place[]): DashboardCard[] {
  const byId = new Map(places.map(place => [place.i, place]));
  return cards.map(card => {
    const place = byId.get(card.id);
    return place ? { ...card, x: place.x, y: place.y, w: place.w, h: place.h } : card;
  });
}

/** Moves cards that overlap out of the way, and everything up as far as it goes. */
export function tidied(cards: DashboardCard[]): DashboardCard[] {
  const places = cards.map(({ id, x, y, w, h }) => ({ i: id, x: Math.min(x, COLUMNS - w), y, w, h }));
  return placed(cards, verticalCompactor.compact(places, COLUMNS));
}

/** Puts cards side by side, in order, starting a new row when one does not fit. */
export function flowed(cards: DashboardCard[]): DashboardCard[] {
  let [x, y, tallest] = [0, 0, 0];
  const next = cards.map(card => {
    if (x + card.w > COLUMNS) [x, y, tallest] = [0, y + tallest, 0];
    const own = { ...card, x, y };
    x += card.w;
    tallest = Math.max(tallest, card.h);
    return own;
  });
  return tidied(next);
}

/** One place earlier or later. For phones and keyboards, where nothing is dragged. */
export function moved(cards: DashboardCard[], id: string, by: 1 | -1): DashboardCard[] {
  const order = inOrder(cards);
  const from = order.findIndex(card => card.id === id);
  const to = from + by;
  if (from < 0 || to < 0 || to >= order.length) return cards;
  [order[from], order[to]] = [order[to]!, order[from]!];
  return flowed(order);
}

/** New cards go below everything else. */
export const bottomOf = (cards: DashboardCard[]) => Math.max(0, ...cards.map(card => card.y + card.h));
