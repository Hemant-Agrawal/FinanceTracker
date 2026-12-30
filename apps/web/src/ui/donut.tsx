import type { Paise } from '@richebutler/contract';
import type { ReactNode } from 'react';
import { t } from '@/lib/i18n';
import { Amount } from '@/ui/amount';

export interface Part {
  label: string;
  value: Paise;
}

const COLOURS = 8;
const RADIUS = 40;
const LENGTH = 2 * Math.PI * RADIUS;
/** A thin gap, so two parts next to each other are always told apart. */
const GAP = 1.5;

/** The largest ones by name. Everything after the eighth is one part. */
function shorten(parts: Part[]): Part[] {
  const sorted = parts.filter(part => part.value > 0).sort((a, b) => b.value - a.value);
  if (sorted.length <= COLOURS) return sorted;
  const rest = sorted.slice(COLOURS - 1).reduce((sum, part) => sum + part.value, 0);
  return [...sorted.slice(0, COLOURS - 1), { label: t('Everything else'), value: rest }];
}

/** What a whole is made of, as a ring with its names beside it. */
export function Donut({ title, parts, children }: { title: string; parts: Part[]; children?: ReactNode }) {
  const shown = shorten(parts);
  const total = shown.reduce((sum, part) => sum + part.value, 0);
  const starts = shown.map((_, index) => shown.slice(0, index).reduce((sum, part) => sum + part.value, 0));
  if (total === 0) return null;
  const colour = (index: number) => `var(--series-${index + 1})`;
  return (
    <figure aria-label={title} className="flex flex-wrap items-center gap-5">
      <div className="relative size-32 shrink-0">
        <svg viewBox="0 0 100 100" aria-hidden="true" className="size-full -rotate-90">
          {shown.map((part, index) => (
            <circle
              key={part.label}
              cx="50"
              cy="50"
              r={RADIUS}
              fill="none"
              strokeWidth="14"
              stroke={colour(index)}
              strokeDasharray={`${Math.max(0.5, (part.value / total) * LENGTH - (shown.length > 1 ? GAP : 0))} ${LENGTH}`}
              strokeDashoffset={(-starts[index]! / total) * LENGTH}
            />
          ))}
        </svg>
        {children && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-small">
            {children}
          </div>
        )}
      </div>
      <ul className="@container flex min-w-40 flex-1 flex-col gap-1.5">
        {shown.map((part, index) => (
          <li key={part.label} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: colour(index) }}
            />
            <span className="min-w-0 flex-1 truncate">{part.label}</span>
            <Amount value={part.value} format="short" className="hidden text-muted @[15rem]:inline" />
            <span className="w-9 text-right font-medium">{Math.round((part.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
