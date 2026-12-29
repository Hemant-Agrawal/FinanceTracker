import { Menu, Plus, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useCurrentUser, useInvitations } from '@/data/api';
import { useAdd } from '@/layout/add';
import { isWithin, usePhoneItems } from '@/layout/navigation';
import { NavList } from '@/layout/sidebar';
import { Button } from '@/ui/button';
import { rich, t } from '@/lib/i18n';

const TAB =
  'flex flex-1 flex-col items-center justify-center gap-0.5 text-small font-medium text-muted focus-visible:-outline-offset-2';

export function BottomBar() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const items = usePhoneItems();
  const waiting = useInvitations().data?.length ?? 0;
  const add = useAdd();
  const canAdd = useCurrentUser().spaces.some(item => item.role !== 'viewer');
  const tab = (item: (typeof items)[number]) => (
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
        {items.slice(0, 2).map(tab)}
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
        {items.slice(2).map(tab)}
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Trigger className={TAB}>
            <span className="relative">
              <Menu size={20} strokeWidth={1.75} aria-hidden="true" />
              {waiting > 0 && (
                <span aria-hidden="true" className="absolute -top-0.5 -right-1 size-2 rounded-full bg-accent" />
              )}
            </span>
            {t('Menu')}
            {waiting > 0 && <span className="sr-only">{rich(', {waiting} invitations', { waiting })}</span>}
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="float-enter fixed inset-0 z-40 bg-black/40" />
            <Dialog.Content
              aria-describedby={undefined}
              className="float-enter fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col rounded-t-card bg-surface pb-[env(safe-area-inset-bottom)] shadow-float"
            >
              <div className="flex h-(--topbar-h) shrink-0 items-center justify-between pr-2 pl-5">
                <Dialog.Title className="text-section font-bold">{t('Menu')}</Dialog.Title>
                <Dialog.Close asChild>
                  <Button look="quiet" icon aria-label={t('Close menu')}>
                    <X size={18} />
                  </Button>
                </Dialog.Close>
              </div>
              <NavList onNavigate={() => setOpen(false)} />
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    </nav>
  );
}
