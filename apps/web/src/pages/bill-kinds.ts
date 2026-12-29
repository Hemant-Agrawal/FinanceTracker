import type { BillKind } from '@richebutler/contract';
import { ReceiptText, Tv, TrendingUp, Landmark, ShieldCheck, CreditCard, Coins } from 'lucide-react';
import { t } from '@/lib/i18n';
import type { Tile } from '@/ui/entry-parts';

export const KINDS: Tile<BillKind>[] = [
  { value: 'bill', label: t('Bill'), icon: ReceiptText, tint: 0 },
  { value: 'subscription', label: t('Subscription'), icon: Tv, tint: 3 },
  { value: 'sip', label: 'SIP', icon: TrendingUp, tint: 1 },
  { value: 'emi', label: 'EMI', icon: Landmark, tint: 2 },
  { value: 'insurance', label: t('Insurance'), icon: ShieldCheck, tint: 5 },
  { value: 'card', label: t('Card payment'), icon: CreditCard, tint: 4 },
  { value: 'income', label: t('Income'), icon: Coins, tint: 1 },
];
export const kindOf = (kind: BillKind) => KINDS.find(item => item.value === kind)!;
