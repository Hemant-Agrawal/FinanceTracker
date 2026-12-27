import type { AiRequest, AiValue } from '@financetracker/contract';
import { Check, X } from 'lucide-react';
import { useState } from 'react';
import { useDecide, useUndoRequest } from '@/data/api';
import { formatTime } from '@/lib/date';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Problem } from '@/ui/field';

const SHOWN = 5;
const STATUS: Record<AiRequest['status'], string> = {
  pending: 'Waiting',
  done: 'Done',
  approved: 'Approved',
  rejected: 'Turned down',
  undone: 'Undone',
};

function Value({ value }: { value: AiValue }) {
  if ('text' in value) return <>{value.text}</>;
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
          <p className="font-semibold">{request.title}</p>
          <p className="text-small text-muted">
            {request.connection} for {request.requestedBy}, {request.spaceName}, {formatTime(request.createdAt)}
          </p>
        </div>
        {request.canDecide ? (
          <span className="flex gap-2">
            <Button
              small
              disabled={busy}
              aria-label={`Turn down: ${request.title}`}
              onClick={() => decide.mutate({ id: request.id, approve: false })}
            >
              <X size={16} aria-hidden="true" />
              Turn down
            </Button>
            {hidden > 0 ? (
              // Nobody should approve something they have not been shown.
              <Button small look="main" onClick={() => setShowAll(true)}>
                Show all {request.changes.length} first
              </Button>
            ) : (
              <Button
                small
                look="main"
                disabled={busy}
                aria-label={`Approve: ${request.title}`}
                onClick={() => decide.mutate({ id: request.id, approve: true })}
              >
                <Check size={16} aria-hidden="true" />
                Approve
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
                aria-label={`Undo: ${request.title}`}
                onClick={() => undo.mutate(request.id)}
              >
                Undo
              </Button>
            )}
          </span>
        )}
      </div>
      <ul className="mt-2 space-y-1">
        {changes.map((change, index) => (
          <li key={index} className="flex flex-wrap justify-between gap-x-4">
            <span className="text-muted">{change.label}</span>
            <span className="font-medium">
              {change.before && (
                <span className={change.after ? 'text-muted line-through' : 'line-through'}>
                  <Value value={change.before} />
                </span>
              )}
              {change.before && change.after && <span className="sr-only"> becomes </span>}{' '}
              {change.after && <Value value={change.after} />}
            </span>
          </li>
        ))}
      </ul>
      {hidden > 0 && !request.canDecide && (
        <button
          className="min-h-(--control-h-small) font-semibold text-accent underline underline-offset-4"
          onClick={() => setShowAll(true)}
        >
          Show all {request.changes.length}
        </button>
      )}
      {hidden > 0 && request.canDecide && <p className="mt-1 text-muted">And {hidden} more.</p>}
      {request.status === 'pending' && request.note && <p className="mt-2 text-small text-muted">{request.note}</p>}
      {request.reason && (
        <p className="mt-2 text-small text-muted">
          {request.connection} says: “{request.reason}”
        </p>
      )}
      <Problem error={decide.error ?? undo.error} />
    </div>
  );
}
