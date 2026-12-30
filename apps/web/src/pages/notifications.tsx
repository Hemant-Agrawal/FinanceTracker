import type { Notification } from '@richebutler/contract';
import {
  BellOff,
  Sparkles,
  CalendarClock,
  CircleArrowUp,
  CircleCheck,
  HardDrive,
  Mail,
  MailOpen,
  ShieldCheck,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useNotifications, useReadAll, useSetRead, useUnreadCount } from '@/data/api';
import { formatTime } from '@/lib/date';
import { Button } from '@/ui/button';
import { Problem } from '@/ui/field';
import { Message } from '@/ui/message';
import { PillTabs } from '@/ui/pill-tabs';
import { rich, t, translated } from '@/lib/i18n';

const TABS: { value: 'all' | 'unread'; label: string }[] = [
  { value: 'all', label: t('All') },
  { value: 'unread', label: t('Unread') },
];

const ICONS: Record<Notification['category'], LucideIcon> = {
  security: ShieldCheck,
  people: Users,
  backup: HardDrive,
  bills: CalendarClock,
  approvals: Sparkles,
  updates: CircleArrowUp,
};

export function NotificationsPage() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('show') === 'unread' ? 'unread' : 'all';
  const unread = useUnreadCount();
  const readAll = useReadAll();
  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <div className="flex min-h-(--control-h) flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h1 className="text-title font-bold">{t('Notifications')}</h1>
        {unread > 0 && (
          <Button disabled={readAll.isPending} onClick={() => readAll.mutate()}>
            {t('Mark all as read')}
          </Button>
        )}
      </div>
      <PillTabs
        label={t('Show')}
        value={tab}
        options={TABS}
        onChange={next => setParams(next === 'unread' ? { show: next } : {})}
      />
      <Problem error={readAll.error} />
      <Feed key={tab} unreadOnly={tab === 'unread'} />
    </div>
  );
}

function Feed({ unreadOnly }: { unreadOnly: boolean }) {
  const [pages, setPages] = useState(1);
  const { data, error, isPlaceholderData } = useNotifications(unreadOnly, pages);
  if (error) return <Problem error={error} />;
  if (!data) return <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-40 rounded-card" />;
  return (
    <div className="rounded-card border border-line bg-surface">
      {data.total === 0 &&
        (unreadOnly ? (
          <Message icon={CircleCheck} title={t('You are up to date')}>
            {t('There is nothing unread.')}
          </Message>
        ) : (
          <Message icon={BellOff} title={t('No notifications yet')}>
            {t('Messages about your login, your spaces and this server appear here.')}
          </Message>
        ))}
      <ul className="divide-y divide-line">
        {data.rows.map(item => (
          <li key={item.id}>
            <Row item={item} />
          </li>
        ))}
      </ul>
      {data.rows.length < data.total && (
        <div className="flex items-center justify-between border-t border-line p-3 text-muted">
          {rich('{count} of {total}', { count: data.rows.length, total: data.total })}
          <Button disabled={isPlaceholderData} onClick={() => setPages(pages + 1)}>
            {t('Load more')}
          </Button>
        </div>
      )}
    </div>
  );
}

function Row({ item }: { item: Notification }) {
  const setRead = useSetRead();
  const navigate = useNavigate();
  const Icon = ICONS[item.category];
  const open = () => {
    if (!item.read) setRead.mutate({ id: item.id, read: true });
    if (item.link) void navigate(item.link);
  };
  return (
    <div className="flex flex-wrap items-start gap-x-3 gap-y-2 px-4 py-3">
      <Icon size={18} aria-hidden="true" className={`mt-0.5 shrink-0 ${item.read ? 'text-muted' : 'text-accent'}`} />
      <div className="min-w-0 flex-1 basis-48">
        <p className={item.read ? '' : 'font-semibold'}>
          {!item.read && <span className="sr-only">{t('Unread:')} </span>}
          {translated(item.title)}
        </p>
        {item.body && <p className="text-muted">{translated(item.body)}</p>}
        <p className="text-small text-muted">{formatTime(item.createdAt)}</p>
        <Problem error={setRead.error} />
      </div>
      <div className="flex shrink-0 gap-2 max-sm:w-full max-sm:pl-[30px]">
        {item.link && (
          <Button small onClick={open} aria-label={t('Open: {title}', { title: translated(item.title) })}>
            {t('Open')}
          </Button>
        )}
        <Button
          small
          look="quiet"
          disabled={setRead.isPending}
          onClick={() => setRead.mutate({ id: item.id, read: !item.read })}
          aria-label={t('Mark as {word}: {title}', {
            word: item.read ? t('unread') : t('read'),
            title: translated(item.title),
          })}
        >
          {item.read ? t('Mark unread') : t('Mark read')}
        </Button>
      </div>
    </div>
  );
}

interface NotificationRowProps {
  item: Notification;
  /** After it opened a page. */
  onLeave: () => void;
}

/** The short form for the window under the bell: a click opens it, and the button at the end marks it. */
export function NotificationRow({ item, onLeave }: NotificationRowProps) {
  const setRead = useSetRead();
  const navigate = useNavigate();
  const Icon = ICONS[item.category];
  const open = () => {
    if (!item.read) setRead.mutate({ id: item.id, read: true });
    if (!item.link) return;
    onLeave();
    void navigate(item.link);
  };
  const Mark = item.read ? Mail : MailOpen;
  const label = item.read ? t('Mark unread') : t('Mark read');
  return (
    <div className={`flex items-start gap-1 pr-2 ${item.read ? '' : 'bg-accent-soft/40'}`}>
      <button
        type="button"
        onClick={open}
        className="flex min-w-0 flex-1 items-start gap-3 py-2.5 pr-1 pl-4 text-left hover:bg-hover focus-visible:-outline-offset-2"
      >
        <Icon size={18} aria-hidden="true" className={`mt-0.5 shrink-0 ${item.read ? 'text-muted' : 'text-accent'}`} />
        <span className="min-w-0 flex-1">
          <span className={`block ${item.read ? '' : 'font-semibold'}`}>
            {!item.read && <span className="sr-only">{t('Unread:')} </span>}
            {translated(item.title)}
          </span>
          {item.body && <span className="line-clamp-2 text-small text-muted">{translated(item.body)}</span>}
          <span className="block text-small text-muted">{formatTime(item.createdAt)}</span>
          <Problem error={setRead.error} />
        </span>
      </button>
      <Button
        small
        icon
        look="quiet"
        className="mt-2"
        disabled={setRead.isPending}
        title={label}
        aria-label={t('Mark as {word}: {title}', {
          word: item.read ? t('unread') : t('read'),
          title: translated(item.title),
        })}
        onClick={() => setRead.mutate({ id: item.id, read: !item.read })}
      >
        <Mark size={15} aria-hidden="true" />
      </Button>
    </div>
  );
}
