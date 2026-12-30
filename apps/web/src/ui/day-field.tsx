import { CalendarDays, ChevronDown } from 'lucide-react';
import { Popover } from 'radix-ui';
import { useId, useState, type ReactNode } from 'react';
import { addDays, formatFullDay, today } from '@/lib/date';
import { t } from '@/lib/i18n';
import { MonthGrid } from '@/ui/month-grid';
import { TILE, TileText } from '@/ui/tile';

interface DayFieldProps {
  label?: string;
  /** Left out in forms that are read by name. May be empty when no day is needed. */
  value?: string;
  defaultValue?: string;
  name?: string;
  onChange?: (day: string) => void;
  /** Days to tap above the month. Today and yesterday when left out. */
  quick?: { label: string; day: string }[];
  /** With a way to take the day away again. */
  optional?: boolean;
  disabled?: boolean;
  min?: string;
  max?: string;
  hint?: ReactNode;
  /** A tile for the main choices of a form, a field among other fields, or a button above a list. */
  look?: 'tile' | 'field' | 'button';
}

export const TODAY_OR_TOMORROW = () => [
  { label: t('Today'), day: today() },
  { label: t('Tomorrow'), day: addDays(today(), 1) },
];

/** Always says the whole date. The calendar opens from it, with the days people choose most above. */
export function DayField(props: DayFieldProps) {
  const { label = t('Date'), name, onChange, optional, disabled, min, max, hint, look = 'tile' } = props;
  const id = useId();
  const [isOpen, setOpen] = useState(false);
  const [own, setOwn] = useState(props.defaultValue ?? '');
  const value = props.value ?? own;
  const pick = (day: string) => {
    setOwn(day);
    onChange?.(day);
    setOpen(false);
  };
  const usual = props.quick ?? [
    { label: t('Today'), day: today() },
    { label: t('Yesterday'), day: addDays(today(), -1) },
  ];
  const quick = [...usual, ...(optional ? [{ label: t('No date'), day: '' }] : [])].filter(
    ({ day }) => day === '' || !((min && day < min) || (max && day > max))
  );
  const text = value ? formatFullDay(value) : (quick.find(item => item.day === '')?.label ?? t('Pick a day'));
  return (
    <div className="min-w-0">
      {look === 'field' && (
        <span id={`${id}label`} className="mb-1 block font-semibold">
          {label}
        </span>
      )}
      {name && <input type="hidden" name={name} value={value} />}
      <Popover.Root open={isOpen} onOpenChange={setOpen} modal>
        <Popover.Trigger
          id={id}
          disabled={disabled}
          aria-labelledby={look === 'field' ? `${id}label ${id}` : undefined}
          aria-describedby={hint ? `${id}hint` : undefined}
          className={
            look === 'tile'
              ? TILE
              : look === 'button'
                ? 'inline-flex h-(--control-h) items-center gap-1.5 rounded-control border border-line bg-surface px-3 font-semibold whitespace-nowrap hover:bg-hover'
                : 'flex h-(--control-h) w-full items-center gap-2 rounded-control border border-field-line bg-surface px-3 text-left disabled:opacity-50 max-md:text-base'
          }
        >
          {look === 'tile' ? (
            <TileText icon={CalendarDays} tint={5} label={label} value={text} />
          ) : (
            <>
              {look === 'button' ? (
                <span className="font-normal text-muted">{label}</span>
              ) : (
                <CalendarDays size={16} aria-hidden="true" className="shrink-0 text-muted" />
              )}
              <span className={`min-w-0 flex-1 truncate ${value ? '' : 'text-muted'}`}>{text}</span>
            </>
          )}
          <ChevronDown size={16} aria-hidden="true" className="shrink-0 text-muted" />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="start"
            sideOffset={6}
            collisionPadding={8}
            aria-label={label}
            onOpenAutoFocus={event => {
              // Starts on the chosen day, not on the first button.
              const day = (event.currentTarget as HTMLElement).querySelector<HTMLElement>('[tabindex="0"]');
              if (!day) return;
              event.preventDefault();
              day.focus();
            }}
            className="float-enter z-50 max-h-(--radix-popover-content-available-height) w-[300px] overflow-y-auto rounded-card border border-line bg-surface p-3 shadow-float"
          >
            <div className="mb-2 flex flex-wrap gap-1.5">
              {quick.map(({ label: name, day }) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={value === day}
                  onClick={() => pick(day)}
                  className={`h-(--control-h-small) rounded-full border px-3 font-medium transition-colors ${value === day ? 'border-accent bg-accent-soft text-accent' : 'border-line hover:bg-hover'}`}
                >
                  {name}
                </button>
              ))}
            </div>
            <MonthGrid value={value} min={min} max={max} onPick={pick} />
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      {hint && (
        <p id={`${id}hint`} className="mt-1 text-small text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
