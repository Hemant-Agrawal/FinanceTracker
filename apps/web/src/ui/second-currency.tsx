import type { Paise } from '@richebutler/contract';
import { useCurrencies, useCurrentUser } from '@/data/api';
import { rich } from '@/lib/i18n';
import { inCurrency } from '@/lib/money';
import { Amount } from '@/ui/amount';

/** What a total is about in the currency someone chose in their profile. Everything is still kept in rupees. */
export function InOwnCurrency({ value, className = '' }: { value: Paise; className?: string }) {
  const { currency } = useCurrentUser();
  const found = useCurrencies(currency !== 'INR').data?.find(item => item.code === currency);
  if (!found?.daily) return null;
  const foreign = { currency, decimals: found.decimals, amount: inCurrency(value, found.decimals, found.daily.rate) };
  return (
    <p className={`text-small text-muted ${className}`}>
      {rich('About {amount}', { amount: <Amount value={value} foreign={foreign} format="total" /> })}
    </p>
  );
}
