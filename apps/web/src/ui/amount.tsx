import type { Paise } from '@financetracker/contract';
import { formatMoney, formatShort, formatSigned } from '@/lib/money';
import { usePreferences } from '@/lib/preferences';

/** A total or balance: shows a minus when below zero, but no plus above it. */
const formatTotal = (value: Paise) => (value < 0 ? formatSigned(value) : formatMoney(value));

const FORMATS = { plain: formatMoney, signed: formatSigned, total: formatTotal, short: formatShort };

interface AmountProps {
  value: Paise;
  format?: keyof typeof FORMATS;
  className?: string;
}

/** Every amount goes through here or RollingAmount, so "hide amounts" covers them all. */
export function Amount({ value, format = 'plain', className }: AmountProps) {
  const { amountsHidden } = usePreferences();
  if (amountsHidden) return <HiddenAmount className={className} />;
  return <span className={className}>{FORMATS[format](value)}</span>;
}

function HiddenAmount({ className }: { className?: string }) {
  return (
    <span className={className}>
      <span aria-hidden="true">₹••••</span>
      <span className="sr-only">Amount hidden</span>
    </span>
  );
}

/** For the few large totals only. Digits roll once on load and again when the value changes. */
export function RollingAmount({ value, format = 'total', className }: AmountProps) {
  const { amountsHidden } = usePreferences();
  if (amountsHidden) return <HiddenAmount className={className} />;
  const characters = [...FORMATS[format](value)];
  return (
    <span className={className}>
      <span className="sr-only">{characters.join('')}</span>
      <span aria-hidden="true" className="inline-flex leading-none">
        {characters.map((character, index) => {
          // Keys count from the right, so units stay units when the number gets longer.
          const place = characters.length - index;
          if (!/\d/.test(character)) {
            return (
              <span key={`${place}${character}`} className="whitespace-pre">
                {character}
              </span>
            );
          }
          return (
            <span key={place} className="digit">
              <span style={{ '--digit': character, '--place': index }}>
                {Array.from({ length: 10 }, (_, digit) => (
                  <span key={digit}>{digit}</span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}

export const formatRate = (value: number) => `${value < 0 ? '−' : '+'}${Math.abs(value).toFixed(1)}%`;

/** A gain or loss, with its share of the cost. */
export function Gain({ gain, invested }: { gain: Paise | null; invested: Paise | null }) {
  if (gain === null) return <span className="text-muted">Not known</span>;
  const share = invested ? (gain / invested) * 100 : null;
  return (
    <span className={gain < 0 ? 'text-loss' : 'text-gain'}>
      <Amount value={gain} format="signed" />
      {share !== null && ` (${formatRate(share)})`}
    </span>
  );
}
