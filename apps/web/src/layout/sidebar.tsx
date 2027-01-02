import { ArrowLeft, ChevronDown, type LucideIcon } from 'lucide-react';
import { DropdownMenu, Tooltip } from 'radix-ui';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { useInvitations, useReviewCount, useWaitingCount } from '@/data/api';
import {
  isInSettings,
  isWithin,
  lastPage,
  useNavigation,
  useSettingsNavigation,
  type NavGroup,
  type NavItem,
} from '@/layout/navigation';
import { PHONE, TABLET, useMedia } from '@/lib/media';
import { UpdateNotice } from '@/layout/update-notice';
import { usePreferences } from '@/lib/preferences';
import { rich, t } from '@/lib/i18n';

const ROW =
  'nav-row relative flex h-(--control-h) w-full shrink-0 items-center gap-3 rounded-control px-2 text-left whitespace-nowrap text-muted transition-colors hover:text-ink focus-visible:-outline-offset-2 data-current:font-semibold data-current:text-accent';

/** Tablets have no room for the open menu. */
export function useMenuFolded(): boolean {
  const { menuFolded } = usePreferences();
  return useMedia(TABLET) || menuFolded;
}

/** Stands below the top bar, so the logo stays where it is when the menu folds. */
export function Sidebar() {
  const folded = useMenuFolded();
  return (
    <aside
      className="flex shrink-0 flex-col overflow-hidden border-r border-line bg-surface pt-3 transition-[width] duration-200"
      style={{ width: folded ? 'var(--menu-w-folded)' : 'var(--menu-w)' }}
    >
      <NavList folded={folded} />
    </aside>
  );
}

interface NavListProps {
  folded?: boolean;
  /** Called when a page was chosen, and not when only the menu itself changes. */
  onNavigate?: () => void;
}

/** Two menus next to each other, with the settings on the left. Going there slides to the right, and back to the left. */
export function NavList(props: NavListProps) {
  const { pathname } = useLocation();
  const inSettings = isInSettings(pathname);
  const isPhone = useMedia(PHONE);
  const { openGroup } = usePreferences();
  const here = useSettingsNavigation().find(group => group.items.some(item => isWithin(item, pathname)))?.id;
  const [chosen, setChosen] = useState({ on: '', group: '' });
  // Wherever someone lands, the menu shows where that is, until they open another group there.
  const openSettings = chosen.on === pathname ? chosen.group : (here ?? chosen.group);
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <Tooltip.Provider delayDuration={0}>
        <Panel label={t('Settings')} isShown={inSettings} side="left" folded={props.folded} openGroup={openSettings}>
          <SettingsMenu
            {...props}
            folds={isPhone}
            openGroup={openSettings}
            setOpenGroup={group => setChosen({ on: pathname, group })}
          />
        </Panel>
        <Panel label={t('Main')} isShown={!inSettings} side="right" folded={props.folded} openGroup={openGroup}>
          <MainMenu {...props} />
        </Panel>
      </Tooltip.Provider>
    </div>
  );
}

interface PanelProps {
  label: string;
  isShown: boolean;
  /** Where it waits while the other one is shown. */
  side: 'left' | 'right';
  folded?: boolean;
  /** The group that shows its pages, which moves what is below it. */
  openGroup: string;
  children: ReactNode;
}

/** Where the chosen line will stand once the groups above it have opened or closed. */
function placeOfCurrent(list: HTMLElement): number | undefined {
  const current = list.querySelector<HTMLElement>('[data-current]');
  if (!current) return undefined;
  let top = current.offsetTop;
  for (const fold of list.querySelectorAll<HTMLElement>('.fold')) {
    if (!(fold.compareDocumentPosition(current) & Node.DOCUMENT_POSITION_FOLLOWING) || fold.contains(current)) continue;
    const full = fold.dataset.open === undefined ? 0 : fold.querySelector('ul')!.offsetHeight;
    top += full - fold.offsetHeight;
  }
  return top;
}

