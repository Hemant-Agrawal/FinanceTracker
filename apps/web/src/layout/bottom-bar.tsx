import { Plus } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { useCurrentUser, useInvitations } from '@/data/api';
import { useAdd } from '@/layout/add';
import { isWithin, PHONE_ITEMS } from '@/layout/navigation';
import { rich, t } from '@/lib/i18n';
import { Avatar } from '@/ui/avatar';

const TAB =
  'flex flex-1 flex-col items-center justify-center gap-0.5 text-small font-medium text-muted press focus-visible:-outline-offset-2';

export function BottomBar({ onMenu }: { onMenu: () => void }) {
  const { pathname } = useLocation();
  const waiting = useInvitations().data?.length ?? 0;
  const add = useAdd();
  const { name, spaces } = useCurrentUser();
  const canAdd = spaces.some(item => item.role !== 'viewer');
  const tab = (item: (typeof PHONE_ITEMS)[number]) => (
    <Link
      key={item.to}
      to={item.to}
      aria-current={isWithin(item, pathname) ? 'page' : undefined}
      className={`${TAB} aria-[current=page]:text-accent`}
    >
      <item.icon size={20} strokeWidth={1.75} aria-hidden="true" />
      {item.label}
    </Link>
  );
  return (
    <nav aria-label={t('Main')} className="shrink-0 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
      <div className="flex h-(--bottombar-h)">
        {PHONE_ITEMS.slice(0, 2).map(tab)}
        {canAdd && (
          <div className="flex w-16 items-center justify-center">
            <button
              aria-label={t('Add')}
              onClick={() => add()}
              className="press flex size-12 -translate-y-2 items-center justify-center rounded-full bg-accent text-on-accent shadow-float"
            >
              <Plus size={24} aria-hidden="true" />
            </button>
          </div>
        )}
        {PHONE_ITEMS.slice(2).map(tab)}
        <button type="button" aria-haspopup="dialog" className={TAB} onClick={onMenu}>
          <span className="relative">
            <Avatar name={name} />
            {waiting > 0 && (
              <span
                aria-hidden="true"
                className="absolute top-0 right-0 size-2.5 rounded-full bg-accent ring-2 ring-surface"
              />
            )}
          </span>
          <span className="sr-only">
            {t('Menu')}, {name}
          </span>
          {waiting > 0 && <span className="sr-only">{rich(', {waiting} invitations', { waiting })}</span>}
        </button>
      </div>
    </nav>
  );
}
