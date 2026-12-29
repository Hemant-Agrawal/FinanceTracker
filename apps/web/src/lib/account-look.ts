import { t } from '@/lib/i18n';
import type { Account, AccountKind } from '@richebutler/contract';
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
  { value: 'bank', label: t('Bank account'), icon: Landmark, tint: 0 },
  { value: 'cash', label: t('Cash'), icon: Banknote, tint: 1 },
  { value: 'card', label: t('Credit card'), icon: CreditCard, tint: 4 },
  { value: 'investment', label: t('Investment'), icon: TrendingUp, tint: 3 },
  { value: 'other', label: t('Other'), icon: Wallet, tint: 5 },
];

/** What an account is for says more than its kind, once that is known. */
export function lookOf({ kind, holds }: Pick<Account, 'kind' | 'holds'>): {
  label: string;
  icon: LucideIcon;
  tint: number;
} {
  if (holds === 'fund') return { label: t('Mutual funds'), icon: TrendingUp, tint: 1 };
  if (holds === 'stock') return { label: t('Stocks and ETFs'), icon: ChartCandlestick, tint: 3 };
  if (holds === 'split') return { label: t('Between you and the others'), icon: Split, tint: 5 };
  if (holds) return ASSET_KINDS[holds];
  return ACCOUNT_KINDS.find(item => item.value === kind) ?? { label: t('Loan'), icon: HandCoins, tint: 4 };
}
