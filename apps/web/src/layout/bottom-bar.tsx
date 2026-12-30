import { Menu, Plus } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { useCurrentUser, useInvitations } from '@/data/api';
import { useAdd } from '@/layout/add';
import { isWithin, PHONE_ITEMS } from '@/layout/navigation';
import { rich, t } from '@/lib/i18n';

const TAB =
  'flex flex-1 flex-col items-center justify-center gap-0.5 text-small font-medium text-muted focus-visible:-outline-offset-2';

export function BottomBar({ onMenu }: { onMenu: () => void }) {
  const { pathname } = useLocation();
  const waiting = useInvitations().data?.length ?? 0;
  const add = useAdd();
  const canAdd = useCurrentUser().spaces.some(item => item.role !== 'viewer');
  const tab = (item: (typeof PHONE_ITEMS)[number]) => (
    <Link
      key={item.to}
      to={item.to}
      aria-current={isWithin(item, pathname) ? 'page' : undefined}
      className={`${TAB} group aria-[current=page]:font-semibold aria-[current=page]:text-accent`}
    >
      <span className="rounded-full px-4 py-0.5 group-aria-[current=page]:bg-accent-soft">
        <item.icon size={20} strokeWidth={1.75} aria-hidden="true" />
      </span>
      {item.label}
    </Link>
  );
  return (
    <nav
      aria-label={t('Main')}
      className="frame shrink-0 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"
    >
      <div className="flex h-(--bottombar-h)">
        {PHONE_ITEMS.slice(0, 2).map(tab)}
        {canAdd && (
          <div className="flex w-16 items-center justify-center">
            <button
              aria-label={t('Add')}
              onClick={() => add()}
              className="flex size-12 -translate-y-2 items-center justify-center rounded-full bg-accent text-on-accent shadow-float"
            >
              <Plus size={24} aria-hidden="true" />
            </button>
          </div>
        )}
        {PHONE_ITEMS.slice(2).map(tab)}
        <button type="button" aria-haspopup="dialog" className={TAB} onClick={onMenu}>
          <span className="relative my-0.5">
            <Menu size={20} strokeWidth={1.75} aria-hidden="true" />
            {waiting > 0 && (
              <span aria-hidden="true" className="absolute -top-0.5 -right-1 size-2 rounded-full bg-accent" />
            )}
          </span>
          {t('Menu')}
          {waiting > 0 && <span className="sr-only">{rich(', {waiting} invitations', { waiting })}</span>}
        </button>
      </div>
    </nav>
  );
}
