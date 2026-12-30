import type { RewardKind, Transaction } from '@richebutler/contract';
import { usePreferences } from '@/lib/preferences';
import { t } from '@/lib/i18n';
import { Amount } from '@/ui/amount';

const number = new Intl.NumberFormat('en-IN');

/** Cashback is money. Points are counted, and hidden together with the amounts. */
export function Reward({ kind, value, className }: { kind: RewardKind; value: number; className?: string }) {
  const { amountsHidden } = usePreferences();
  if (kind === 'cashback') return <Amount value={value} className={className} />;
  return (
    <span className={className}>
      {amountsHidden ? '••••' : number.format(Math.abs(value))} {Math.abs(value) === 1 ? t('point') : t('points')}
    </span>
  );
}

/** What a payment by card gave back, and how much of it that is. Nothing for a payment that has no part in it. */
export function RewardOf({ row, className = '' }: { row: Transaction; className?: string }) {
  const { reward } = row;
  if (!reward || row.amount === 0) return null;
  const percent = Number(((Math.abs(reward.worth) / Math.abs(row.amount)) * 100).toFixed(1));
  if (reward.amount === 0) {
    return <span className={`text-muted ${className}`}>{t('No reward')}</span>;
  }
  return (
    <span className={`whitespace-nowrap ${reward.amount < 0 ? 'text-loss' : 'text-gain'} ${className}`}>
      {reward.amount < 0 ? '−' : '+'}
      <Reward kind={reward.kind} value={reward.amount} /> <span className="opacity-80">({percent}%)</span>
    </span>
  );
}
