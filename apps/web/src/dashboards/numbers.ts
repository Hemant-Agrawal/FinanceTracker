import type { CardData } from '@richebutler/contract';
import { useMemo } from 'react';
import { formatMoney } from '@/lib/money';
import { usePreferences } from '@/lib/preferences';
import { NUMBERS } from '@/lib/i18n';

const count = new Intl.NumberFormat(NUMBERS);
const compact = new Intl.NumberFormat(NUMBERS, { notation: 'compact', maximumFractionDigits: 1 });
const minus = (value: number) => (value < 0 ? '−' : '');

/** Numbers as text, for charts. "Hide amounts" covers them too. */
export function useNumbers(unit: CardData['unit']) {
  const { amountsHidden } = usePreferences();
  return useMemo(() => {
    if (unit === 'count')
      return { full: (value: number) => count.format(value), axis: (value: number) => compact.format(value) };
    if (amountsHidden) return { full: () => '₹••••', axis: () => '••' };
    return {
      full: (value: number) => `${minus(value)}${formatMoney(value)}`,
      axis: (value: number) => `${minus(value)}₹${compact.format(Math.abs(value) / 100)}`,
    };
  }, [unit, amountsHidden]);
}
