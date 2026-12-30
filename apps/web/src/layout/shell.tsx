import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { useCurrentUser, useUnreadCount } from '@/data/api';
import { AddProvider } from '@/layout/add';
import { BottomBar } from '@/layout/bottom-bar';
import { isInSettings, rememberPage } from '@/layout/navigation';
import { PhoneMenu } from '@/layout/phone-menu';
import { Sidebar } from '@/layout/sidebar';
import { Topbar } from '@/layout/topbar';
import { WaitingBar } from '@/layout/waiting-bar';
import { PHONE, useMedia } from '@/lib/media';
import { onPushOpened, refreshPush, showUnread } from '@/lib/push';
import { PersonPictures } from '@/ui/person-pictures';
import { CategoryPictures } from '@/ui/category-icons';
import { rememberCountry, t } from '@/lib/i18n';

/** Menu and top bar stay mounted and still. Only the area inside <main> changes. */
export function Shell() {
  const isPhone = useMedia(PHONE);
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname, search } = useLocation();
  useEffect(() => {
    if (!isInSettings(pathname)) rememberPage(pathname + search);
  }, [pathname, search]);
  usePhoneNotifications();
  useFrameColour();
  const { country } = useCurrentUser();
  useEffect(() => rememberCountry(country ?? ''), [country]);
  return (
    <PersonPictures>
      <CategoryPictures>
        <AddProvider>
          <div className="flex h-dvh flex-col">
            <a
              href="#content"
              className="sr-only z-50 rounded-control bg-accent px-3 py-2 font-semibold text-on-accent focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
            >
              {t('Skip to content')}
            </a>
            <Topbar onMenu={() => setMenuOpen(true)} />
            <div className="flex min-h-0 flex-1">
              {!isPhone && <Sidebar />}
              <div className="flex min-w-0 flex-1 flex-col">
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
              </div>
            </div>
            {isPhone && <BottomBar onMenu={() => setMenuOpen(true)} />}
            {isPhone && <PhoneMenu open={menuOpen} onOpenChange={setMenuOpen} />}
          </div>
        </AddProvider>
      </CategoryPictures>
    </PersonPictures>
  );
}

/** The bar of a phone's browser continues the top bar. The sign-in pages get their own colour back. */
function useFrameColour(): void {
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const frame = document.querySelector('header.frame');
    if (!meta || !frame) return;
    const before = meta.content;
    const update = () => {
      meta.content = getComputedStyle(frame).backgroundColor;
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributeFilter: ['data-theme'] });
    return () => {
      observer.disconnect();
      meta.content = before;
    };
  }, []);
}

function usePhoneNotifications(): void {
  const { id } = useCurrentUser();
  const unread = useUnreadCount();
  const navigate = useNavigate();
  useEffect(() => void refreshPush(id), [id]);
  useEffect(() => showUnread(id, unread), [id, unread]);
  useEffect(() => onPushOpened(link => void navigate(link)), [navigate]);
}
