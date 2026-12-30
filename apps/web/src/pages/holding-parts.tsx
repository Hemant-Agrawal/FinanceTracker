import type { Holding, HoldingEntryType, Units } from '@richebutler/contract';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useHoldingEntries, useRemoveHandEntry } from '@/data/api';
import { formatFullDay } from '@/lib/date';
import { t } from '@/lib/i18n';
import { usePreferences } from '@/lib/preferences';
import { HandEntryForm } from '@/pages/stock-forms';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Problem } from '@/ui/field';

const units = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 3, maximumFractionDigits: 4 });
const shares = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 4 });
export const price = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 4 });

const TYPES: Record<HoldingEntryType, string> = {
  opening: t('Earlier units'),
  buy: t('Bought'),
  sip: 'SIP',
  switch_in: t('Switched in'),
  reinvest: t('Reinvested'),
  bonus: t('Bonus'),
  split: t('Split|shares'),
  sell: t('Sold'),
  switch_out: t('Switched out'),
  reversal: t('Reversed'),
  payout: t('Payout'),
  charge: t('Charge'),
};

export function UnitCount({ value, whole }: { value: Units; whole?: boolean }) {
  const { amountsHidden } = usePreferences();
  return amountsHidden ? '••••' : (whole ? shares : units).format(value / 10_000);
}

/** Every purchase, sale and payout, newest first. */
export function HoldingHistory({ item }: { item: Holding }) {
  const { data, error } = useHoldingEntries(item.id);
  const remove = useRemoveHandEntry(item.id);
  const [adding, setAdding] = useState(false);
  const isStock = item.kind === 'stock';
  if (adding) return <HandEntryForm target={{ holdingId: item.id }} onDone={() => setAdding(false)} />;
  return (
    <>
      {isStock && item.canEdit && (
        <Button className="mb-2" onClick={() => setAdding(true)}>
          <Plus size={16} />
          {t('Add trade, split or dividend')}
        </Button>
      )}
      <Problem error={error ?? remove.error} />
      {!data && !error && <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-40 rounded-card" />}
      <ul className="divide-y divide-line">
        {data?.map(entry => (
          <li key={entry.id} className="flex items-center gap-3 py-2">
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{TYPES[entry.type]}</span>
              <span className="block text-small text-muted">
                {formatFullDay(entry.date)}
                {entry.text !== TYPES[entry.type] && `, ${entry.text}`}
              </span>
            </span>
            <span className="shrink-0 text-right">
              {entry.amount !== null && <Amount value={Math.abs(entry.amount)} className="block" />}
              {entry.units !== null && (
                <span className="block text-small text-muted">
                  {entry.units < 0 ? '−' : '+'}
                  <UnitCount value={Math.abs(entry.units)} whole={isStock} /> {isStock ? t('shares') : t('units')}
                </span>
              )}
            </span>
            {entry.byHand && item.canEdit && (
              <Button
                small
                icon
                look="quiet"
                aria-label={t('Remove {value} of {date}', {
                  value: TYPES[entry.type],
                  date: formatFullDay(entry.date),
                })}
                disabled={remove.isPending}
                onClick={() => {
                  if (window.confirm(t('Remove this entry?'))) remove.mutate(entry.id);
                }}
              >
                <Trash2 size={14} />
              </Button>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
