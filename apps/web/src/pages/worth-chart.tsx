import type { ChartRange } from '@richebutler/contract';
import { ToggleGroup } from 'radix-ui';
import { useState, type ReactNode } from 'react';
import { useWorthHistory, type WorthQuery } from '@/data/api';
import { formatFullDay } from '@/lib/date';
import { rich, t } from '@/lib/i18n';
import { Amount } from '@/ui/amount';
import { LineChart } from '@/ui/line-chart';

const RANGES: { value: ChartRange; label: string; name: string }[] = [
  { value: '1d', label: t('1D'), name: t('1 day') },
  { value: '1w', label: t('1W'), name: t('1 week') },
  { value: '1m', label: t('1M'), name: t('1 month') },
  { value: '6m', label: t('6M'), name: t('{rest} months', { rest: 6 }) },
  { value: '1y', label: t('1Y'), name: t('1 year') },
  { value: '5y', label: t('5Y'), name: t('{years} years', { years: 5 }) },
  { value: 'all', label: t('All|time'), name: t('Since the start') },
];

/** What something was worth over time, with a choice of how far back. Nothing until there are two days to compare. */
export function useWorthChart(query: WorthQuery): ReactNode {
  const [range, setRange] = useState<ChartRange>('1y');
  const { data, isPlaceholderData } = useWorthHistory(query, range);
  if (!data || data.length < 2) return null;
  const points = data.map(point => ({ label: formatFullDay(point.date), value: point.owned - point.owed }));
  const { label, value: start } = points[0]!;
  const change = points.at(-1)!.value - start;
  return (
    <div>
      <div className={`transition-opacity ${isPlaceholderData ? 'opacity-50' : ''}`}>
        <LineChart title={t('Worth since {label}', { label })} points={points}>
          {change === 0
            ? t('The same as on {label}', { label })
            : rich('{amount} {word} than on {label}', {
                amount: (
                  <Amount
                    value={Math.abs(change)}
                    className={`font-semibold ${change < 0 ? 'text-loss' : 'text-gain'}`}
                  />
                ),
                word: change < 0 ? t('less') : t('more'),
                label,
              })}
        </LineChart>
      </div>
      <ToggleGroup.Root
        type="single"
        aria-label={t('How far back')}
        value={range}
        onValueChange={next => next && setRange(next as ChartRange)}
        className="mt-3 grid max-w-md grid-cols-7 gap-0.5"
      >
        {RANGES.map(item => (
          <ToggleGroup.Item
            key={item.value}
            value={item.value}
            aria-label={item.name}
            title={item.name}
            className="h-(--control-h-small) rounded-full text-small font-semibold text-muted transition-colors hover:bg-hover hover:text-ink data-[state=on]:bg-accent-soft data-[state=on]:text-accent"
          >
            {item.label}
          </ToggleGroup.Item>
        ))}
      </ToggleGroup.Root>
    </div>
  );
}
