import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
  addDays,
  addMonths,
  endOfMonth,
  formatFullDay,
  formatMonth,
  formatShortMonth,
  today,
  WEEKDAYS,
  weekdayOf,
} from '@/lib/date';
import { t } from '@/lib/i18n';
import { Button } from '@/ui/button';

interface MonthGridProps {
  /** Empty when no day is chosen yet. */
  value: string;
  min?: string;
  max?: string;
  onPick: (day: string) => void;
}

const YEARS = 12;
const two = (value: number) => String(value).padStart(2, '0');

/** The same day in another month, or its last day when that month is shorter. */
function moveMonths(day: string, months: number): string {
  const first = addMonths(day, months);
  const last = endOfMonth(first);
  const same = `${first.slice(0, 8)}${day.slice(8)}`;
  return same > last ? last : same;
}

/** A month to choose a day from. Its title leads to all months, and from there to the years. */
export function MonthGrid({ value, min, max, onPick }: MonthGridProps) {
  const isOut = (day: string) => (min !== undefined && day < min) || (max !== undefined && day > max);
  const within = (day: string) => (min && day < min ? min : max && day > max ? max : day);
  const [at, setAt] = useState(() => within(value || today()));
  const [view, setView] = useState<'days' | 'months' | 'years'>('days');
  const grid = useRef<HTMLDivElement>(null);
  const byKeyboard = useRef(false);
  const year = Number(at.slice(0, 4));
  const firstYear = year - (year % YEARS);

  useEffect(() => {
    if (!byKeyboard.current) return;
    byKeyboard.current = false;
    grid.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
  }, [at]);

  const press = (event: KeyboardEvent) => {
    const steps: Record<string, () => string> = {
      ArrowLeft: () => addDays(at, -1),
      ArrowRight: () => addDays(at, 1),
      ArrowUp: () => addDays(at, -7),
      ArrowDown: () => addDays(at, 7),
      Home: () => addDays(at, -weekdayOf(at)),
      End: () => addDays(at, 6 - weekdayOf(at)),
      PageUp: () => moveMonths(at, event.shiftKey ? -12 : -1),
      PageDown: () => moveMonths(at, event.shiftKey ? 12 : 1),
    };
    const next = steps[event.key]?.();
    if (!next) return;
    event.preventDefault();
    byKeyboard.current = true;
    setAt(within(next));
  };

  const step = { days: 1, months: 12, years: 12 * YEARS }[view];
  const title = {
    days: formatMonth(at.slice(0, 7)),
    months: String(year),
    years: `${firstYear}–${firstYear + YEARS - 1}`,
  }[view];
  const first = addMonths(at, 0);
  const start = addDays(first, -weekdayOf(first));
  const large = (key: string, label: string, isChosen: boolean, isDisabled: boolean, onClick: () => void) => (
    <button
      key={key}
      type="button"
      disabled={isDisabled}
      aria-pressed={isChosen}
      onClick={onClick}
      className={`h-11 rounded-control font-medium transition-colors disabled:opacity-30 ${isChosen ? 'bg-accent text-on-accent' : 'hover:bg-hover'}`}
    >
      {label}
    </button>
  );
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <Button look="quiet" icon aria-label={t('Back|calendar')} onClick={() => setAt(moveMonths(at, -step))}>
          <ChevronLeft size={18} />
        </Button>
        <button
          type="button"
          aria-live="polite"
          disabled={view === 'years'}
          onClick={() => setView(view === 'days' ? 'months' : 'years')}
          className="h-(--control-h) rounded-control px-3 font-semibold hover:bg-hover disabled:hover:bg-transparent"
        >
          {title}
        </button>
        <Button look="quiet" icon aria-label={t('Forward|calendar')} onClick={() => setAt(moveMonths(at, step))}>
          <ChevronRight size={18} />
        </Button>
      </div>
      {view === 'days' && (
        <>
          <div aria-hidden="true" className="grid grid-cols-7 pb-1 text-center text-small text-muted">
            {WEEKDAYS.map(name => (
              <span key={name}>{name}</span>
            ))}
          </div>
          <div ref={grid} role="group" aria-label={title} onKeyDown={press} className="grid grid-cols-7 gap-y-0.5">
            {Array.from({ length: 42 }, (_, index) => addDays(start, index)).map(day => {
              const isChosen = day === value;
              const isToday = day === today();
              return (
                <button
                  key={day}
                  type="button"
                  disabled={isOut(day)}
                  tabIndex={day === at ? 0 : -1}
                  aria-label={formatFullDay(day)}
                  aria-pressed={isChosen}
                  aria-current={isToday ? 'date' : undefined}
                  onClick={() => onPick(day)}
                  className={`mx-auto flex size-9 items-center justify-center rounded-full transition-colors disabled:opacity-30 ${
                    isChosen
                      ? 'bg-accent font-semibold text-on-accent'
                      : `hover:bg-hover ${isToday ? 'font-semibold text-accent ring-1 ring-accent ring-inset' : day.slice(0, 7) === at.slice(0, 7) ? '' : 'text-muted opacity-60'}`
                  }`}
                >
                  {Number(day.slice(8))}
                </button>
              );
            })}
          </div>
        </>
      )}
      {view === 'months' && (
        <div className="grid grid-cols-3 gap-1.5">
          {Array.from({ length: 12 }, (_, index) => `${at.slice(0, 4)}-${two(index + 1)}`).map(month =>
            large(
              month,
              formatShortMonth(month),
              month === value.slice(0, 7),
              isOut(`${month}-01`) && isOut(endOfMonth(`${month}-01`)),
              () => {
                setAt(within(moveMonths(at, Number(month.slice(5)) - Number(at.slice(5, 7)))));
                setView('days');
              }
            )
          )}
        </div>
      )}
      {view === 'years' && (
        <div className="grid grid-cols-3 gap-1.5">
          {Array.from({ length: YEARS }, (_, index) => firstYear + index).map(item =>
            large(
              String(item),
              String(item),
              String(item) === value.slice(0, 4),
              isOut(`${item}-01-01`) && isOut(`${item}-12-31`),
              () => {
                setAt(within(moveMonths(at, (item - year) * 12)));
                setView('months');
              }
            )
          )}
        </div>
      )}
    </div>
  );
}
