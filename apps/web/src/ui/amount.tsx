import type { ForeignAmount, Paise } from '@richebutler/contract';
import { formatForeign, formatMoney, formatShort, formatSigned } from '@/lib/money';
import { usePreferences } from '@/lib/preferences';
import { t } from '@/lib/i18n';

/** A total or balance: shows a minus when below zero, but no plus above it. */
const formatTotal = (value: Paise) => (value < 0 ? formatSigned(value) : formatMoney(value));

const FORMATS = { plain: formatMoney, signed: formatSigned, total: formatTotal, short: formatShort };

function textOf(value: Paise, format: keyof typeof FORMATS, foreign?: ForeignAmount | null): string {
  if (!foreign) return FORMATS[format](value);
  const { amount } = foreign;
  const sign = format === 'plain' || amount === 0 ? '' : amount < 0 ? '−' : format === 'signed' ? '+' : '';
  return `${sign}${formatForeign(foreign)}`;
}

interface AmountProps {
  value: Paise;
  /** Shown instead of the rupees, for money that is in another currency. */
  foreign?: ForeignAmount | null;
  format?: keyof typeof FORMATS;
  className?: string;
}

/** Every amount goes through here or RollingAmount, so "hide amounts" covers them all. */
export function Amount({ value, foreign, format = 'plain', className }: AmountProps) {
  const { amountsHidden } = usePreferences();
  if (amountsHidden) return <HiddenAmount className={className} />;
  return <span className={className}>{textOf(value, format, foreign)}</span>;
}

function HiddenAmount({ className }: { className?: string }) {
  return (
    <span className={className}>
      <span aria-hidden="true">₹••••</span>
      <span className="sr-only">{t('Amount hidden')}</span>
    </span>
  );
}

/** As a reader counts them. A Hindi letter and its signs are several characters that must stay together. */
const segmenter = new Intl.Segmenter();
const lettersOf = (text: string) => Array.from(segmenter.segment(text), part => part.segment);

/** For the few large totals only. Digits roll once on load and again when the value changes. */
export function RollingAmount({ value, foreign, format = 'total', className }: AmountProps) {
  const { amountsHidden } = usePreferences();
  if (amountsHidden) return <HiddenAmount className={className} />;
  const characters = lettersOf(textOf(value, format, foreign));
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
  if (gain === null) return <span className="text-muted">{t('Not known')}</span>;
  const share = invested ? (gain / invested) * 100 : null;
  return (
    <span className={gain < 0 ? 'text-loss' : 'text-gain'}>
      <Amount value={gain} format="signed" />
      {share !== null && ` (${formatRate(share)})`}
    </span>
  );
}
