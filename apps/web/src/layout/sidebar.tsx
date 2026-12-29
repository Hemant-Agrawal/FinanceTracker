import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Tooltip } from 'radix-ui';
import { useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { APP_NAME } from '@/config';
import { useInvitations, useReviewCount, useWaitingCount } from '@/data/api';
import { isWithin, useNavigation, type NavItem } from '@/layout/navigation';
import { useMedia, TABLET } from '@/lib/media';
import { usePreferences } from '@/lib/preferences';
import { Button } from '@/ui/button';
import { rich, t } from '@/lib/i18n';

export function Sidebar() {
  const { menuFolded, toggleMenu } = usePreferences();
  const isTablet = useMedia(TABLET);
  // Tablets have no room for the open menu.
  const folded = menuFolded || isTablet;

  return (
    <aside
      className="flex shrink-0 flex-col overflow-hidden border-r border-line bg-surface transition-[width] duration-200"
      style={{ width: folded ? 'var(--menu-w-folded)' : 'var(--menu-w)' }}
    >
      <div
        className={`flex h-(--topbar-h) shrink-0 items-center ${folded ? 'justify-center' : 'justify-between pr-2 pl-5'}`}
      >
        {!folded && (
          <span className="flex min-w-0 items-center gap-2 text-section font-bold">
            <img src="/icon.svg" alt="" className="size-7" />
            <span className="truncate">{APP_NAME}</span>
          </span>
        )}
        {isTablet && <img src="/icon.svg" alt={APP_NAME} className="size-7" />}
        {!isTablet && (
          <Button
            look="quiet"
            icon
            onClick={toggleMenu}
            aria-label={folded ? t('Open menu') : t('Fold menu')}
            aria-expanded={!folded}
          >
            {folded ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </Button>
        )}
      </div>
      <NavList folded={folded} />
    </aside>
  );
}

export function NavList({ folded = false, onNavigate }: { folded?: boolean; onNavigate?: () => void }) {
  const { pathname } = useLocation();
  const groups = useNavigation();
  const invitations = useInvitations().data?.length ?? 0;
  const waiting = useWaitingCount();
  const badges: Record<string, number> = {
    '/people': invitations,
    '/assistants': waiting,
    '/transactions': useReviewCount(),
  };
  const list = useRef<HTMLElement>(null);
  const [top, setTop] = useState<number>();

  useLayoutEffect(() => {
    const current = list.current?.querySelector<HTMLElement>('[aria-current="page"]');
    setTop(current?.offsetTop);
  }, [pathname, folded, groups.length]);

  return (
    <nav
      ref={list}
      aria-label={t('Main')}
      className="relative flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto px-3 pb-3"
    >
      {top !== undefined && (
        <span
          aria-hidden="true"
          className="glide absolute inset-x-3 top-0 h-(--control-h) rounded-control bg-accent-soft"
          style={{ transform: `translateY(${top}px)` }}
        />
      )}
      <Tooltip.Provider delayDuration={0}>
        {groups.map((group, index) => (
          <div key={group.label ?? index} className={group.atBottom ? 'mt-auto' : ''}>
            {group.atBottom && <div className="mx-2 my-2 h-px bg-line" />}
            {group.label && (
              <div className="flex h-9 items-end px-2 pb-1 text-small font-semibold text-muted">
                {folded ? <span className="mb-2 h-px w-full bg-line" /> : group.label}
              </div>
            )}
            {group.items.map(item => (
              <NavRow
                key={item.to}
                item={item}
                isCurrent={isWithin(item, pathname)}
                folded={folded}
                badge={badges[item.to] ?? 0}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        ))}
      </Tooltip.Provider>
    </nav>
  );
}

interface NavRowProps {
  item: NavItem;
  isCurrent: boolean;
  folded: boolean;
  /** Things waiting there. Hidden when zero. */
  badge: number;
  onNavigate?: () => void;
}

function NavRow({ item, isCurrent, folded, badge, onNavigate }: NavRowProps) {
  const Icon = item.icon;
  const link = (
    <Link
      to={item.to}
      aria-current={isCurrent ? 'page' : undefined}
      onClick={onNavigate}
      className="nav-row relative flex h-(--control-h) items-center gap-3 rounded-control px-2 whitespace-nowrap text-muted transition-colors hover:text-ink focus-visible:-outline-offset-2 aria-[current=page]:font-semibold aria-[current=page]:text-accent"
    >
      <Icon size={20} strokeWidth={1.75} data-move={item.move} className="shrink-0" aria-hidden="true" />
      <span className={folded ? 'sr-only' : ''}>{item.label}</span>
      {badge > 0 && (
        <span
          className={
            folded
              ? 'absolute top-1 right-1 size-2 rounded-full bg-accent'
              : 'ml-auto rounded-full bg-accent px-1.5 text-small font-semibold text-on-accent'
          }
        >
          <span aria-hidden="true">{!folded && (badge > 99 ? '99+' : badge)}</span>
          <span className="sr-only">{rich('{badge} new', { badge })}</span>
        </span>
      )}
    </Link>
  );
  if (!folded) return link;
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{link}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="right"
          sideOffset={10}
          className="float-enter z-50 rounded-control bg-ink px-2.5 py-1.5 font-medium text-page"
        >
          {item.label}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
