import type { TransactionMark, TransactionQuery } from '@richebutler/contract';
import {
  Banknote,
  Calendar,
  CircleHelp,
  House,
  Paperclip,
  SlidersHorizontal,
  Split,
  Undo2,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { useAccounts, useCategoriesIn, useCurrentUser, useTags } from '@/data/api';
import { formatFullDay } from '@/lib/date';
import { periods } from '@/lib/periods';
import { formatMoney, parseMoney } from '@/lib/money';
import { t } from '@/lib/i18n';
import { byTitle, categoryTitle, spaceTitle } from '@/lib/wording';
import { NO_FILTERS, type Changes } from '@/pages/transaction-query';
import { lookOf } from '@/lib/account-look';
import { MoneyInput } from '@/ui/money-input';
import { inGroups } from '@/ui/account-select';
import { Button } from '@/ui/button';
import { DayField } from '@/ui/day-field';
import { IconTile } from '@/ui/icon-tile';
import { CategoryIcon } from '@/ui/category-icon';
import { Dialog } from '@/ui/dialog';
import { FilterPill } from '@/ui/filter-pill';

interface FilterProps {
  query: TransactionQuery;
  onChange: (changes: Changes) => void;
}

const TYPES: { value: TransactionQuery['type']; label: string }[] = [
  { value: 'all', label: t('All') },
  { value: 'expense', label: t('Spent') },
  { value: 'income', label: t('Received') },
  { value: 'transfer', label: t('Moved') },
];

const money = (rupees: number) => formatMoney(rupees * 100);
/** In rupees. */
const AMOUNTS: { label: string; min?: number; max?: number }[] = [
  { label: t('Up to {amount}', { amount: money(500) }), max: 500 },
  { label: t('{from} to {to}', { from: money(500), to: money(2000) }), min: 500, max: 2000 },
  { label: t('{from} to {to}', { from: money(2000), to: money(10_000) }), min: 2000, max: 10_000 },
  { label: t('{amount} or more', { amount: money(10_000) }), min: 10_000 },
];
const inPaise = (rupees: number | undefined) => (rupees === undefined ? undefined : rupees * 100);
const isAmount = (query: TransactionQuery, { min, max }: (typeof AMOUNTS)[number]) =>
  query.min === inPaise(min) && query.max === inPaise(max);
const amountChange = ({ min, max }: { min?: number; max?: number }): Changes => ({
  min: min === undefined ? '' : String(min),
  max: max === undefined ? '' : String(max),
});

/** What can be special about a transaction. Splitting and families are left out for someone without any. */
function useMarks(): { value: TransactionMark; label: string; icon: LucideIcon }[] {
  const { spaces, features } = useCurrentUser();
  return [
    ...(features.splitting ? [{ value: 'split' as const, label: t('Split'), icon: Split }] : []),
    ...(spaces.some(item => item.kind === 'family')
      ? [{ value: 'family' as const, label: t('Paid for family'), icon: House }]
      : []),
    { value: 'refund', label: t('Refunds'), icon: Undo2 },
    { value: 'files', label: t('With files'), icon: Paperclip },
    { value: 'review', label: t('To check'), icon: CircleHelp },
  ];
}

const toggled = (list: string[] | undefined, item: string) =>
  list?.includes(item) ? list.filter(other => other !== item) : [...(list ?? []), item];

/** Everything that is narrowed down now, each with the way to undo only that. */
function useApplied(query: TransactionQuery): { label: string; isQuick?: boolean; undo: Changes }[] {
  const { spaces } = useCurrentUser();
  const accounts = useAccounts('all');
  const marks = useMarks();
  const applied: ReturnType<typeof useApplied> = [];
  const space = spaces.find(item => item.id === query.space);
  if (space) applied.push({ label: spaceTitle(space.name), undo: { space: '' } });
  const type = TYPES.find(item => item.value === query.type && item.value !== 'all');
  if (type) applied.push({ label: type.label, undo: { type: '' } });
  if (query.from || query.to) {
    const known = periods().findIndex(item => item.from === query.from && item.to === query.to);
    const [from, to] = [query.from, query.to].map(day => day && formatFullDay(day));
    const label =
      from && to ? t('{from} to {to}', { from, to }) : from ? t('From {from}', { from }) : t('Until {to}', { to: to! });
    applied.push({
      label: periods()[known]?.label ?? label,
      isQuick: known === 0 || known === 1,
      undo: { from: '', to: '' },
    });
  }
  if (query.min !== undefined || query.max !== undefined) {
    const known = AMOUNTS.findIndex(item => isAmount(query, item));
    const [from, to] = [query.min, query.max].map(amount => amount !== undefined && formatMoney(amount));
    const label =
      from && to
        ? t('{from} to {to}', { from, to })
        : from
          ? t('{amount} or more', { amount: from })
          : t('Up to {amount}', { amount: to || '' });
    applied.push({ label: AMOUNTS[known]?.label ?? label, isQuick: known === 3, undo: { min: '', max: '' } });
  }
  for (const name of query.category ?? [])
    applied.push({ label: categoryTitle(name), undo: { category: toggled(query.category, name) } });
  for (const id of query.account ?? []) {
    const label = accounts.data?.find(item => item.id === id)?.name ?? t('Account');
    applied.push({ label, undo: { account: toggled(query.account, id) } });
  }
  for (const name of query.tag ?? []) applied.push({ label: `#${name}`, undo: { tag: toggled(query.tag, name) } });
  for (const mark of query.only ?? []) {
    const label = marks.find(item => item.value === mark)?.label ?? mark;
    applied.push({
      label,
      isQuick: marks.some(item => item.value === mark),
      undo: { only: toggled(query.only, mark) },
    });
  }
  return applied;
}

/** One tap each, below the search: what is chosen now first, then what people look for most. */
export function QuickFilters({ query, onChange }: FilterProps) {
  const applied = useApplied(query);
  const marks = useMarks();
  const [thisMonth, lastMonth] = periods();
  const quick: { label: string; icon: LucideIcon; on: boolean; apply: Changes; undo: Changes }[] = [
    ...[thisMonth!, lastMonth!].map(({ label, from, to }) => ({
      label,
      icon: Calendar,
      on: query.from === from && query.to === to,
      apply: { from, to },
      undo: { from: '', to: '' },
    })),
    ...AMOUNTS.slice(-1).map(item => ({
      label: item.label,
      icon: Banknote,
      on: isAmount(query, item),
      apply: amountChange(item),
      undo: { min: '', max: '' },
    })),
    ...marks.map(({ value, label, icon }) => ({
      label,
      icon,
      on: query.only?.includes(value) ?? false,
      apply: { only: toggled(query.only, value) },
      undo: { only: toggled(query.only, value) },
    })),
  ];
  return (
    <div
      role="group"
      aria-label={t('Quick filters')}
      className="no-scrollbar -mx-3 flex w-[calc(100%+24px)] items-center gap-2 overflow-x-auto px-3 md:flex-wrap"
    >
      {applied
        .filter(item => !item.isQuick)
        .map(({ label, undo }) => (
          <FilterPill key={label} on onClick={() => onChange(undo)}>
            <span className="sr-only">{t('Stop showing only')} </span>
            <span className="max-w-48 truncate">{label}</span>
            <X size={14} aria-hidden="true" />
          </FilterPill>
        ))}
      {quick.map(({ label, icon: Icon, on, apply, undo }) => (
        <FilterPill key={label} toggles on={on} onClick={() => onChange(on ? undo : apply)}>
          <Icon size={14} aria-hidden="true" />
          {label}
        </FilterPill>
      ))}
      {applied.length > 0 && (
        <button
          type="button"
          className="h-(--control-h-small) shrink-0 px-1 font-semibold text-accent underline-offset-4 hover:underline"
          onClick={() => onChange({ ...NO_FILTERS, q: query.search })}
        >
          {t('Clear all')}
        </button>
      )}
    </div>
  );
}

/** Opens every filter in a drawer at the side, so the list keeps the whole width. */
export function FilterButton({ total, ...props }: FilterProps & { total: number | undefined }) {
  const [open, setOpen] = useState(false);
  const count = useApplied(props.query).length;
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <SlidersHorizontal size={16} aria-hidden="true" />
        {t('Filters')}
        {count > 0 && (
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-small text-on-accent">
            {count}
          </span>
        )}
      </Button>
      <Dialog title={t('Filters')} open={open} onOpenChange={setOpen} side>
        <FilterPanel {...props} />
        <div className="sticky -bottom-5 -mx-5 mt-5 -mb-5 flex gap-2 border-t border-line bg-surface px-5 py-3">
          <Button look="main" className="flex-1" onClick={() => setOpen(false)}>
            {total === 1 ? t('Show 1 transaction') : t('Show {total} transactions', { total: total ?? '…' })}
          </Button>
          {count > 0 && (
            <Button onClick={() => props.onChange({ ...NO_FILTERS, q: props.query.search })}>{t('Clear all')}</Button>
          )}
        </div>
      </Dialog>
    </>
  );
}

