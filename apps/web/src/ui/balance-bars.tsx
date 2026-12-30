import type { Paise } from '@richebutler/contract';
import { t } from '@/lib/i18n';
import { Amount } from '@/ui/amount';
import { Avatar } from '@/ui/avatar';

interface Balance {
  key: string;
  name: string;
  /** Above zero is money to get. Below zero is money to pay. */
  value: Paise;
}

interface BalanceBarsProps {
  /** What it shows, for screen readers. */
  title: string;
  items: Balance[];
  /** What the two sides are called. */
  pays: string;
  gets: string;
}

/** Who gets and who pays, as bars to both sides of one line. The longest one is the largest amount. */
export function BalanceBars({ title, items, pays, gets }: BalanceBarsProps) {
  const most = Math.max(1, ...items.map(item => Math.abs(item.value)));
  const sorted = items.toSorted((a, b) => b.value - a.value);
  // With everyone on the same side, that one gets the room of both.
  const hasBoth = items.some(item => item.value < 0) && items.some(item => item.value > 0);
  const columns = hasBoth ? 'grid-cols-[minmax(0,6.5rem)_1fr_1fr_auto]' : 'grid-cols-[minmax(0,6.5rem)_1fr_auto]';
  const bar = (value: Paise, isLeft: boolean) => (
    <span className={`flex h-3 ${isLeft ? 'justify-end' : ''}`}>
      <span
        className={`h-full ${isLeft ? 'rounded-l-full' : 'rounded-r-full'} ${value > 0 ? 'bg-gain' : 'bg-loss'}`}
        // Also the smallest one can be seen.
        style={{ width: value === 0 ? 0 : `${Math.max(2, (Math.abs(value) / most) * 100)}%` }}
      />
    </span>
  );
  return (
    <figure aria-label={title}>
      <figcaption aria-hidden="true" className={`grid gap-x-2 pb-1 text-small text-muted ${columns}`}>
        <span />
        {hasBoth && <span className="text-right">{pays}</span>}
        <span>{hasBoth || (sorted[0]?.value ?? 0) > 0 ? gets : pays}</span>
        <span className="w-20" />
      </figcaption>
      <ul>
        {sorted.map(({ key, name, value }) => (
          <li key={key} className={`grid min-h-9 items-center gap-x-2 ${columns}`}>
            <span className="flex min-w-0 items-center gap-2">
              <Avatar name={name} size="small" />
              <span className="truncate">{name}</span>
            </span>
            {hasBoth && (
              <span aria-hidden="true" className="-mr-2 border-r border-field-line py-3">
                {bar(Math.min(0, value), true)}
              </span>
            )}
            <span aria-hidden="true" className={hasBoth ? '' : 'border-l border-field-line py-3'}>
              {bar(hasBoth ? Math.max(0, value) : value, false)}
            </span>
            <span
              className={`w-20 text-right font-semibold ${value === 0 ? 'text-muted' : value > 0 ? 'text-gain' : 'text-loss'}`}
            >
              <span className="sr-only">{value === 0 ? t('Settled') : value > 0 ? gets : pays} </span>
              <Amount value={value} />
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
