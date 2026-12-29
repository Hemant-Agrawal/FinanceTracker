import type { AiRequest, AiValue } from '@richebutler/contract';
import { Check, X } from 'lucide-react';
import { useState } from 'react';
import { useDecide, useUndoRequest } from '@/data/api';
import { formatTime } from '@/lib/date';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Problem } from '@/ui/field';
import { rich, t, translated } from '@/lib/i18n';
import { spaceTitle, categoryTitle } from '@/lib/wording';

const SHOWN = 5;
/** The words of the server for the change of a category. */
const CATEGORY = 'Category or receiving account';
const STATUS: Record<AiRequest['status'], string> = {
  pending: t('Waiting'),
  done: t('Done'),
  approved: t('Approved'),
  rejected: t('Turned down'),
  undone: t('Undone'),
};

/** Behind the description, as in "Milk, 3 Jan, Groceries, HDFC". The description itself stays as it was written. */
function withCategory(text: string): string {
  const [first = '', ...rest] = translated(text).split(', ');
  return [first, ...rest.map(categoryTitle)].join(', ');
}

function Value({ value, isCategory }: { value: AiValue; isCategory: boolean }) {
  if ('text' in value) return <>{isCategory ? categoryTitle(translated(value.text)) : withCategory(value.text)}</>;
  return <Amount value={value.amount} format="total" />;
}

/** One request of an assistant. What will change is worked out by the server. Only the quoted reason is the assistant's own. */
export function RequestCard({ request }: { request: AiRequest }) {
  const decide = useDecide();
  const undo = useUndoRequest();
  const [showAll, setShowAll] = useState(false);
  const hidden = showAll ? 0 : Math.max(0, request.changes.length - SHOWN);
  const changes = showAll ? request.changes : request.changes.slice(0, SHOWN);
  const busy = decide.isPending || undo.isPending;
  return (
    <div className="px-4 py-3">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-60">
          <p className="font-semibold">{translated(request.title)}</p>
          <p className="text-small text-muted">
            {rich('{connection} for {requestedBy}, {spaceName}, {createdAt}', {
              connection: request.connection,
              requestedBy: request.requestedBy,
              spaceName: spaceTitle(request.spaceName),
              createdAt: formatTime(request.createdAt),
            })}
          </p>
        </div>
        {request.canDecide ? (
          <span className="flex gap-2">
            <Button
              small
              disabled={busy}
              aria-label={t('Turn down: {title}', { title: translated(request.title) })}
              onClick={() => decide.mutate({ id: request.id, approve: false })}
            >
              <X size={16} aria-hidden="true" />
              {t('Turn down')}
            </Button>
            {hidden > 0 ? (
              // Nobody should approve something they have not been shown.
              // Nobody should approve something they have not been shown.
              <Button small look="main" onClick={() => setShowAll(true)}>
                {rich('Show all {count} first', { count: request.changes.length })}
              </Button>
            ) : (
              <Button
                small
                look="main"
                disabled={busy}
                aria-label={t('Approve: {title}', { title: translated(request.title) })}
                onClick={() => decide.mutate({ id: request.id, approve: true })}
              >
                <Check size={16} aria-hidden="true" />
                {t('Approve')}
              </Button>
            )}
          </span>
        ) : (
          <span className="flex items-center gap-3 text-muted">
            {STATUS[request.status]}
            {request.canUndo && (
              <Button
                small
                disabled={busy}
                aria-label={t('Undo: {title}', { title: translated(request.title) })}
                onClick={() => undo.mutate(request.id)}
              >
                {t('Undo')}
              </Button>
            )}
          </span>
        )}
      </div>
      <ul className="mt-2 space-y-1">
        {changes.map((change, index) => (
          <li key={index} className="flex flex-wrap justify-between gap-x-4">
            <span className="text-muted">{withCategory(change.label)}</span>
            <span className="font-medium">
              {change.before && (
                <span className={change.after ? 'text-muted line-through' : 'line-through'}>
                  <Value value={change.before} isCategory={change.label === CATEGORY} />
                </span>
              )}
              {change.before && change.after && <span className="sr-only"> {t('becomes')} </span>}{' '}
              {change.after && <Value value={change.after} isCategory={change.label === CATEGORY} />}
            </span>
          </li>
        ))}
      </ul>
      {hidden > 0 && !request.canDecide && (
        <button
          className="min-h-(--control-h-small) font-semibold text-accent underline underline-offset-4"
          onClick={() => setShowAll(true)}
        >
          {rich('Show all {count}', { count: request.changes.length })}
        </button>
      )}
      {hidden > 0 && request.canDecide && <p className="mt-1 text-muted">{rich('And {hidden} more.', { hidden })}</p>}
      {request.status === 'pending' && request.note && (
        <p className="mt-2 text-small text-muted">{translated(request.note)}</p>
      )}
      {request.reason && (
        <p className="mt-2 text-small text-muted">
          {rich('{connection} says: “{reason}”', { connection: request.connection, reason: request.reason })}
        </p>
      )}
      <Problem error={decide.error ?? undo.error} />
    </div>
  );
}
