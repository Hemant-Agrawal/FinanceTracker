import type { DashboardCard, DashboardInput } from '@richebutler/contract';
import { flowed } from '@/dashboards/layout';

/** Ids are only for telling cards apart, and pages without https have no crypto.randomUUID. */
export function newCardId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
  return hex.replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5');
}

export const newCard = (change: Partial<DashboardCard> = {}): DashboardCard => ({
  id: newCardId(),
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
  h: 7,
  ...change,
});

export const emptyDashboard = (name: string): DashboardInput => ({
  name,
  period: 'this_month',
  spaceId: null,
  width: 'wide',
  spacing: 'normal',
  cards: [],
});

const number = { group: 'none', look: 'number', w: 4, h: 3, compare: true } as const;

export const exampleDashboard = (name: string): DashboardInput => ({
  ...emptyDashboard(name),
  cards: flowed([
    newCard({ ...number, measure: 'spent' }),
    newCard({ ...number, measure: 'received' }),
    newCard({ ...number, measure: 'kept' }),
    newCard({ group: 'month', split: 'category', look: 'columns', period: 'last_6_months', w: 8 }),
    newCard({ look: 'donut', limit: 6, w: 4 }),
    newCard({ group: 'payee', limit: 10 }),
    newCard({ source: 'net_worth', look: 'area', period: 'last_12_months' }),
  ]),
});
