import { addMonths, endOfMonth, today } from '@/lib/date';
import { t } from '@/lib/i18n';

export interface Period {
  label: string;
  from: string;
  to: string;
}

/** The times people ask about most. The last one is the financial year, from April to March. */
export function periods(): Period[] {
  const now = today();
  const month = addMonths(now, 0);
  const april = `${now.slice(0, 4)}-04-01`;
  const year = now < april ? addMonths(april, -12) : april;
  const until = (first: string, months: number) => ({ from: first, to: endOfMonth(addMonths(first, months - 1)) });
  return [
    { label: t('This month'), ...until(month, 1) },
    { label: t('Last month'), ...until(addMonths(month, -1), 1) },
    { label: t('Last 3 months'), ...until(addMonths(month, -2), 3) },
    { label: t('This financial year'), ...until(year, 12) },
  ];
}

export const thisYear = (): Period => periods().at(-1)!;
