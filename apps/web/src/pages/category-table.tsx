import type { InvestmentCategory, Paise } from '@richebutler/contract';
import { ChevronDown, Search, SearchX } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { lookOf } from '@/lib/account-look';
import { PHONE, useMedia } from '@/lib/media';
import { t } from '@/lib/i18n';
import { Amount, formatRate, Gain } from '@/ui/amount';
import { Button } from '@/ui/button';
import { DataRows, type Column } from '@/ui/data-table';
import { IconTile } from '@/ui/icon-tile';
import { Message } from '@/ui/message';
import { SpaceFaces } from '@/ui/space-faces';

export interface InvestmentRow {
  id: string;
  kind: InvestmentCategory['kind'];
  /** Its own page. */
  to: string;
  name: string;
  tile: ReactNode;
  /** Small words below the name, such as the holder or the last digits of a folio. */
  detail: string;
  /** Fund house, bank or insurer. */
  provider: string | null;
  /** The broker, or the account it is in when that is not known. Empty for what has no broker. */
  broker: string | null;
  quantity: ReactNode;
  invested: Paise | null;
  gain: Paise | null;
  yearlyReturn: number | null;
  /** In percent a year, for what earns a fixed rate. */
  interest: number | null;
  value: Paise;
  isClosed: boolean;
}

type SortKey = 'name' | 'provider' | 'broker' | 'invested' | 'yearlyReturn' | 'value';

const COLUMNS = 'md:grid md:grid-cols-[minmax(0,1fr)_8rem_6rem_12rem_8.5rem_1rem] md:gap-4';

const Unknown = () => <span className="text-muted">–</span>;

function Yearly({ value, interest }: { value: number | null; interest?: number | null }) {
  if (value !== null) return <span className={value < 0 ? 'text-loss' : 'text-gain'}>{formatRate(value)}</span>;
  if (interest == null) return <Unknown />;
  return (
    <>
      {interest}% <span className="block text-small text-muted">{t('interest')}</span>
    </>
  );
}

interface CategoryTableProps {
  categories: InvestmentCategory[];
  rows: InvestmentRow[] | undefined;
  /** The category that is open at first. */
  startWith: string | null;
}

/** What someone has of each kind of investment, one row each, which opens to show every single one. */
export function CategoryTable({ categories, rows = [], startWith }: CategoryTableProps) {
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<string[]>(
    startWith ? [startWith] : categories.length === 1 ? [categories[0]!.kind] : []
  );
  const typed = search.trim().toLowerCase();
  const found = rows.filter(row =>
    [row.name, row.detail, row.provider, row.broker, lookOf({ kind: 'investment', holds: row.kind }).label].some(text =>
      text?.toLowerCase().includes(typed)
    )
  );
  const shown = categories.filter(item => found.some(row => row.kind === item.kind));
  return (
    <section aria-label={t('Investments')} className="rounded-card border border-line bg-surface">
      <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
        <label className="relative w-full min-w-48 md:w-72">
          <span className="sr-only">{t('Search investments')}</span>
          <Search size={16} aria-hidden="true" className="absolute top-1/2 left-2.5 -translate-y-1/2 text-muted" />
          <input
            type="search"
            placeholder={t('Search investments')}
            value={search}
            onChange={event => setSearch(event.target.value)}
            className="h-(--control-h) w-full rounded-control border border-field-line bg-surface pr-3 pl-8 placeholder:text-muted max-md:text-base"
          />
        </label>
        <SpaceFaces />
      </div>
      <div
        aria-hidden="true"
        className={`hidden h-(--row-h) items-center border-b border-line px-4 text-right text-small font-semibold text-muted ${COLUMNS}`}
      >
        <span className="text-left">{t('Category')}</span>
        <span>{t('Put in')}</span>
        <span>XIRR</span>
        <span>{t('Absolute return')}</span>
        <span>{t('Worth now')}</span>
      </div>
      <div className="divide-y divide-line">
        {shown.map(item => (
          <Category
            key={item.kind}
            item={item}
            rows={found.filter(row => row.kind === item.kind)}
            // What someone looks for is in sight at once.
            isOpen={typed !== '' || open.includes(item.kind)}
            onToggle={() =>
              setOpen(open.includes(item.kind) ? open.filter(kind => kind !== item.kind) : [...open, item.kind])
            }
          />
        ))}
      </div>
      {shown.length === 0 && (
        <Message
          icon={SearchX}
          title={t('Nothing found')}
          action={typed !== '' && <Button onClick={() => setSearch('')}>{t('Clear search and filter')}</Button>}
        >
          {t('Try a shorter word, or fewer filters.')}
        </Message>
      )}
    </section>
  );
}

interface CategoryProps {
  item: InvestmentCategory;
  rows: InvestmentRow[];
  isOpen: boolean;
  onToggle: () => void;
}

