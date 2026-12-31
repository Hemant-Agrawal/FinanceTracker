import { LogOut, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { Link } from 'react-router';
import { logOut, useCurrentUser } from '@/data/api';
import { t } from '@/lib/i18n';
import { Logo } from '@/layout/logo';
import { NavList } from '@/layout/sidebar';
import { Avatar } from '@/ui/avatar';
import { Button } from '@/ui/button';

interface PhoneMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** The sidebar of a phone. The icon at the top opens it, and so does the picture of the person at the bottom. */
export function PhoneMenu({ open, onOpenChange }: PhoneMenuProps) {
  const me = useCurrentUser();
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="float-enter fixed inset-0 z-40 bg-black/40" />
        <Dialog.Content
          aria-describedby={undefined}
          className="side-enter fixed inset-y-0 left-0 z-50 flex w-[300px] max-w-[85vw] flex-col border-r border-line bg-surface pb-[env(safe-area-inset-bottom)] shadow-float"
        >
          <div className="flex h-(--topbar-h) shrink-0 items-center justify-between gap-2 pr-2 pl-4">
            <Logo />
            <Dialog.Title className="sr-only">{t('Menu')}</Dialog.Title>
            <Dialog.Close asChild>
              <Button look="quiet" icon aria-label={t('Close menu')}>
                <X size={18} />
              </Button>
            </Dialog.Close>
          </div>
          <Link
            to="/settings/profile"
            onClick={() => onOpenChange(false)}
            className="mx-3 mb-2 flex shrink-0 items-center gap-3 rounded-control p-2 hover:bg-hover"
          >
            <Avatar name={me.name} />
            <span className="min-w-0">
              <span className="block truncate font-semibold">{me.name}</span>
              <span className="block truncate text-small text-muted">{me.email}</span>
            </span>
          </Link>
          <NavList onNavigate={() => onOpenChange(false)} />
          <div className="shrink-0 border-t border-line px-3 py-2">
            <button
              type="button"
              onClick={() => void logOut()}
              className="flex h-(--control-h) w-full items-center gap-3 rounded-control px-2 text-muted hover:text-ink"
            >
              <LogOut size={20} strokeWidth={1.75} aria-hidden="true" />
              {t('Log out')}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
