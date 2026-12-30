import { Bell } from 'lucide-react';
import { Popover } from 'radix-ui';
import { useState } from 'react';
import { Link } from 'react-router';
import { useNotifications, useReadAll, useUnreadCount } from '@/data/api';
import { t } from '@/lib/i18n';
import { NotificationRow } from '@/pages/notifications';
import { Problem } from '@/ui/field';

const SHOWN = 8;

/** The newest notifications in a small window under the bell. The page has all of them. */
export function NotificationBell({ className }: { className: string }) {
  const [isOpen, setOpen] = useState(false);
  const unread = useUnreadCount();
  const label = unread > 0 ? t('Notifications, {unread} unread', { unread }) : t('Notifications');
  return (
    <Popover.Root open={isOpen} onOpenChange={setOpen}>
      <Popover.Trigger aria-label={label} title={t('Notifications')} className={className}>
        <Bell size={19} aria-hidden="true" />
        {unread > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-0.5 right-0.5 min-w-4 rounded-full bg-accent px-1 text-center text-[10px] leading-4 font-semibold text-on-accent"
          >
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          collisionPadding={8}
          aria-label={t('Notifications')}
          className="float-enter z-50 flex max-h-(--radix-popover-content-available-height) w-[min(26rem,calc(100vw-1rem))] flex-col rounded-card border border-line bg-surface shadow-float"
        >
          <Newest unread={unread} onLeave={() => setOpen(false)} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Newest({ unread, onLeave }: { unread: number; onLeave: () => void }) {
  const { data, error } = useNotifications(false, 1);
  const readAll = useReadAll();
  return (
    <>
      <div className="flex min-h-11 shrink-0 items-center justify-between gap-3 border-b border-line px-4">
        <h2 className="text-section font-semibold">{t('Notifications')}</h2>
        {unread > 0 && (
          <button
            type="button"
            disabled={readAll.isPending}
            onClick={() => readAll.mutate()}
            className="font-semibold text-accent hover:underline disabled:opacity-50"
          >
            {t('Mark all as read')}
          </button>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <Problem error={error ?? readAll.error} />
        {!data && !error && (
          <div aria-busy="true" aria-label={t('Loading')} className="skeleton m-3 h-24 rounded-card" />
        )}
        {data?.total === 0 && <p className="px-4 py-6 text-center text-muted">{t('No notifications yet')}</p>}
        <ul className="divide-y divide-line">
          {data?.rows.slice(0, SHOWN).map(item => (
            <li key={item.id}>
              <NotificationRow item={item} onLeave={onLeave} />
            </li>
          ))}
        </ul>
      </div>
      <Link
        to="/notifications"
        onClick={onLeave}
        className="flex min-h-11 shrink-0 items-center justify-center rounded-b-card border-t border-line font-semibold text-accent hover:bg-hover"
      >
        {t('See all')}
      </Link>
    </>
  );
}