function Category({ item, rows, isOpen, onToggle }: CategoryProps) {
  const id = useId();
  const [showsClosed, setShowsClosed] = useState(false);
  const { label, icon, tint } = lookOf({ kind: 'investment', holds: item.kind });
  const closed = rows.filter(row => row.isClosed);
  const isAllClosed = closed.length === rows.length;
  return (
    // Open, the row and its table share one background, and the table stands in from the left.
    <div className={`last:rounded-b-card ${isOpen ? 'bg-hover' : ''}`}>
      <button
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={onToggle}
        className={`flex w-full rounded-[inherit] items-center gap-3 px-4 py-2.5 text-left hover:bg-hover ${COLUMNS}`}
      >
        <span className="flex min-w-0 flex-1 items-center gap-3">
          <IconTile icon={icon} tint={tint} />
          <span className="min-w-0">
            <span className="block font-semibold">{label}</span>
            <span className="block text-small text-muted">
              {item.count === 0 ? t('Sold or closed') : t('{count} held', { count: item.count })}
              <span className="md:hidden">
                {item.yearlyReturn !== null && `, XIRR ${formatRate(item.yearlyReturn)}`}
                {item.invested !== null && (
                  <span className="block">
                    {t('Put in')} <Amount value={item.invested} />
                  </span>
                )}
              </span>
            </span>
          </span>
        </span>
        <span className="text-right max-md:hidden">
          <span className="sr-only">{t('Put in')} </span>
          {item.invested === null ? <Unknown /> : <Amount value={item.invested} />}
        </span>
        <span className="text-right font-semibold max-md:hidden">
          <span className="sr-only">XIRR </span>
          <Yearly value={item.yearlyReturn} />
        </span>
        <span className="text-right max-md:hidden">
          <span className="sr-only">{t('Absolute return')} </span>
          {item.gain === null ? <Unknown /> : <Gain gain={item.gain} invested={item.invested} />}
        </span>
        <span className="shrink-0 text-right">
          <span className="sr-only">{t('Worth now')} </span>
          <Amount value={item.value} className="block font-semibold" />
          {item.gain !== null && (
            <span className="block text-small md:hidden">
              <Gain gain={item.gain} invested={item.invested} />
            </span>
          )}
        </span>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`shrink-0 text-muted transition-transform ${isOpen ? '' : '-rotate-90'}`}
        />
      </button>
      <div id={id} hidden={!isOpen} className="pr-3 pb-3 pl-6 md:pr-4 md:pb-4 md:pl-16">
        {isOpen && (
          <div className="overflow-hidden rounded-card border border-line bg-surface">
            <Items label={label} rows={showsClosed || isAllClosed ? rows : rows.filter(row => !row.isClosed)} />
            {closed.length > 0 && !isAllClosed && (
              <p className="border-t border-line px-4 py-2">
                <Button small onClick={() => setShowsClosed(!showsClosed)}>
                  {showsClosed ? t('Hide what was sold or closed') : `${t('Sold or closed')} (${closed.length})`}
                </Button>
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** Every investment of one kind, each with its own page. */
function Items({ label, rows }: { label: string; rows: InvestmentRow[] }) {
  const navigate = useNavigate();
  const isPhone = useMedia(PHONE);
  const [sort, setSort] = useState<{ key: SortKey; direction: 'asc' | 'desc' }>({ key: 'value', direction: 'desc' });
  const sorted = rows.toSorted((a, b) => {
    const [left, right] = [a[sort.key], b[sort.key]];
    // What is not known stays at the end, whichever way it is sorted.
    if (left === null || right === null) return Number(left === null) - Number(right === null);
    const order = typeof left === 'string' ? left.localeCompare(String(right)) : left - Number(right);
    return sort.direction === 'asc' ? order : -order;
  });

  if (isPhone)
    return (
      <ul aria-label={label} className="divide-y divide-line">
        {sorted.map(row => (
          <li key={row.id}>
            <Link to={row.to} className="flex items-center gap-3 px-4 py-2.5">
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 font-semibold">{row.name}</span>
                <span className="block truncate text-small text-muted">
                  {[row.provider, row.broker, row.detail].filter(Boolean).join(', ')}
                </span>
              </span>
              <span className="shrink-0 text-right">
                <Amount value={row.value} className="block font-semibold" />
                {row.gain !== null && !row.isClosed && (
                  <span className="block text-small">
                    <Gain gain={row.gain} invested={row.invested} />
                  </span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    );

  const columns: (Column<InvestmentRow, SortKey> | false)[] = [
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
    rows.some(row => row.provider) && {
      label: t('Provider'),
      sort: 'provider',
      cell: row => row.provider ?? <Unknown />,
    },
    rows.some(row => row.broker) && {
      label: t('Broker or account'),
      sort: 'broker',
      cell: row => row.broker ?? <Unknown />,
    },
    rows.some(row => row.quantity) && {
      label: t('Quantity'),
      alignRight: true,
      className: 'whitespace-nowrap',
      cell: row => row.quantity || <Unknown />,
    },
    {
      label: t('Put in'),
      sort: 'invested',
      alignRight: true,
      className: 'whitespace-nowrap',
      cell: row => (row.invested === null ? <Unknown /> : <Amount value={row.invested} />),
    },
    {
      label: 'XIRR',
      sort: 'yearlyReturn',
      alignRight: true,
      className: 'whitespace-nowrap',
      cell: row => <Yearly value={row.yearlyReturn} interest={row.interest} />,
    },
    {
      label: t('Worth now'),
      sort: 'value',
      alignRight: true,
      className: 'whitespace-nowrap',
      cell: row => (
        <>
          <Amount value={row.value} className="block font-semibold" />
          {row.gain !== null && !row.isClosed && (
            <span className="block text-small">
              <Gain gain={row.gain} invested={row.invested} />
            </span>
          )}
        </>
      ),
    },
  ];
  return (
    <DataRows
      label={label}
      columns={columns.filter(column => column !== false)}
      data={{ rows: sorted, total: sorted.length, page: 1, pageCount: 1 }}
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
              : ['name', 'provider', 'broker'].includes(key)
                ? 'asc'
                : 'desc',
        })
      }
      onRow={row => void navigate(row.to)}
    />
  );
}
