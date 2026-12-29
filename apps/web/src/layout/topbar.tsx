import { Bell, Eye, EyeOff, Plus } from 'lucide-react';
import { Link, NavLink } from 'react-router';
import { APP_NAME } from '@/config';
import { useCurrentUser, useUnreadCount } from '@/data/api';
import { useAdd } from '@/layout/add';
import { ProfileMenu } from '@/layout/profile-menu';
import { usePreferences } from '@/lib/preferences';
import { Button } from '@/ui/button';
import { t } from '@/lib/i18n';

const ICON_LINK =
  'relative inline-flex size-(--control-h) shrink-0 items-center justify-center rounded-control transition-colors hover:bg-hover aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent';

export function Topbar() {
  const { amountsHidden, toggleAmounts } = usePreferences();
  const { spaces } = useCurrentUser();
  const unread = useUnreadCount();
  const add = useAdd();
  const canAdd = spaces.some(item => item.role !== 'viewer');
  return (
    <header className="flex h-(--topbar-h) shrink-0 items-center gap-1 border-b border-line bg-surface px-4">
      {/* The menu at the side has it on larger screens. */}
      <Link
        to="/"
        aria-label={t('{APP_NAME}, home', { APP_NAME })}
        className="flex min-w-0 items-center gap-2 rounded-control text-section font-bold md:hidden"
      >
        <img src="/icon.svg" alt="" className="size-8 shrink-0" />
        <span className="truncate">{APP_NAME}</span>
      </Link>
      <span className="flex-1" />
      {canAdd && (
        <Button look="main" className="mr-1 max-md:hidden" onClick={() => add()}>
          <Plus size={16} />
          {t('Add')}
        </Button>
      )}
      <Button look="quiet" icon onClick={toggleAmounts} aria-label={t('Hide amounts')} aria-pressed={amountsHidden}>
        {amountsHidden ? <EyeOff size={19} /> : <Eye size={19} />}
      </Button>
      <NavLink
        to="/notifications"
        aria-label={unread > 0 ? t('Notifications, {unread} unread', { unread }) : t('Notifications')}
        className={ICON_LINK}
      >
        <Bell size={19} aria-hidden="true" />
        {unread > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-0.5 right-0.5 min-w-4 rounded-full bg-accent px-1 text-center text-[10px] leading-4 font-semibold text-on-accent"
          >
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </NavLink>
      <ProfileMenu />
    </header>
  );
}
