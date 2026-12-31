import type { EntryType, Paise } from '@richebutler/contract';
import { ChevronDown, type LucideIcon } from 'lucide-react';
import { useId, useRef, useState, type ReactNode } from 'react';
import { currencyName, isSum, sumMoney, symbolOf, typedMoney } from '@/lib/money';
import { Chip } from '@/ui/chip';
import { MoneyInput } from '@/ui/money-input';
import { IconTile } from '@/ui/icon-tile';
import { t } from '@/lib/i18n';

// Pieces for adding and changing money: one big number, and choices to tap.

/** An amount as it is typed, for a field that already has one. */
export const typed = (amount: Paise | null | undefined) => (amount == null ? '' : typedMoney(amount));

interface BigAmountProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  /** Rupees when left out. */
  currency?: string;
  /** Shown above when the number needs an explanation. */
  caption?: string;
  required?: boolean;
  disabled?: boolean;
  /** Lets someone type 100+200. The form reads it with sumMoney. */
  sums?: boolean;
}

/** The one big number of a form. Grows with what is typed. */
export function BigAmount(props: BigAmountProps) {
  const { value, onChange, currency = 'INR', caption, required = true, disabled, sums } = props;
  const input = useRef<HTMLInputElement>(null);
  const total = sums && isSum(value) ? sumMoney(value) : null;
  const label = props.label ?? t('Amount in {currencyName}', { currencyName: currencyName(currency) });
  // Only an empty one takes the focus. Otherwise a phone would open its keyboard over what is there.
  const [startsEmpty] = useState(value === '');
  return (
    <div className="flex flex-col items-center">
      {caption && <p className="text-muted">{caption}</p>}
      <label className="flex max-w-full items-baseline justify-center gap-1 overflow-hidden py-1">
        <span className="sr-only">{label}</span>
        <span aria-hidden="true" className="text-[28px] font-semibold text-muted">
          {symbolOf(currency)}
        </span>
        <MoneyInput
          ref={input}
          sums={sums}
          currency={currency}
          onBlur={() => total !== null && total > 0 && onChange(typedMoney(total))}
          required={required}
          disabled={disabled}
          autoFocus={startsEmpty}
          placeholder="0"
          value={value}
          onChange={event => onChange(event.target.value)}
          // For browsers that cannot size a field to its text yet.
          size={Math.max(1, value.length)}
          // Smaller once it gets long, so a zero too many is still seen.
          className={`field-sizing-content max-w-full min-w-6 bg-transparent leading-[52px] font-semibold outline-none placeholder:text-field-line disabled:text-muted ${value.length > 11 ? 'text-[24px]' : 'text-[40px]'}`}
        />
      </label>
      {sums && (
        <div className="flex min-h-7 items-center gap-1.5">
          {(['+', '−'] as const).map(sign => (
            <button
              key={sign}
              type="button"
              aria-label={sign === '+' ? t('Add another amount') : t('Take an amount off')}
              // The amount keeps the cursor, so a phone keeps its keyboard.
              onPointerDown={event => event.preventDefault()}
              onClick={() => {
                if (value.trim()) onChange(`${value.trim().replace(/[+\-−]$/, '')}${sign}`);
                input.current?.focus();
              }}
              className="flex size-7 items-center justify-center rounded-full bg-surface text-section font-semibold text-muted hover:text-ink"
            >
              {sign}
            </button>
          ))}
          {total !== null && (
            <span aria-live="polite" className="pl-1 text-section font-semibold">
              = {symbolOf(currency)}
              {typedMoney(total)}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

interface LineInputProps {
  name: string;
  hint: string;
  defaultValue?: string;
  maxLength?: number;
  value?: string;
  onChange?: (value: string) => void;
}

/** The one line of text that says what it is. The hint inside is also its name for screen readers. */
export function LineInput({ name, hint, defaultValue, maxLength = 200, value, onChange }: LineInputProps) {
  return (
    <input
      name={name}
      aria-label={hint}
      placeholder={hint}
      required
      maxLength={maxLength}
      autoComplete="off"
      {...(onChange ? { value, onChange: event => onChange(event.target.value) } : { defaultValue })}
      className="h-11 w-full rounded-control border border-field-line bg-surface px-3 text-center text-section placeholder:text-muted"
    />
  );
}

export interface Tile<T extends string> {
  value: T;
  label: string;
  icon: LucideIcon;
  tint: number;
}

interface TileChoiceProps<T extends string> {
  legend: string;
  tiles: Tile<T>[];
  value: T | undefined;
  onChange: (value: T) => void;
}

/** A handful of kinds, each with a picture. */
export function TileChoice<T extends string>({ legend, tiles, value, onChange }: TileChoiceProps<T>) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">{legend}</legend>
      <div className="grid grid-cols-3 gap-2">
        {tiles.map(tile => (
          <label
            key={tile.value}
            className="flex cursor-pointer flex-col items-center gap-1.5 rounded-card border border-line px-1 py-2.5 text-center text-small transition-colors select-none hover:bg-hover has-checked:border-accent has-checked:bg-accent-soft has-checked:font-semibold has-checked:text-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name={name}
              checked={value === tile.value}
              onChange={() => onChange(tile.value)}
              className="sr-only"
            />
            <IconTile icon={tile.icon} tint={tile.tint} />
            {tile.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface TextChipsProps<T extends string> {
  legend: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** A few short choices next to each other. */
export function TextChips<T extends string>({ legend, options, value, onChange }: TextChipsProps<T>) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(option => (
          <Chip
            key={option.value}
            type="radio"
            name={name}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          >
            <span className="pl-2">{option.label}</span>
          </Chip>
        ))}
      </div>
    </fieldset>
  );
}

/** Settings that most people never need. Its fields are sent along even while it is closed. */
export function MoreOptions({ children, summary }: { children: ReactNode; summary?: string }) {
  return (
    <details className="group rounded-card border border-line">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-card px-3 py-2.5 hover:bg-hover">
        <span className="font-semibold">{t('More options')}</span>
        {summary && <span className="min-w-0 truncate text-small text-muted">{summary}</span>}
        <ChevronDown
          size={16}
          aria-hidden="true"
          className="ml-auto shrink-0 text-muted transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="flex flex-col gap-4 border-t border-line p-3">{children}</div>
    </details>
  );
}

const TONES = { expense: 'tone-out', income: 'tone-in', transfer: 'tone-moved' };

/** The top of a form about money: how much and what for, in a soft shade of the colour its amount gets in the list. */
export function MoneyPanel({ type, children }: { type: EntryType; children: ReactNode }) {
  return (
    <div
      data-wide
      className={`flex flex-col items-center gap-2 rounded-card px-4 pt-4 pb-5 transition-colors ${TONES[type]}`}
    >
      {children}
    </div>
  );
}

/** Choices next to each other where there is room, such as the day and the account. */
export function Tiles({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[repeat(auto-fit,minmax(180px,1fr))]">{children}</div>;
}

/** Stays in reach at the bottom of a long form. */
export function FormEnd({ children }: { children: ReactNode }) {
  return (
    <div className="sticky -bottom-5 z-10 -mx-5 -mb-5 flex flex-col gap-3 border-t border-line bg-surface px-5 py-3">
      {children}
    </div>
  );
}

/** The two buttons at the end of a form. */
export function FormButtons({ label, busy, onCancel }: { label: string; busy: boolean; onCancel?: () => void }) {
  return (
    <div className="flex gap-2">
      <SubmitButton label={label} busy={busy} />
      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          className="h-11 rounded-control border border-line px-4 font-semibold hover:bg-hover"
        >
          {t('Cancel')}
        </button>
      )}
    </div>
  );
}

function SubmitButton({ label, busy }: { label: string; busy: boolean }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="h-11 min-w-0 flex-1 truncate rounded-control bg-accent px-4 font-semibold text-on-accent transition-opacity hover:opacity-90 disabled:opacity-40"
    >
      {label}
    </button>
  );
}