function Panel({ label, isShown, side, folded, openGroup, children }: PanelProps) {
  const { pathname } = useLocation();
  const list = useRef<HTMLElement>(null);
  const [top, setTop] = useState<number>();

  useLayoutEffect(() => {
    setTop(list.current ? placeOfCurrent(list.current) : undefined);
  }, [pathname, folded, openGroup]);

  const place = isShown
    ? 'relative min-h-0 flex-1 overflow-y-auto'
    : `invisible absolute inset-0 overflow-hidden ${side === 'left' ? '-translate-x-full' : 'translate-x-full'}`;
  return (
    <nav
      ref={list}
      aria-label={label}
      inert={!isShown}
      className={`menu-slide flex flex-col overflow-x-hidden px-3 pb-3 ${place}`}
    >
      {top !== undefined && (
        <span
          aria-hidden="true"
          className="glide absolute inset-x-3 top-0 h-(--control-h) rounded-control bg-accent-soft"
          style={{ transform: `translateY(${top}px)` }}
        />
      )}
      {children}
    </nav>
  );
}

function MainMenu({ folded = false, onNavigate }: NavListProps) {
  const { pathname } = useLocation();
  const { home, groups, settings } = useNavigation();
  const { openGroup, setOpenGroup } = usePreferences();
  const badges: Record<string, number> = {
    '/people': useInvitations().data?.length ?? 0,
    '/transactions': useReviewCount(),
    '/settings': useWaitingCount(),
  };
  const current = groups.find(group => group.pages.some(page => isWithin(page, pathname)))?.id;
  // Wherever someone lands, the menu shows where that is.
  useEffect(() => {
    if (current) setOpenGroup(current);
  }, [current, pathname, setOpenGroup]);

  return (
    <>
      <NavRow item={home} isCurrent={isWithin(home, pathname)} folded={folded} onNavigate={onNavigate} />
      {groups.map(group => {
        const badge = group.pages.reduce((sum, page) => sum + (badges[page.to] ?? 0), 0);
        const props = { group, pathname, badges, badge, onNavigate };
        return folded ? (
          <FlyoutGroup key={group.id} {...props} isCurrent={group.id === current} />
        ) : (
          <OpenGroup
            key={group.id}
            {...props}
            isCurrent={group.id === current}
            isOpen={openGroup === group.id}
            onToggle={() => setOpenGroup(openGroup === group.id ? '' : group.id)}
          />
        );
      })}
      <div className="mt-auto pt-3">
        <div className="mx-2 mb-2 h-px bg-line" />
        <UpdateNotice folded={folded} />
        {/* Without onNavigate: on phones the menu stays open, and slides to the settings. */}
        <NavRow item={settings} isCurrent={false} folded={folded} badge={badges[settings.to]} />
      </div>
    </>
  );
}

interface SettingsMenuProps extends NavListProps {
  /** Phones have no room for all settings at once, so one group is open at a time. */
  folds: boolean;
  openGroup: string;
  setOpenGroup: (group: string) => void;
}

function SettingsMenu({ folded = false, folds, openGroup, setOpenGroup, onNavigate }: SettingsMenuProps) {
  const { pathname } = useLocation();
  const groups = useSettingsNavigation();
  const badges: Record<string, number> = { '/assistants': useWaitingCount() };
  return (
    <>
      <WithTooltip label={t('Back to the app')} folded={folded}>
        <Link to={lastPage()} className={`${ROW} mb-1 font-semibold text-ink`}>
          <ArrowLeft size={20} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
          <span className={folded ? 'sr-only' : ''}>{t('Back to the app')}</span>
        </Link>
      </WithTooltip>
      {groups.map(group =>
        folds ? (
          <OpenGroup
            key={group.id}
            group={{ ...group, pages: group.items }}
            pathname={pathname}
            badges={badges}
            badge={group.items.reduce((sum, item) => sum + (badges[item.to] ?? 0), 0)}
            isCurrent={group.items.some(item => isWithin(item, pathname))}
            isOpen={openGroup === group.id}
            onToggle={() => setOpenGroup(openGroup === group.id ? '' : group.id)}
            onNavigate={onNavigate}
          />
        ) : (
          <div key={group.id} role="group" aria-label={group.label}>
            <div aria-hidden="true" className="flex h-9 items-end px-2 pb-1 text-small font-semibold text-muted">
              {folded ? <span className="mb-2 h-px w-full bg-line" /> : group.label}
            </div>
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
        )
      )}
    </>
  );
}

function Badge({ count, isDot = false }: { count: number; isDot?: boolean }) {
  if (count === 0) return null;
  return (
    <span
      className={
        isDot
          ? 'absolute top-1 right-1 size-2 rounded-full bg-accent'
          : 'ml-auto rounded-full bg-accent px-1.5 text-small font-semibold text-on-accent'
      }
    >
      <span aria-hidden="true">{!isDot && (count > 99 ? '99+' : count)}</span>
      <span className="sr-only">{rich('{badge} new', { badge: count })}</span>
    </span>
  );
}

