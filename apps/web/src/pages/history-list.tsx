import type { HistoryItem } from '@richebutler/contract';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ArrowRight, History, SearchX } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useHistory, type HistoryFilter } from '@/data/api';
import { formatTime } from '@/lib/date';
import { t } from '@/lib/i18n';
import { categoryTitle, spaceTitle } from '@/lib/wording';
import { describeChange, sentenceOf } from '@/pages/history-words';
import { Button } from '@/ui/button';
import { Problem } from '@/ui/field';
import { Message } from '@/ui/message';

interface HistoryListProps {
  filter: HistoryFilter;
  showSpace?: boolean;
}

const ESTIMATED_HEIGHT = 64;
/** Loads more this many lines before the end, so most people never see it wait. */
const AHEAD = 12;

/** Scrolls by itself and never ends: only the lines in sight are drawn, and more are read on the way down. */
export function HistoryScroll({
  filter,
  showSpace,
  plain,
  className = '',
}: HistoryListProps & {
  className?: string;
  /** Without a card around it, where it already stands in one. */ plain?: boolean;
}) {
  const { data, error, hasNextPage, isFetchingNextPage, fetchNextPage, isPlaceholderData } = useHistory(filter);
  const scroller = useRef<HTMLDivElement>(null);
  const rows = data?.pages.flatMap(page => page.rows) ?? [];
  const total = data?.pages[0]?.total ?? 0;
  // The compiler leaves this component alone, because the list changes without its props changing.
  // eslint-disable-next-line react-hooks/incompatible-library
  const virtual = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scroller.current,
    estimateSize: () => ESTIMATED_HEIGHT,
    getItemKey: index => rows[index]!.id,
    overscan: 6,
  });
  const shown = virtual.getVirtualItems();
  const last = shown.at(-1)?.index ?? 0;
  const isNearEnd = rows.length > 0 && last >= rows.length - AHEAD;
  useEffect(() => {
    if (isNearEnd && hasNextPage && !isFetchingNextPage && !error) void fetchNextPage();
  }, [isNearEnd, hasNextPage, isFetchingNextPage, error, fetchNextPage]);
  // Another question starts at its newest line.
  const question = JSON.stringify(filter);
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [question]);

  return (
    <div
      className={`flex min-h-0 flex-col ${plain ? 'border-t border-line' : 'rounded-card border border-line bg-surface'} ${className}`}
    >
      {error && (
        <div className="p-4">
          <Problem error={error} />
        </div>
      )}
      {!data && !error && <div aria-busy="true" aria-label={t('Loading')} className="skeleton m-4 h-40" />}
      {data && rows.length === 0 && (
        <Nothing isFiltered={Boolean(filter.search || filter.area?.length || filter.via || filter.from || filter.to)} />
      )}
      <div
        ref={scroller}
        tabIndex={0}
        role="region"
        aria-label={t('History')}
        className={`@container min-h-0 flex-1 overflow-y-auto focus-visible:-outline-offset-2 ${isPlaceholderData ? 'opacity-50' : ''} ${rows.length === 0 ? 'hidden' : ''}`}
      >
        <ul className="relative" style={{ height: virtual.getTotalSize() }}>
          {shown.map(({ index, key, start }) => (
            <li
              key={key}
              ref={virtual.measureElement}
              data-index={index}
              aria-setsize={total}
              aria-posinset={index + 1}
              style={{ transform: `translateY(${start}px)` }}
              className={`absolute inset-x-0 top-0 ${LINE} ${index > 0 ? 'border-t border-line' : ''}`}
            >
              <Line item={rows[index]!} showSpace={showSpace} />
            </li>
          ))}
        </ul>
      </div>
      {rows.length > 0 && (
        <p className="shrink-0 border-t border-line px-4 py-2 text-small text-muted" aria-live="polite">
          {isFetchingNextPage ? t('Loading') : total === 1 ? t('1 change') : t('{total} changes', { total })}
        </p>
      )}
    </div>
  );
}

const LINE = 'px-4 py-3 @3xl:flex @3xl:items-baseline @3xl:justify-between @3xl:gap-8';

function Nothing({ isFiltered }: { isFiltered: boolean }) {
  return isFiltered ? (
    <Message icon={SearchX} title={t('Nothing found')}>
      {t('Try a shorter word, or fewer filters.')}
    </Message>
  ) : (
    <Message icon={History} title={t('Nothing here yet')}>
      {t('Every change is written down here, with who made it and when.')}
    </Message>
  );
}

/** The few lines of one transaction, as a part of something that scrolls already. */
export function HistoryList({ filter }: HistoryListProps) {
  const { data, error, hasNextPage, isFetchingNextPage, fetchNextPage } = useHistory(filter);
  if (error) return <Problem error={error} />;
  if (!data) return <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-40 rounded-card" />;
  const rows = data.pages.flatMap(page => page.rows);
  return (
    <div className="rounded-card border border-line bg-surface">
      {rows.length === 0 && <Nothing isFiltered={false} />}
      <ul className="divide-y divide-line">
        {rows.map(item => (
          <li key={item.id} className="px-4 py-3">
            <Line item={item} />
          </li>
        ))}
      </ul>
      {hasNextPage && (
        <Button className="m-3" disabled={isFetchingNextPage} onClick={() => void fetchNextPage()}>
          {t('Load more')}
        </Button>
      )}
    </div>
  );
}

const VIA: Partial<Record<HistoryItem['via'], string>> = {
  ai: t('through an AI assistant'),
  api: t('through an API key'),
  cli: t('on the server itself'),
};

function Line({ item, showSpace }: { item: HistoryItem; showSpace?: boolean }) {
  const about = [
    item.who ?? t('The server'),
    VIA[item.via],
    showSpace && item.spaceName && spaceTitle(item.spaceName),
    formatTime(item.at),
  ].filter(Boolean);
  return (
    <>
      <div className="min-w-0">
        <p className="wrap-anywhere">
          <span className="font-semibold">{sentenceOf(item)}</span>
          {item.name && <> · {item.name === 'All spending' ? t('All spending') : categoryTitle(item.name)}</>}
          {item.count !== null && <> · {item.count}</>}
        </p>
        {item.changes.length > 0 && (
          <dl className="my-1 grid gap-x-3 gap-y-0.5 text-small sm:grid-cols-[auto_1fr]">
            {item.changes.map(change => {
              const { label, from, to } = describeChange(change);
              return (
                <div key={change.field} className="contents">
                  <dt className="text-muted">{label}</dt>
                  <dd className="flex flex-wrap items-center gap-x-1.5 wrap-anywhere max-sm:mb-1">
                    {to === undefined ? (
                      t('Changed')
                    ) : (
                      <>
                        <span className="text-muted line-through">{from}</span>
                        <ArrowRight size={13} aria-label={t('changed to')} className="shrink-0 text-muted" />
                        <span>{to}</span>
                      </>
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
        )}
      </div>
      <p className="shrink-0 text-small text-muted @3xl:max-w-1/2 @3xl:text-right">{about.join(' · ')}</p>
    </>
  );
}
