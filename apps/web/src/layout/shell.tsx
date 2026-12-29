import { useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { useCurrentUser, useUnreadCount } from '@/data/api';
import { AddProvider } from '@/layout/add';
import { BottomBar } from '@/layout/bottom-bar';
import { Sidebar } from '@/layout/sidebar';
import { Topbar } from '@/layout/topbar';
import { WaitingBar } from '@/layout/waiting-bar';
import { PHONE, useMedia } from '@/lib/media';
import { onPushOpened, refreshPush, showUnread } from '@/lib/push';
import { t } from '@/lib/i18n';

/** Menu and top bar stay mounted and still. Only the area inside <main> changes. */
export function Shell() {
  const isPhone = useMedia(PHONE);
  const { pathname } = useLocation();
  usePhoneNotifications();
  return (
    <AddProvider>
      <div className="flex h-dvh">
        <a
          href="#content"
          className="sr-only z-50 rounded-control bg-accent px-3 py-2 font-semibold text-on-accent focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          {t('Skip to content')}
        </a>
        {!isPhone && <Sidebar />}
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar />
          <WaitingBar />
          <main
            id="content"
            tabIndex={-1}
            className="relative min-h-0 flex-1 overflow-y-auto outline-none md:[scrollbar-gutter:stable]"
          >
            <div key={pathname} className="page-enter p-4 md:h-full">
              <Outlet />
            </div>
          </main>
          {isPhone && <BottomBar />}
        </div>
      </div>
    </AddProvider>
  );
}

function usePhoneNotifications(): void {
  const { id } = useCurrentUser();
  const unread = useUnreadCount();
  const navigate = useNavigate();
  useEffect(() => void refreshPush(id), [id]);
  useEffect(() => showUnread(id, unread), [id, unread]);
  useEffect(() => onPushOpened(link => void navigate(link)), [navigate]);
}
