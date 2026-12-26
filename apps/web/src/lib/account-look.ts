import type { Account, AccountKind } from '@financetracker/contract';
import {
  Banknote,
  ChartCandlestick,
  CreditCard,
  HandCoins,
  Landmark,
  Split,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { ASSET_KINDS } from '@/pages/asset-parts';
import type { Tile } from '@/ui/entry-parts';

/** Kinds someone can add as a plain account. Loans are added with their details, under net worth. */
export const ACCOUNT_KINDS: Tile<Exclude<AccountKind, 'loan'>>[] = [
  { value: 'bank', label: 'Bank account', icon: Landmark, tint: 0 },
  { value: 'cash', label: 'Cash', icon: Banknote, tint: 1 },
  { value: 'card', label: 'Credit card', icon: CreditCard, tint: 4 },
  { value: 'investment', label: 'Investment', icon: TrendingUp, tint: 3 },
  { value: 'other', label: 'Other', icon: Wallet, tint: 5 },
];

/** What an account is for says more than its kind, once that is known. */
export function lookOf({ kind, holds }: Pick<Account, 'kind' | 'holds'>): {
  label: string;
  icon: LucideIcon;
  tint: number;
} {
  if (holds === 'fund') return { label: 'Mutual funds', icon: TrendingUp, tint: 1 };
  if (holds === 'stock') return { label: 'Stocks and ETFs', icon: ChartCandlestick, tint: 3 };
  if (holds === 'split') return { label: 'Between you and the others', icon: Split, tint: 5 };
  if (holds) return ASSET_KINDS[holds];
  return ACCOUNT_KINDS.find(item => item.value === kind) ?? { label: 'Loan', icon: HandCoins, tint: 4 };
}
