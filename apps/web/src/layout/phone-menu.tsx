import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { t } from '@/lib/i18n';
import { Logo } from '@/layout/logo';
import { NavList } from '@/layout/sidebar';
import { Button } from '@/ui/button';

interface PhoneMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** The sidebar of a phone. The icon at the top opens it, and so does Menu at the bottom. */
export function PhoneMenu({ open, onOpenChange }: PhoneMenuProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="float-enter fixed inset-0 z-40 bg-black/40" />
        <Dialog.Content
          aria-describedby={undefined}
          className="frame side-enter fixed inset-y-0 left-0 z-50 flex w-[300px] max-w-[85vw] flex-col border-r border-line bg-surface pb-[env(safe-area-inset-bottom)] shadow-float"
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
          <NavList onNavigate={() => onOpenChange(false)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
