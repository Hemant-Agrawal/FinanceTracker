import type { Account } from '@richebutler/contract';
import { Plus, Search } from 'lucide-react';
import { useRef, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useTransactions } from '@/data/api';
import { useAdd } from '@/layout/add';
import { formatFullDay } from '@/lib/date';
import { t } from '@/lib/i18n';
import { thisYear } from '@/lib/periods';
import { entrySlug } from '@/lib/slug';
import { accountOf, categoryOf, fixedName } from '@/lib/wording';
import { paymentLabel } from '@/pages/loan-payments';
import { useTransactionQuery } from '@/pages/transaction-query';
import { Button } from '@/ui/button';
import { EntryIcon } from '@/ui/entry-icon';
import { Problem } from '@/ui/field';
import { Pager } from '@/ui/pager';
import { PeriodPicker } from '@/ui/period-picker';
import { RewardOf } from '@/ui/reward';
import { TransactionAmount } from '@/ui/transaction-amount';
import { Skeleton } from '@/ui/skeleton';

const PAGE_SIZE = 25;

interface AccountEntriesProps {
  account: Account;
  slug: string;
  /** Something more to do, next to adding. */
  action?: ReactNode;
}

/** What happened on the account. Starts with this financial year. */
export function AccountEntries({ account, slug, action }: AccountEntriesProps) {
  const accountId = account.id;
  const add = useAdd();
  const list = useRef<HTMLDivElement>(null);
  const { query, update, turn, isAnyTime } = useTransactionQuery();
  const year = thisYear();
  const isUsual = !query.from && !query.to && !isAnyTime;
  const from = isUsual ? year.from : query.from;
  const to = isUsual ? year.to : query.to;
  const { data, error, isPlaceholderData } = useTransactions({
    space: 'all',
    search: query.search,
    account: [accountId],
    type: 'all',
    sort: 'date',
    direction: 'desc',
    page: query.page,
    pageSize: PAGE_SIZE,
    from,
    to,
  });
  return (
    // As high as the screen at most: only the rows scroll, so the search and the pages stay in reach.
    <section
      aria-label={t('Transactions')}
      className="flex max-h-[calc(100dvh-var(--topbar-h)-var(--bottombar-h)-2rem)] min-h-80 flex-col rounded-card border border-line bg-surface md:max-h-[calc(100dvh-var(--topbar-h)-2rem)]"
    >
      <div className="flex min-h-11 shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line px-4 py-1.5">
        <h2 className="text-section font-semibold">{t('Transactions')}</h2>
        <span className="flex flex-wrap items-center gap-1.5">
          <Link
            to={`/transactions?${new URLSearchParams({ account: slug })}`}
            className="px-2 font-semibold text-accent"
          >
            {t('See all')}
          </Link>
          {action}
          {account.canEdit && (
            <Button
              look="main"
              small
              aria-label={t('Add to {name}', { name: account.name })}
              onClick={() => add({ account })}
            >
              <Plus size={14} aria-hidden="true" />
              {t('Add')}
            </Button>
          )}
        </span>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line px-4 py-3">
        <label className="relative min-w-44 flex-1">
          <span className="sr-only">{t('Search transactions')}</span>
          <Search size={16} aria-hidden="true" className="absolute top-1/2 left-2.5 -translate-y-1/2 text-muted" />
          <input
            type="search"
            placeholder={t('Search name or category')}
            value={query.search}
            onChange={event => update({ q: event.target.value }, true)}
            className="h-(--control-h) w-full rounded-control border border-field-line bg-surface pr-3 pl-8 placeholder:text-muted max-md:text-base"
          />
        </label>
        <PeriodPicker
          from={from}
          to={to}
          onChange={period => update({ ...period, when: period.from || period.to ? '' : 'all' }, true)}
        />
      </div>
      {error && (
        <div className="px-4 py-3">
          <Problem error={error} />
        </div>
      )}
      {!data && !error && <Skeleton inset count={6} />}
      {data?.total === 0 && (
        <p className="px-4 py-6 text-center text-muted">
          {query.search ? t('No matching transactions') : t('Nothing in this time.')}
        </p>
      )}
      {data && data.total > 0 && (
        <div
          ref={list}
          tabIndex={0}
          role="region"
          aria-label={t('List of transactions')}
          className={`min-h-0 flex-1 overflow-x-hidden overflow-y-auto transition-opacity focus-visible:-outline-offset-2 ${isPlaceholderData ? 'opacity-50' : ''}`}
        >
          <ul className="divide-y divide-line">
            {data.rows.map(row => (
              <li key={row.id}>
                <Link
                  to={`/transactions?${new URLSearchParams({ account: slug, open: entrySlug(row) })}`}
                  className="flex items-center gap-3 px-4 py-2 hover:bg-hover focus-visible:-outline-offset-2"
                >
                  <EntryIcon row={row} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{fixedName(row.description)}</span>
                    <span className="block truncate text-small text-muted">
                      {row.type === 'transfer' ? `${accountOf(row)} → ${categoryOf(row)}` : categoryOf(row)}
                      {row.loanPayment?.kind && `, ${paymentLabel(row.loanPayment.kind)}`}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <TransactionAmount row={row} accountId={accountId} className="block" />
                    <span className="block text-small text-muted">
                      <RewardOf row={row} className="mr-2" />
                      {formatFullDay(row.date)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      {data && data.total > 0 && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2 text-muted">
          <span>{data.total === 1 ? t('1 transaction') : t('{total} transactions', { total: data.total })}</span>
          <Pager
            page={data.page}
            pageCount={data.pageCount}
            onPage={page => {
              list.current?.scrollTo({ top: 0 });
              turn(page);
            }}
          />
        </div>
      )}
    </section>
  );
}
