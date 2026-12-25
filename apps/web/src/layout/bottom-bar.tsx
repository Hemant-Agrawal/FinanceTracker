import { Menu, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useState } from 'react';
import { NavLink } from 'react-router';
import { useUnreadCount } from '@/data/api';
import { usePhoneItems } from '@/layout/navigation';
import { NavList } from '@/layout/sidebar';
import { Button } from '@/ui/button';

const TAB =
  'flex flex-1 flex-col items-center justify-center gap-0.5 text-small font-medium text-muted focus-visible:-outline-offset-2';

export function BottomBar() {
  const [open, setOpen] = useState(false);
  const items = usePhoneItems();
  const unread = useUnreadCount();
  return (
    <nav aria-label="Main" className="shrink-0 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
      <div className="flex h-(--bottombar-h)">
        {items.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={`${TAB} aria-[current=page]:text-accent`}
          >
            <item.icon size={20} strokeWidth={1.75} aria-hidden="true" />
            {item.label}
          </NavLink>
        ))}
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Trigger className={TAB}>
            <span className="relative">
              <Menu size={20} strokeWidth={1.75} aria-hidden="true" />
              {unread > 0 && (
                <span aria-hidden="true" className="absolute -top-0.5 -right-1 size-2 rounded-full bg-accent" />
              )}
            </span>
            Menu
            {unread > 0 && <span className="sr-only">, {unread} unread notifications</span>}
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="float-enter fixed inset-0 z-40 bg-black/40" />
            <Dialog.Content
              aria-describedby={undefined}
              className="float-enter fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col rounded-t-card bg-surface pb-[env(safe-area-inset-bottom)] shadow-float"
            >
              <div className="flex h-(--topbar-h) shrink-0 items-center justify-between pr-2 pl-5">
                <Dialog.Title className="text-section font-bold">Menu</Dialog.Title>
                <Dialog.Close asChild>
                  <Button look="quiet" icon aria-label="Close menu">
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
