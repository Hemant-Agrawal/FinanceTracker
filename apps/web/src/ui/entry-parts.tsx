import type { Account, Paise } from '@richebutler/contract';
import { CalendarDays, ChevronDown, Plus, type LucideIcon } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { formatDay, formatFullDay, toDay, today } from '@/lib/date';
import { currencyName, symbolOf, typedMoney } from '@/lib/money';
import { CategoryIcon } from '@/ui/category-icon';
import { Chip } from '@/ui/chip';
import { SelectField } from '@/ui/field';
import { t } from '@/lib/i18n';
import { spaceTitle, categoryTitle, categoryName } from '@/lib/wording';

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
}

/** The one big number of a form. Grows with what is typed. */
export function BigAmount(props: BigAmountProps) {
  const { value, onChange, currency = 'INR', caption, required = true, disabled } = props;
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
        <input
          inputMode="decimal"
          autoComplete="off"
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

export function IconTile({ icon: Icon, tint, small }: { icon: LucideIcon; tint: number; small?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`tint-${tint} inline-flex shrink-0 items-center justify-center rounded-control ${small ? 'size-7' : 'size-9'}`}
    >
      <Icon size={small ? 15 : 18} strokeWidth={1.75} />
    </span>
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

interface CategoryChipsProps {
  names: string[] | undefined;
  value: string;
  /** A few words under the list. */
  hint?: string;
  onChange: (name: string) => void;
  /** Saves a new category. Left out where none can be added. */
  onAdd?: (name: string, done: () => void) => void;
}

export function CategoryChips({ names: offered, value, hint, onChange, onAdd }: CategoryChipsProps) {
  const group = useId();
  // One that was hidden since is still the one of this transaction.
  const names = offered && value && !offered.includes(value) ? [...offered, value] : offered;
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">{t('Category')}</legend>
      {!names && <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-20" />}
      <div className="flex flex-wrap gap-2">
        {names?.map(name => (
          <Chip key={name} type="radio" name={group} checked={value === name} onChange={() => onChange(name)}>
            <CategoryIcon name={name} small />
            {categoryTitle(name)}
          </Chip>
        ))}
        {names && onAdd && (
          <NewCategory
            onAdd={(name, done) =>
              onAdd(name, () => {
                onChange(name);
                done();
              })
            }
          />
        )}
      </div>
      {hint && (
        <p role="status" className="mt-1.5 text-small text-muted">
          {hint}
        </p>
      )}
    </fieldset>
  );
}

/** Becomes a small field right where the category was missing. It is not a form, because it sits inside one. */
function NewCategory({ onAdd }: { onAdd: (name: string, done: () => void) => void }) {
  const [name, setName] = useState<string>();
  if (name === undefined) {
    return (
      <button
        type="button"
        onClick={() => setName('')}
        className="inline-flex min-h-(--control-h) items-center gap-1.5 rounded-full border border-dashed border-field-line px-3.5 text-muted hover:bg-hover hover:text-ink"
      >
        <Plus size={16} aria-hidden="true" />
        {t('New|category')}
      </button>
    );
  }
  const save = () => name.trim() && onAdd(categoryName(name), () => setName(undefined));
  return (
    <span className="inline-flex items-center gap-2">
      <input
        autoFocus
        aria-label={t('Name of the new category')}
        placeholder={t('Such as Pets')}
        maxLength={80}
        value={name}
        onChange={event => setName(event.target.value)}
        onKeyDown={event => {
          if (event.key === 'Enter') {
            event.preventDefault();
            save();
          }
          if (event.key === 'Escape') {
            // Only leaves this field, not the dialog around it.
            event.stopPropagation();
            setName(undefined);
          }
        }}
        className="h-(--control-h) w-40 rounded-full border border-field-line bg-surface px-3.5 placeholder:text-muted max-md:text-base"
      />
      <button type="button" onClick={save} className="min-h-(--control-h) px-1 font-semibold text-accent">
        {t('Add')}
      </button>
    </span>
  );
}

function daysFromToday(days: number): string {
  const now = new Date();
  return toDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days));
}

interface DayChipsProps {
  legend?: string;
  value: string;
  onChange: (day: string) => void;
  /** Days to tap. Today and yesterday when left out. */
  quick?: { label: string; day: string }[];
  disabled?: boolean;
  max?: string;
}

export const TODAY_OR_TOMORROW = () => [
  { label: t('Today'), day: today() },
  { label: t('Tomorrow'), day: daysFromToday(1) },
];

/** `value` may be empty when no day is needed. */
export function DayChips({ legend = t('When'), value, onChange, quick, disabled, max }: DayChipsProps) {
  const id = useId();
  const days = quick ?? [
    { label: t('Today'), day: today() },
    { label: t('Yesterday'), day: daysFromToday(-1) },
  ];
  const isOther = days.every(item => item.day !== value);
  const inThisYear = value.slice(0, 4) === today().slice(0, 4);
  return (
    <fieldset disabled={disabled} className="disabled:opacity-60">
      <legend className="mb-1.5 font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {days.map(({ label, day }) => (
          <Chip key={label} type="radio" name={`${id}day`} checked={value === day} onChange={() => onChange(day)}>
            <span className="pl-2">{label}</span>
          </Chip>
        ))}
        <label
          htmlFor={id}
          className={`relative inline-flex min-h-(--control-h) items-center gap-2 rounded-full border px-3.5 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${isOther && value ? 'border-accent bg-accent-soft font-semibold text-accent' : 'border-line bg-surface'}`}
        >
          <CalendarDays size={16} aria-hidden="true" />
          <span aria-hidden="true">
            {isOther && value ? (inThisYear ? formatDay(value) : formatFullDay(value)) : t('Pick a day')}
          </span>
          <span className="sr-only">{t('Another day')}</span>
          <input
            id={id}
            type="date"
            max={max}
            value={value}
            onChange={event => event.target.value && onChange(event.target.value)}
            onClick={event => event.currentTarget.showPicker?.()}
            className="absolute inset-0 cursor-pointer opacity-0"
          />
        </label>
      </div>
    </fieldset>
  );
}

interface AccountSelectProps {
  label: string;
  accounts: Account[];
  value: string;
  onChange: (id: string) => void;
  hint?: ReactNode;
  disabled?: boolean;
}

export function AccountSelect({ label, accounts, value, onChange, hint, disabled }: AccountSelectProps) {
  const several = new Set(accounts.map(item => item.spaceId)).size > 1;
  return (
    <SelectField
      label={label}
      value={value}
      disabled={disabled}
      onChange={event => onChange(event.target.value)}
      hint={hint}
    >
      {accounts.map(item => (
        <option key={item.id} value={item.id}>
          {several ? `${item.name} (${spaceTitle(item.spaceName)})` : item.name}
        </option>
      ))}
    </SelectField>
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
