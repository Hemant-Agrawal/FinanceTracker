import type { Paise } from '@richebutler/contract';
import { Search, SearchX, type LucideIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { usePeopleOf } from '@/data/api';
import { PHONE, useMedia } from '@/lib/media';
import { t } from '@/lib/i18n';
import { Amount, formatRate } from '@/ui/amount';
import { AvatarStack } from '@/ui/avatar';
import { Button } from '@/ui/button';
import { DataTable, DEFAULT_PAGE_SIZE, type Column } from '@/ui/data-table';
import { FilterPill } from '@/ui/filter-pill';
import { Hint } from '@/ui/hint';
import { Message } from '@/ui/message';
import { SpaceFaces } from '@/ui/space-faces';

export interface WealthRow {
  id: string;
  /** Its own page. */
  to: string;
  name: string;
  tile: ReactNode;
  /** Small words below the name, such as the account and the last digits of a folio. */
  detail: string;
  category: { label: string; icon: LucideIcon; tint: number };
  spaceId: string;
  /** What was put in, or what a loan started with. */
  start: Paise | null;
  startNote?: ReactNode;
  /** In percent a year. */
  rate: { value: number; label: string; isGain?: boolean } | null;
  value: Paise;
  valueNote?: ReactNode;
  isClosed: boolean;
}

type SortKey = 'name' | 'category' | 'start' | 'rate' | 'value';

interface WealthTableProps {
  label: string;
  rows: WealthRow[] | undefined;
  startLabel: string;
  rateLabel: string;
  valueLabel: string;
  closedLabel: string;
  placeholder: string;
  /** The category that is chosen at first. */
  startWith?: string;
}

function CategoryBadge({ category: { label, icon: Icon, tint } }: Pick<WealthRow, 'category'>) {
  return (
    <span
      className={`tint-${tint} inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-small font-medium whitespace-nowrap`}
    >
      <Icon size={13} aria-hidden="true" />
      {label}
    </span>
  );
}

function Rate({ rate }: Pick<WealthRow, 'rate'>) {
  if (!rate) return <span className="text-muted">–</span>;
  return (
    <>
      <span className={`block font-semibold ${rate.isGain ? (rate.value < 0 ? 'text-loss' : 'text-gain') : ''}`}>
        {rate.isGain ? formatRate(rate.value) : `${rate.value}%`}
      </span>
      <span className="block text-small text-muted">{rate.label}</span>
    </>
  );
}

/** Everything of one kind of wealth in one list. All of it is here already, so it sorts and searches at once. */
export function WealthTable(props: WealthTableProps) {
  const { label, rows, startLabel, rateLabel, valueLabel, closedLabel, placeholder, startWith } = props;
  const navigate = useNavigate();
  const peopleOf = usePeopleOf();
  const isPhone = useMedia(PHONE);
  const [search, setSearch] = useState('');
  const [chosen, setChosen] = useState<string[]>(startWith ? [startWith] : []);
  const [showsClosed, setShowsClosed] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; direction: 'asc' | 'desc' }>({ key: 'value', direction: 'desc' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  const inUse = rows?.filter(row => row.isClosed === showsClosed) ?? [];
  const categories = [...new Map(inUse.map(row => [row.category.label, row.category])).values()];
  const typed = search.trim().toLowerCase();
  const found = inUse.filter(
    row =>
      (chosen.length === 0 || chosen.includes(row.category.label)) &&
      [row.name, row.detail, row.category.label].some(text => text.toLowerCase().includes(typed))
  );
  const valueOf = (row: WealthRow): string | number | null =>
    ({
      name: row.name,
      category: row.category.label,
      start: row.start,
      rate: row.rate?.value ?? null,
      value: row.value,
    })[sort.key];
  const sorted = found.toSorted((a, b) => {
    const [left, right] = [valueOf(a), valueOf(b)];
    // What is not known stays at the end, whichever way it is sorted.
    if (left === null || right === null) return Number(left === null) - Number(right === null);
    const order = typeof left === 'string' ? left.localeCompare(String(right)) : left - Number(right);
    return sort.direction === 'asc' ? order : -order;
  });
  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const at = Math.min(page, pageCount);
  const shown = isPhone ? sorted.slice(0, at * pageSize) : sorted.slice((at - 1) * pageSize, at * pageSize);
  const isFiltered = typed !== '' || chosen.length > 0;

  const columns: Column<WealthRow, SortKey>[] = [
    {
      label: t('Name'),
      sort: 'name',
      cell: row => (
        <span className="flex items-center gap-3 py-2">
          {row.tile}
          <span className="min-w-0">
            <Link to={row.to} className="line-clamp-2 font-semibold hover:underline">
              {row.name}
            </Link>
            <span className="block text-small text-muted">{row.detail}</span>
          </span>
        </span>
      ),
    },
    { label: t('Category'), sort: 'category', cell: row => <CategoryBadge category={row.category} /> },
    {
      label: t('People'),
      cell: row => {
        const people = peopleOf(row.spaceId);
        return (
          <Hint text={people.join(', ')}>
            <span className="inline-flex align-middle">
              <AvatarStack names={people} shown={3} />
              <span className="sr-only">{people.join(', ')}</span>
            </span>
          </Hint>
        );
      },
      className: 'max-lg:hidden',
    },
    {
      label: startLabel,
      sort: 'start',
      alignRight: true,
      className: 'whitespace-nowrap',
      cell: row => (
        <>
          {row.start === null ? <span className="text-muted">–</span> : <Amount value={row.start} className="block" />}
          {row.startNote && <span className="block text-small text-muted">{row.startNote}</span>}
        </>
      ),
    },
    {
      label: rateLabel,
      sort: 'rate',
      alignRight: true,
      className: 'whitespace-nowrap',
      cell: row => <Rate rate={row.rate} />,
    },
    {
      label: valueLabel,
      sort: 'value',
      alignRight: true,
      className: 'whitespace-nowrap',
      cell: row => (
        <>
          <Amount value={row.value} className="block font-semibold" />
          {row.valueNote && <span className="block text-small text-muted">{row.valueNote}</span>}
        </>
      ),
    },
  ];

  return (
    <DataTable
      label={label}
      columns={columns}
      data={rows && { rows: shown, total: sorted.length, page: at, pageCount }}
      updating={false}
      sort={sort}
      onSort={key =>
        setSort({
          key,
          direction:
            key === sort.key
              ? sort.direction === 'asc'
                ? 'desc'
                : 'asc'
              : key === 'name' || key === 'category'
                ? 'asc'
                : 'desc',
        })
      }
      pageSize={pageSize}
      onPage={setPage}
      onPageSize={setPageSize}
      onLoadMore={() => setPage(at + 1)}
      onRow={row => void navigate(row.to)}
      filters={
        <>
          <label className="relative w-full min-w-48 md:w-72">
            <span className="sr-only">{placeholder}</span>
            <Search size={16} aria-hidden="true" className="absolute top-1/2 left-2.5 -translate-y-1/2 text-muted" />
            <input
              type="search"
              placeholder={placeholder}
              value={search}
              onChange={event => {
                setSearch(event.target.value);
                setPage(1);
              }}
              className="h-(--control-h) w-full rounded-control border border-field-line bg-surface pr-3 pl-8 placeholder:text-muted max-md:text-base"
            />
          </label>
          <div
            role="group"
            aria-label={t('Quick filters')}
            className="no-scrollbar -mx-3 flex items-center gap-2 overflow-x-auto px-3 max-md:w-[calc(100%+24px)] md:mx-0 md:flex-1 md:flex-wrap md:px-0"
          >
            <SpaceFaces />
            {categories.length > 1 &&
              categories.map(({ label: name, icon: Icon }) => {
                const on = chosen.includes(name);
                return (
                  <FilterPill
                    key={name}
                    toggles
                    on={on}
                    onClick={() => {
                      setChosen(on ? chosen.filter(item => item !== name) : [...chosen, name]);
                      setPage(1);
                    }}
                  >
                    <Icon size={14} aria-hidden="true" />
                    {name}
                  </FilterPill>
                );
              })}
            {rows?.some(row => row.isClosed) && (
              <FilterPill
                toggles
                on={showsClosed}
                onClick={() => {
                  setShowsClosed(!showsClosed);
                  setChosen([]);
                  setPage(1);
                }}
              >
                {closedLabel}
              </FilterPill>
            )}
          </div>
        </>
      }
      empty={
        <Message
          icon={SearchX}
          title={t('Nothing found')}
          action={
            isFiltered && (
              <Button
                onClick={() => {
                  setSearch('');
                  setChosen([]);
                }}
              >
                {t('Clear search and filter')}
              </Button>
            )
          }
        >
          {t('Try a shorter word, or fewer filters.')}
        </Message>
      }
      phoneRow={row => (
        <Link to={row.to} className="flex items-center gap-3 px-4 py-2.5">
          {row.tile}
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 font-semibold">{row.name}</span>
            <span className="block truncate text-small text-muted">
              {row.category.label}
              {row.detail && `, ${row.detail}`}
            </span>
          </span>
          <span className="shrink-0 text-right">
            <Amount value={row.value} className="block font-semibold" />
            <span className="block text-small text-muted">
              {row.rate ? (row.rate.isGain ? formatRate(row.rate.value) : `${row.rate.value}%`) : row.valueNote}
            </span>
          </span>
        </Link>
      )}
    />
  );
}
