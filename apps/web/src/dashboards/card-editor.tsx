import type { CardGroup, CardLook, DashboardCard } from '@richebutler/contract';
import { ChartArea, ChartColumn, ChartLine, ChartPie, Hash, Rows3, Table2, type LucideIcon } from 'lucide-react';
import { useDeferredValue, useState, type FormEvent } from 'react';
import { useAccounts, useCategoriesIn, useTags } from '@/data/api';
import { CardView, type PageOf } from '@/dashboards/card-view';
import { COLUMNS, MIN_SIZE, MOST_ROWS, SIZES } from '@/dashboards/layout';
import { entriesOf, GROUPS, LOOKS, looksFor, MEASURES, PERIODS, repaired, SPLITS, titleOf } from '@/dashboards/words';
import { Button } from '@/ui/button';
import { Chip } from '@/ui/chip';
import { FormButtons, MoreOptions, TextChips } from '@/ui/entry-parts';
import { Field, SelectField } from '@/ui/field';
import { SwitchRow } from '@/ui/switch-row';
import { lower, t } from '@/lib/i18n';
import { categoryTitle } from '@/lib/wording';

const ICONS: Record<CardLook, LucideIcon> = {
  number: Hash,
  bars: Rows3,
  columns: ChartColumn,
  line: ChartLine,
  area: ChartArea,
  donut: ChartPie,
  table: Table2,
};

const SOURCES = [
  { value: 'entries', label: t('Money in and out') },
  { value: 'net_worth', label: t('Net worth') },
  { value: 'text', label: t('A note') },
] as const;

interface CardEditorProps {
  card: DashboardCard;
  page: PageOf;
  isNew: boolean;
  onDone: (card: DashboardCard) => void;
}

