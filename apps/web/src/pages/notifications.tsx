import type { Notification } from '@financetracker/contract';
import {
  BellOff,
  Sparkles,
  CalendarClock,
  CircleCheck,
  HardDrive,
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

const TABS: { value: 'all' | 'unread'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'unread', label: 'Unread' },
];

const ICONS: Record<Notification['category'], LucideIcon> = {
  security: ShieldCheck,
  people: Users,
  backup: HardDrive,
  bills: CalendarClock,
  approvals: Sparkles,
};

export function NotificationsPage() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('show') === 'unread' ? 'unread' : 'all';
  const unread = useUnreadCount();
  const readAll = useReadAll();
  return (
    <div className="flex max-w-3xl flex-col gap-3 pb-4">
      <div className="flex min-h-(--control-h) items-center justify-between gap-3">
        <h1 className="text-title font-bold">Notifications</h1>
        {unread > 0 && (
          <Button disabled={readAll.isPending} onClick={() => readAll.mutate()}>
            Mark all as read
          </Button>
        )}
      </div>
      <PillTabs
        label="Show"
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
  if (!data) return <div aria-busy="true" aria-label="Loading" className="skeleton h-40 rounded-card" />;
  return (
    <div className="rounded-card border border-line bg-surface">
      {data.total === 0 &&
        (unreadOnly ? (
          <Message icon={CircleCheck} title="You are up to date">
            There is nothing unread.
          </Message>
        ) : (
          <Message icon={BellOff} title="No notifications yet">
            Messages about your login, your spaces and this server appear here.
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
          {data.rows.length} of {data.total}
          <Button disabled={isPlaceholderData} onClick={() => setPages(pages + 1)}>
            Load more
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
          {!item.read && <span className="sr-only">Unread: </span>}
          {item.title}
        </p>
        {item.body && <p className="text-muted">{item.body}</p>}
        <p className="text-small text-muted">{formatTime(item.createdAt)}</p>
        <Problem error={setRead.error} />
      </div>
      <div className="flex shrink-0 gap-2 max-sm:w-full max-sm:pl-[30px]">
        {item.link && (
          <Button small onClick={open} aria-label={`Open: ${item.title}`}>
            Open
          </Button>
        )}
        <Button
          small
          look="quiet"
          disabled={setRead.isPending}
          onClick={() => setRead.mutate({ id: item.id, read: !item.read })}
          aria-label={`Mark as ${item.read ? 'unread' : 'read'}: ${item.title}`}
        >
          {item.read ? 'Mark unread' : 'Mark read'}
        </Button>
      </div>
    </div>
  );
}
