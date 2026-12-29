import { CloudOff, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { sendWaiting, useCurrentUser } from '@/data/api';
import { formatDay } from '@/lib/date';
import { dropWaiting, saveForLater, useIsOnline, useOfflineOn, useWaitingEntries } from '@/lib/offline';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { rich, t, translated } from '@/lib/i18n';
import { categoryTitle } from '@/lib/wording';

const TRY_AGAIN_MS = 30_000;

/** Says that there is no connection, and what still waits to be sent. Nothing to see otherwise. */
export function WaitingBar() {
  const { id, spaces } = useCurrentUser();
  const spaceIds = spaces.map(space => space.id).join();
  const isOn = useOfflineOn();
  const isOnline = useIsOnline();
  const waiting = useWaitingEntries(id);
  const [open, setOpen] = useState(false);
  const sendable = waiting.filter(item => !item.problem).length;

  // At each start, and as soon as it is turned on.
  useEffect(() => {
    if (isOn && isOnline) void saveForLater(spaceIds.split(','));
  }, [isOn, isOnline, spaceIds]);

  useEffect(() => {
    if (sendable === 0 || !isOnline) return;
    void sendWaiting(id);
    // Being online does not mean that the server at home can be reached.
    const timer = setInterval(() => void sendWaiting(id), TRY_AGAIN_MS);
    return () => clearInterval(timer);
  }, [id, isOnline, sendable]);

  if (waiting.length === 0 && (isOnline || !isOn)) return null;
  const count = waiting.length === 1 ? t('1 entry waits') : t('{count} entries wait', { count: waiting.length });
  return (
    <div role="status" className="flex shrink-0 items-center gap-3 border-b border-line bg-accent-soft px-4 py-2">
      <CloudOff size={16} aria-hidden="true" className="shrink-0" />
      <p className="min-w-0 flex-1 text-small">
        {waiting.length > 0
          ? t('{count} on this device until the server can be reached.', { count })
          : t('No connection. You can still add money, it is sent later.')}
      </p>
      {waiting.length > 0 && (
        <Button small onClick={() => setOpen(true)}>
          {t('Show')}
        </Button>
      )}
      <Dialog title={t('Waiting to be sent')} open={open && waiting.length > 0} onOpenChange={setOpen}>
        <ul className="divide-y divide-line">
          {waiting.map(({ entry, problem }) => (
            <li key={entry.id} className="flex items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{entry.description}</p>
                <p className="text-small text-muted">
                  {formatDay(entry.date)}
                  {entry.category && `, ${categoryTitle(entry.category)}`}
                </p>
                {problem && (
                  <p className="text-small text-loss">
                    {rich('Not taken: {problem}', { problem: translated(problem) })}
                  </p>
                )}
              </div>
              <Amount value={entry.amount} className="font-semibold" />
              <Button
                small
                aria-label={t('Delete {description}', { description: entry.description })}
                onClick={() =>
                  window.confirm(
                    t('Delete {description}? It was not saved yet.', { description: entry.description })
                  ) && dropWaiting(entry.id)
                }
              >
                {t('Delete')}
              </Button>
            </li>
          ))}
        </ul>
        <Button className="mt-4" onClick={() => void sendWaiting(id)}>
          <RefreshCw size={16} />
          {t('Try now')}
        </Button>
      </Dialog>
    </div>
  );
}