/** Everything about one card. What it will look like stays at the top while it is changed. */
export function CardEditor({ card: first, page, isNew, onDone }: CardEditorProps) {
  const [card, setCard] = useState(first);
  const change = (part: Partial<DashboardCard>) => setCard(old => repaired({ ...old, ...part }));
  // Typing should not ask the server for each letter.
  const shown = useDeferredValue(card);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onDone(card);
  };
  const isEntries = card.source === 'entries';
  const canSplit = isEntries && card.group !== 'none' && card.measure !== 'average';
  const groups = entriesOf(GROUPS).filter(
    ([group]) => card.measure !== 'kept' || (group !== 'category' && group !== 'payee')
  );
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="sticky top-0 z-10 -mx-1 h-52 bg-surface px-1 pb-1" aria-live="off">
        <CardView card={shown} page={page} isStill />
      </div>
      <TextChips
        legend={t('Show')}
        options={[...SOURCES]}
        value={card.source}
        onChange={source => change({ source, ...(source === 'net_worth' && { look: 'area' }) })}
      />
      {card.source === 'text' && (
        <div>
          <label htmlFor="card-text" className="mb-1 block font-semibold">
            {t('Text')}
          </label>
          <textarea
            id="card-text"
            rows={4}
            maxLength={2000}
            value={card.text}
            onChange={event => change({ text: event.target.value })}
            className="w-full rounded-control border border-field-line bg-surface px-3 py-2 max-md:text-base"
          />
        </div>
      )}
      {isEntries && (
        <div className="grid grid-cols-2 gap-3">
          <SelectField
            label={t('Number')}
            value={card.measure}
            onChange={event => change({ measure: event.target.value as DashboardCard['measure'] })}
          >
            {entriesOf(MEASURES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectField>
          <SelectField
            label={t('By')}
            value={card.group}
            onChange={event => change({ group: event.target.value as CardGroup })}
          >
            {groups.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectField>
        </div>
      )}
      {card.source !== 'text' && (
        <fieldset>
          <legend className="mb-1.5 font-semibold">{t('Look')}</legend>
          <div className="flex flex-wrap gap-2">
            {looksFor(card).map(look => {
              const Icon = ICONS[look];
              return (
                <Chip
                  key={look}
                  type="radio"
                  name="look"
                  value={look}
                  checked={card.look === look}
                  onChange={() => change({ look })}
                >
                  <Icon size={18} aria-hidden="true" className="ml-1.5" />
                  {LOOKS[look]}
                </Chip>
              );
            })}
          </div>
        </fieldset>
      )}
      {canSplit && card.look !== 'donut' && card.look !== 'number' && (
        <SelectField
          label={t('Split by')}
          hint={t('Gives each its own colour.')}
          value={card.split ?? ''}
          onChange={event => change({ split: (event.target.value || null) as DashboardCard['split'] })}
        >
          <option value="">{t('Not split')}</option>
          {entriesOf(SPLITS)
            .filter(([split]) => split !== card.group && !(card.measure === 'kept' && split === 'category'))
            .map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
        </SelectField>
      )}
      <SizeFields card={card} onChange={change} />
      <MoreOptions summary={t('Name, time, filters')}>
        <Field
          label={t('Name')}
          maxLength={80}
          placeholder={titleOf({ ...card, title: '' })}
          value={card.title}
          onChange={event => change({ title: event.target.value })}
        />
        {card.source !== 'text' && (
          <>
            <SelectField
              label={t('Time')}
              value={card.period ?? ''}
              onChange={event => change({ period: (event.target.value || null) as DashboardCard['period'] })}
            >
              <option value="">{t('Same as the dashboard ({period})', { period: lower(PERIODS[page.period]) })}</option>
              {entriesOf(PERIODS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </SelectField>
            <div className="-mx-4">
              <SwitchRow
                label={t('Compare with the time before')}
                description={t('Says how much more or less it is than in the same stretch before.')}
                checked={card.compare}
                onChange={compare => change({ compare })}
              />
            </div>
          </>
        )}
        {isEntries && <Filters card={card} page={page} onChange={change} />}
      </MoreOptions>
      <FormButtons label={isNew ? t('Add card|dashboard') : t('Done')} busy={false} />
    </form>
  );
}

interface PartProps {
  card: DashboardCard;
  onChange: (part: Partial<DashboardCard>) => void;
}

/** Ready sizes, and exact ones. The numbers are also how a card is placed without dragging. */
function SizeFields({ card, onChange }: PartProps) {
  const number = (label: string, key: 'x' | 'y' | 'w' | 'h', low: number, high: number, offset = 0) => (
    <Field
      label={label}
      type="number"
      inputMode="numeric"
      min={low}
      max={high}
      value={card[key] + offset}
      onChange={event => {
        const value = Math.min(high, Math.max(low, Math.round(Number(event.target.value) || low))) - offset;
        const next = { ...card, [key]: value };
        // A card that gets wider, or moves right, has to stay on the page.
        if (next.x + next.w > COLUMNS) next.x = COLUMNS - next.w;
        onChange({ x: next.x, y: next.y, w: next.w, h: next.h });
      }}
    />
  );
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">{t('Size')}</legend>
      <div className="flex flex-wrap gap-2">
        {SIZES.map(({ label, w, h }) => (
          <Chip
            key={label}
            type="radio"
            name="size"
            value={label}
            checked={card.w === w && card.h === h}
            onChange={() => onChange({ w, h, x: Math.min(card.x, COLUMNS - w) })}
          >
            <span className="pl-2">{label}</span>
          </Chip>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {number(t('Width'), 'w', MIN_SIZE, COLUMNS)}
        {number(t('Height'), 'h', MIN_SIZE, MOST_ROWS)}
        {number(t('Column'), 'x', 1, COLUMNS, 1)}
        {number(t('Row'), 'y', 1, 1000, 1)}
      </div>
      <p className="mt-1 text-small text-muted">
        {t('The page is 12 columns wide. You can also drag a corner on the page.')}
      </p>
    </fieldset>
  );
}

const toggled = (list: string[], item: string) =>
  list.includes(item) ? list.filter(other => other !== item) : [...list, item];

function Filters({ card, page, onChange }: PartProps & { page: PageOf }) {
  const accounts = useAccounts(page.space).data ?? [];
  const kind = card.measure === 'received' ? 'income' : 'expense';
  const names = useCategoriesIn(page.space)
    .filter(item => card.measure === 'kept' || item.kind === kind)
    .map(item => item.name);
  const categories = [...new Set([...names, ...card.categories])];
  const known = (useTags(page.space).data ?? []).map(item => item.name);
  const tags = [...new Set([...known, ...card.tags])];
  return (
    <>
      <Field
        label={t('Only with this in the name')}
        placeholder={t('Such as Swiggy')}
        maxLength={100}
        value={card.search}
        onChange={event => onChange({ search: event.target.value })}
      />
      <Several
        legend={t('Only these categories')}
        all={categories.map(name => ({ id: name, name: categoryTitle(name) }))}
        chosen={card.categories}
        onChange={next => onChange({ categories: next })}
      />
      <Several
        legend={t('Only with these tags')}
        all={tags.map(name => ({ id: name, name }))}
        chosen={card.tags}
        onChange={next => onChange({ tags: next })}
      />
      <Several
        legend={t('Only these accounts')}
        all={accounts.map(({ id, name }) => ({ id, name }))}
        chosen={card.accounts}
        onChange={next => onChange({ accounts: next })}
      />
      <Field
        label={t('Show at most')}
        type="number"
        inputMode="numeric"
        min={1}
        max={50}
        hint={t('The rest is added up as “Other”. Days and months are always all shown.')}
        value={card.limit}
        onChange={event => onChange({ limit: Math.min(50, Math.max(1, Math.round(Number(event.target.value) || 1))) })}
      />
    </>
  );
}

interface SeveralProps {
  legend: string;
  all: { id: string; name: string }[];
  chosen: string[];
  onChange: (next: string[]) => void;
}

/** Any number of a list. None chosen means all of them. */
function Several({ legend, all, chosen, onChange }: SeveralProps) {
  if (all.length === 0) return null;
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">{legend}</legend>
      <div className="flex max-h-44 flex-wrap gap-2 overflow-y-auto">
        {all.map(({ id, name }) => (
          <Chip
            key={id}
            type="checkbox"
            name={legend}
            checked={chosen.includes(id)}
            onChange={() => onChange(toggled(chosen, id))}
          >
            <span className="pl-2">{name}</span>
          </Chip>
        ))}
      </div>
      {chosen.length > 0 && (
        <Button small look="quiet" className="mt-1 text-accent" onClick={() => onChange([])}>
          {t('Show all again')}
        </Button>
      )}
    </fieldset>
  );
}
