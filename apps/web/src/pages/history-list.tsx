import type { HistoryItem } from '@richebutler/contract';
import { ArrowRight, History } from 'lucide-react';
import { useState } from 'react';
import { useHistory } from '@/data/api';
import { formatTime } from '@/lib/date';
import { rich, t } from '@/lib/i18n';
import { categoryTitle, spaceTitle } from '@/lib/wording';
import { describeChange, sentenceOf } from '@/pages/history-words';
import { Button } from '@/ui/button';
import { Problem } from '@/ui/field';
import { Message } from '@/ui/message';

export interface HistoryFilter {
  space?: string;
  subject?: string;
  /** What was done to the server and to logins, for admins. */
  ofServer?: boolean;
}

/** Newest first. More is loaded at the end, so the list stays in place. */
export function HistoryList({ showSpace, ...filter }: HistoryFilter & { showSpace?: boolean }) {
  const [pages, setPages] = useState(1);
  const { data, error, isPlaceholderData } = useHistory(filter, pages);
  if (error) return <Problem error={error} />;
  if (!data) return <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-40 rounded-card" />;
  return (
    <div className="rounded-card border border-line bg-surface">
      {data.total === 0 && (
        <Message icon={History} title={t('Nothing here yet')}>
          {t('Every change is written down here, with who made it and when.')}
        </Message>
      )}
      <ul className="divide-y divide-line">
        {data.rows.map(item => (
          <li key={item.id} className="px-4 py-3">
            <Line item={item} showSpace={showSpace} />
          </li>
        ))}
      </ul>
      {data.rows.length < data.total && (
        <div className="flex items-center justify-between border-t border-line p-3 text-muted">
          <span>{rich('{count} of {total}', { count: data.rows.length, total: data.total })}</span>
          <Button disabled={isPlaceholderData} onClick={() => setPages(pages + 1)}>
            {t('Load more')}
          </Button>
        </div>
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
      <p className="text-small text-muted">{about.join(' · ')}</p>
    </>
  );
}