function RowIcon({ icon: Icon, move }: { icon: LucideIcon; move: string }) {
  return <Icon size={20} strokeWidth={1.75} data-move={move} className="shrink-0" aria-hidden="true" />;
}

interface GroupProps {
  group: NavGroup;
  pathname: string;
  badges: Record<string, number>;
  badge: number;
  isCurrent: boolean;
  onNavigate?: () => void;
}

/** One group is open at a time, so the whole menu fits on a small laptop. */
function OpenGroup({
  group,
  pathname,
  badges,
  badge,
  isCurrent,
  isOpen,
  onToggle,
  onNavigate,
}: GroupProps & { isOpen: boolean; onToggle: () => void }) {
  return (
    <div>
      <button
        aria-expanded={isOpen}
        aria-controls={`menu-${group.id}`}
        data-current={isCurrent && !isOpen ? '' : undefined}
        onClick={onToggle}
        className={`${ROW} ${isCurrent ? 'font-semibold text-ink' : ''}`}
      >
        <RowIcon {...group} />
        <span className="truncate">{group.label}</span>
        {!isOpen && <Badge count={badge} />}
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`shrink-0 transition-transform duration-200 ${!isOpen && badge > 0 ? '' : 'ml-auto'} ${isOpen ? '' : '-rotate-90'}`}
        />
      </button>
      <div id={`menu-${group.id}`} className="fold" data-open={isOpen ? '' : undefined} inert={!isOpen}>
        <div>
          <ul className="pb-1">
            {group.pages.map((page, index) => {
              const isHere = isWithin(page, pathname);
              return (
                <li key={page.to}>
                  <Link
                    to={page.to}
                    aria-current={isHere ? 'page' : undefined}
                    data-current={isHere ? '' : undefined}
                    onClick={onNavigate}
                    className={`${ROW} pl-10`}
                    style={{ '--place': index } as CSSProperties}
                  >
                    <span aria-hidden="true" className="absolute top-0 bottom-0 left-[17px] w-px bg-line" />
                    <span className="truncate">{page.label}</span>
                    <Badge count={badges[page.to] ?? 0} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}

/** With the menu folded there is only room for the picture, so the pages open next to it. */
function FlyoutGroup({ group, pathname, badges, badge, isCurrent, onNavigate }: GroupProps) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger aria-label={group.label} data-current={isCurrent ? '' : undefined} className={ROW}>
        <RowIcon {...group} />
        <Badge count={badge} isDot />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          side="right"
          align="start"
          sideOffset={12}
          className="float-enter z-50 min-w-48 rounded-card border border-line bg-surface p-1.5 shadow-float"
        >
          <DropdownMenu.Label className="px-2.5 pt-1.5 pb-1 text-small font-semibold text-muted">
            {group.label}
          </DropdownMenu.Label>
          {group.pages.map(page => (
            <DropdownMenu.Item key={page.to} asChild>
              <Link
                to={page.to}
                aria-current={isWithin(page, pathname) ? 'page' : undefined}
                onClick={onNavigate}
                className="flex min-h-(--control-h) items-center gap-3 rounded-control px-2.5 outline-none data-highlighted:bg-hover aria-[current=page]:font-semibold aria-[current=page]:text-accent"
              >
                {page.label}
                <Badge count={badges[page.to] ?? 0} />
              </Link>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

interface NavRowProps {
  item: NavItem;
  isCurrent: boolean;
  folded: boolean;
  /** Things waiting there. Hidden when zero. */
  badge?: number;
  onNavigate?: () => void;
}

function NavRow({ item, isCurrent, folded, badge = 0, onNavigate }: NavRowProps) {
  return (
    <WithTooltip label={item.label} folded={folded}>
      <Link
        to={item.to}
        aria-current={isCurrent ? 'page' : undefined}
        data-current={isCurrent ? '' : undefined}
        onClick={onNavigate}
        className={ROW}
      >
        <RowIcon {...item} />
        <span className={folded ? 'sr-only' : 'truncate'}>{item.label}</span>
        <Badge count={badge} isDot={folded} />
      </Link>
    </WithTooltip>
  );
}

function WithTooltip({ label, folded, children }: { label: string; folded: boolean; children: ReactNode }) {
  if (!folded) return children;
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="right"
          sideOffset={10}
          className="float-enter z-50 rounded-control bg-ink px-2.5 py-1.5 font-medium text-page"
        >
          {label}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
