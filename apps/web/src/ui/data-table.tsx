import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import type { Page } from '@richebutler/contract';
import { PHONE, useMedia } from '@/lib/media';
import { Button } from '@/ui/button';
import { Pager } from '@/ui/pager';
import { rich, t } from '@/lib/i18n';

const PAGE_SIZES = [10, 25, 50];
export const DEFAULT_PAGE_SIZE = 25;
const count = new Intl.NumberFormat('en-IN');

export interface Column<T, K extends string> {
  label: string;
  /** Set when the column can be sorted. */
  sort?: K;
  cell: (row: T) => ReactNode;
  alignRight?: boolean;
  className?: string;
}

interface DataTableProps<T extends { id: string }, K extends string> {
  label: string;
  columns: Column<T, K>[];
  data: Page<T> | undefined;
  /** True while newer rows load behind the ones shown. */
  updating: boolean;
  filters: ReactNode;
  empty: ReactNode;
  phoneRow: (row: T) => ReactNode;
  sort: { key: K; direction: 'asc' | 'desc' };
  onSort: (key: K) => void;
  pageSize: number;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
  onLoadMore: () => void;
  /** A click anywhere on a row that is not on a button or link of its own. */
  onRow?: (row: T) => void;
}

/**
 * The one table used for every list. On larger screens only the rows scroll, while filters,
 * headings and page controls stay put. On phones rows stack and the page scrolls below the filters.
 */
export function DataTable<T extends { id: string }, K extends string>(props: DataTableProps<T, K>) {
  const { label, data, updating, filters, empty, phoneRow, pageSize, onLoadMore } = props;
  const isPhone = useMedia(PHONE);
  const isEmpty = data?.total === 0;

  return (
    <div className="flex min-h-0 flex-col rounded-card border border-line bg-surface" aria-busy={!data || updating}>
      <div className="flex shrink-0 flex-wrap items-center gap-2 rounded-t-card border-b border-line bg-surface p-3 max-md:sticky max-md:top-0 max-md:z-10">
        {filters}
      </div>
      {isEmpty && empty}
      {!isEmpty && !isPhone && <DataRows {...props} paging={props} />}
      {!isEmpty && isPhone && (
        <>
          <ul aria-label={label} className="divide-y divide-line">
            {data
              ? data.rows.map(row => <li key={row.id}>{phoneRow(row)}</li>)
              : Array.from({ length: 8 }, (_, index) => (
                  <li key={index} className="flex h-[53px] items-center px-4">
                    <span className="skeleton h-4 w-full" />
                  </li>
                ))}
          </ul>
          {data && (
            <div className="flex items-center justify-between border-t border-line p-3 text-muted">
              {rich('{format} of {format2}', {
                format: count.format(data.rows.length),
                format2: count.format(data.total),
              })}
              {data.rows.length < data.total && (
                <Button onClick={onLoadMore} disabled={updating}>
                  {rich('Load {min} more', { min: Math.min(pageSize, data.total - data.rows.length) })}
                </Button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

type RowsProps<T extends { id: string }, K extends string> = Pick<
  DataTableProps<T, K>,
  'label' | 'columns' | 'data' | 'updating' | 'sort' | 'onSort' | 'onRow'
> & {
  /** Left out for a short list that is shown whole. */
  paging?: Pick<DataTableProps<T, K>, 'pageSize' | 'onPage' | 'onPageSize'>;
};

/** The rows with their headings, also for a table inside of something else. */
export function DataRows<T extends { id: string }, K extends string>(props: RowsProps<T, K>) {
  const { label, columns, data, updating, sort, onSort, onRow, paging } = props;
  const pageSize = paging?.pageSize;
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [data?.page, sort.key, sort.direction, pageSize]);

  const align = (column: Column<T, K>) =>
    `px-4 ${column.alignRight ? 'text-right' : 'text-left'} ${column.className ?? ''}`;

  return (
    <>
      <div
        ref={scroller}
        tabIndex={0}
        role="region"
        aria-label={label}
        className="relative min-h-0 overflow-auto focus-visible:-outline-offset-2"
      >
        <table className="w-full border-separate border-spacing-0">
          <thead className="sticky top-0 z-10 bg-surface">
            <tr className="h-(--row-h)">
              {columns.map(column => {
                const sorted = column.sort === sort.key;
                return (
                  <th
                    key={column.label}
                    scope="col"
                    aria-sort={sorted ? (sort.direction === 'asc' ? 'ascending' : 'descending') : undefined}
                    className={`border-b border-line text-small font-semibold whitespace-nowrap text-muted ${align(column)}`}
                  >
                    {column.sort ? (
                      <button
                        className={`inline-flex items-center gap-1 hover:text-ink ${sorted ? 'text-ink' : ''}`}
                        onClick={() => onSort(column.sort!)}
                      >
                        {column.label}
                        <SortIcon direction={sorted ? sort.direction : undefined} />
                      </button>
                    ) : (
                      column.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className={`transition-opacity ${updating ? 'opacity-50' : ''}`}>
            {data
              ? data.rows.map(row => (
                  <tr
                    key={row.id}
                    className={`group h-(--row-h) hover:bg-hover ${onRow ? 'cursor-pointer' : ''}`}
                    onClick={event => {
                      if (!(event.target as Element).closest('button, a')) onRow?.(row);
                    }}
                  >
                    {columns.map(column => (
                      <td key={column.label} className={`border-b border-line group-last:border-b-0 ${align(column)}`}>
                        {column.cell(row)}
                      </td>
                    ))}
                  </tr>
                ))
              : Array.from({ length: 10 }, (_, index) => (
                  <tr key={index} className="h-(--row-h)">
                    {columns.map(column => (
                      <td key={column.label} className={`border-b border-line ${align(column)}`}>
                        <span className="skeleton inline-block h-3.5 w-3/5 align-middle" />
                      </td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
      {data && paging && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-2 text-muted">
          <div className="flex items-center gap-4">
            <span>
              {count.format((data.page - 1) * paging.pageSize + 1)}–
              {rich('{format} of {format2}', {
                format: count.format((data.page - 1) * paging.pageSize + data.rows.length),
                format2: count.format(data.total),
              })}
            </span>
            <label className="flex items-center gap-2">
              {t('Rows per page')}
              <select
                value={paging.pageSize}
                onChange={event => paging.onPageSize(Number(event.target.value))}
                className="h-(--control-h-small) rounded-control border border-field-line bg-surface px-1.5 text-ink"
              >
                {PAGE_SIZES.map(size => (
                  <option key={size}>{size}</option>
                ))}
              </select>
            </label>
          </div>
          <Pager page={data.page} pageCount={data.pageCount} onPage={paging.onPage} />
        </div>
      )}
    </>
  );
}

function SortIcon({ direction }: { direction?: 'asc' | 'desc' }) {
  if (direction === 'asc') return <ArrowUp size={14} aria-hidden="true" />;
  if (direction === 'desc') return <ArrowDown size={14} aria-hidden="true" />;
  return <ChevronsUpDown size={14} aria-hidden="true" className="opacity-60" />;
}