/** Every filter, as in a shop: several of one kind widen the list, another kind narrows it. */
function FilterPanel({ query, onChange }: FilterProps) {
  const { spaces } = useCurrentUser();
  const accounts = useAccounts(query.space);
  const tags = useTags(query.space);
  const marks = useMarks();
  const all = useCategoriesIn(query.space);
  const kinds = query.type === 'all' ? ['expense', 'income'] : [query.type];
  const categories = kinds.flatMap(kind =>
    [
      ...new Set(
        all
          .filter(item => item.kind === kind && (!item.hidden || query.category?.includes(item.name)))
          .map(item => item.name)
      ),
    ].sort(byTitle)
  );
  const isAnyAmount = query.min === undefined && query.max === undefined;
  return (
    <div className="flex flex-col gap-5">
      {spaces.length > 1 && (
        <Group title={t('Space')}>
          <Choice type="radio" checked={query.space === 'all'} onChange={() => onChange({ space: '' })}>
            {t('All money')}
          </Choice>
          {spaces
            .filter(item => item.kind !== 'group')
            .map(item => (
              <Choice
                key={item.id}
                type="radio"
                checked={query.space === item.id}
                onChange={() => onChange({ space: item.id, account: [] })}
              >
                {spaceTitle(item.name)}
              </Choice>
            ))}
        </Group>
      )}
      <Group title={t('Type')}>
        {TYPES.map(({ value, label }) => (
          <Choice
            key={value}
            type="radio"
            checked={query.type === value}
            onChange={() => onChange({ type: value === 'all' ? '' : value })}
          >
            {label}
          </Choice>
        ))}
      </Group>
      <Group title={t('Date')}>
        <Choice type="radio" checked={!query.from && !query.to} onChange={() => onChange({ from: '', to: '' })}>
          {t('Any time')}
        </Choice>
        {periods().map(({ label, from, to }) => (
          <Choice
            key={label}
            type="radio"
            checked={query.from === from && query.to === to}
            onChange={() => onChange({ from, to })}
          >
            {label}
          </Choice>
        ))}
        <div className="mt-2 grid grid-cols-2 gap-2">
          <DayField
            look="field"
            optional
            label={t('From')}
            value={query.from ?? ''}
            max={query.to}
            onChange={from => onChange({ from })}
          />
          <DayField
            look="field"
            optional
            label={t('To')}
            value={query.to ?? ''}
            min={query.from}
            onChange={to => onChange({ to })}
          />
        </div>
      </Group>
      <Group title={t('Amount')}>
        <Choice type="radio" checked={isAnyAmount} onChange={() => onChange({ min: '', max: '' })}>
          {t('Any amount')}
        </Choice>
        {AMOUNTS.map(item => (
          <Choice
            key={item.label}
            type="radio"
            checked={isAmount(query, item)}
            onChange={() => onChange(amountChange(item))}
          >
            {item.label}
          </Choice>
        ))}
        <AmountFields key={`${query.min} ${query.max}`} query={query} onChange={onChange} />
      </Group>
      {query.type !== 'transfer' && categories.length > 0 && (
        <LongGroup title={t('Category')} chosen={query.category}>
          {categories.map(name => ({
            key: name,
            row: (
              <Choice
                key={name}
                type="checkbox"
                checked={query.category?.includes(name) ?? false}
                onChange={() => onChange({ category: toggled(query.category, name) })}
              >
                <CategoryIcon name={name} spaceId={query.space} small />
                <span className="truncate">{categoryTitle(name)}</span>
              </Choice>
            ),
          }))}
        </LongGroup>
      )}
      {accounts.data &&
        accounts.data.length > 1 &&
        inGroups(accounts.data).map(({ label, items }) => (
          <LongGroup key={label} title={label} chosen={query.account}>
            {items.map(item => {
              const { icon, tint } = lookOf(item);
              return {
                key: item.id,
                row: (
                  <Choice
                    key={item.id}
                    type="checkbox"
                    checked={query.account?.includes(item.id) ?? false}
                    onChange={() => onChange({ account: toggled(query.account, item.id) })}
                  >
                    <IconTile icon={icon} tint={tint} small />
                    <span className="truncate">{item.name}</span>
                  </Choice>
                ),
              };
            })}
          </LongGroup>
        ))}
      <Group title={t('Only with')}>
        {marks.map(({ value, label, icon: Icon }) => (
          <Choice
            key={value}
            type="checkbox"
            checked={query.only?.includes(value) ?? false}
            onChange={() => onChange({ only: toggled(query.only, value) })}
          >
            <Icon size={16} aria-hidden="true" className="shrink-0 text-muted" />
            {label}
          </Choice>
        ))}
      </Group>
      {tags.data && tags.data.length > 0 && (
        <LongGroup title={t('Tags')} chosen={query.tag}>
          {[...new Set(tags.data.map(item => item.name))].map(name => ({
            key: name,
            row: (
              <Choice
                key={name}
                type="checkbox"
                checked={query.tag?.some(item => item.toLowerCase() === name.toLowerCase()) ?? false}
                onChange={() => onChange({ tag: toggled(query.tag, name) })}
              >
                <span className="truncate">{name}</span>
              </Choice>
            ),
          }))}
        </LongGroup>
      )}
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-1 font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
}

const SHOWN = 6;

/** Starts with a few. What is chosen always shows, so it can be taken back. */
function LongGroup({
  title,
  chosen = [],
  children,
}: {
  title: string;
  chosen?: string[];
  children: { key: string; row: ReactNode }[];
}) {
  const [isOpen, setOpen] = useState(false);
  const shown = children.filter((item, index) => isOpen || index < SHOWN || chosen.includes(item.key));
  return (
    <Group title={title}>
      {shown.map(item => item.row)}
      {children.length > SHOWN && (
        <button
          type="button"
          aria-expanded={isOpen}
          className="min-h-7 font-semibold text-accent underline-offset-4 hover:underline max-md:min-h-10"
          onClick={() => setOpen(!isOpen)}
        >
          {isOpen ? t('Show less') : t('Show all {count}', { count: children.length })}
        </button>
      )}
    </Group>
  );
}

interface ChoiceProps {
  type: 'radio' | 'checkbox';
  checked: boolean;
  onChange: () => void;
  children: ReactNode;
}

function Choice({ type, checked, onChange, children }: ChoiceProps) {
  return (
    <label className="-mx-1.5 flex min-h-8 cursor-pointer items-center gap-2 rounded-control px-1.5 hover:bg-hover has-checked:font-semibold max-md:min-h-10">
      <input type={type} checked={checked} onChange={onChange} className="size-4 shrink-0 accent-accent" />
      {children}
    </label>
  );
}

const FIELD =
  'h-(--control-h) w-full min-w-0 rounded-control border border-field-line bg-surface px-2 max-md:text-base';

function AmountFields({ query, onChange }: FilterProps) {
  const [isWrong, setWrong] = useState(false);
  const problem = useId();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const [min, max] = ['min', 'max'].map(name => {
      const text = String(data.get(name)).trim();
      return text ? parseMoney(text) : undefined;
    });
    const isBad = min === null || max === null || (min ?? 0) < 0 || (max !== undefined && max < (min ?? 0));
    setWrong(isBad);
    if (!isBad) onChange(amountChange({ min: min && min / 100, max: max && max / 100 }));
  };
  const field = (name: 'min' | 'max', label: string) => (
    <MoneyInput
      name={name}
      inputMode="decimal"
      autoComplete="off"
      aria-label={label}
      aria-describedby={isWrong ? problem : undefined}
      aria-invalid={isWrong}
      placeholder={label}
      defaultValue={query[name] === undefined ? '' : String(query[name] / 100)}
      className={`${FIELD} placeholder:text-muted`}
    />
  );
  return (
    <form onSubmit={submit} className="mt-1.5">
      <div className="flex items-center gap-1.5">
        {field('min', t('Lowest'))}
        <span aria-hidden="true">–</span>
        {field('max', t('Highest'))}
        <Button type="submit">{t('Go')}</Button>
      </div>
      {isWrong && (
        <p id={problem} role="alert" className="mt-1 text-small text-loss">
          {t('Enter two amounts, the lower one first.')}
        </p>
      )}
    </form>
  );
}
