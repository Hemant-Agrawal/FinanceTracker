import { X } from 'lucide-react';
import { Dialog as Radix } from 'radix-ui';
import type { ReactNode } from 'react';
import { Button } from '@/ui/button';
import { t } from '@/lib/i18n';

interface DialogProps {
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
  /** Along the right edge on larger screens, so the page behind stays in view. */
  side?: boolean;
}

const MIDDLE =
  'md:inset-x-auto md:top-1/2 md:bottom-auto md:left-1/2 md:w-[440px] md:-translate-1/2 md:rounded-card md:has-[[data-wide]]:w-[640px]';
const SIDE = 'drawer-enter md:top-0 md:left-auto md:max-h-none md:w-[440px] md:rounded-none md:border-l md:border-line';

export function Dialog({ title, open, onOpenChange, children, side = false }: DialogProps) {
  return (
    <Radix.Root open={open} onOpenChange={onOpenChange}>
      <Radix.Portal>
        <Radix.Overlay className="float-enter fixed inset-0 z-40 bg-black/40" />
        <Radix.Content
          aria-describedby={undefined}
          onEscapeKeyDown={event => {
            // Only closes the list of suggestions, not the form around it.
            if ((event.target as Element).matches('[role=combobox][aria-expanded=true]')) event.preventDefault();
          }}
          className={`float-enter fixed inset-x-0 bottom-0 z-50 max-h-[92dvh] overflow-y-auto rounded-t-card bg-surface p-5 pb-[max(20px,env(safe-area-inset-bottom))] shadow-float ${side ? SIDE : MIDDLE}`}
        >
          <div className="-mt-1.5 -mr-2 mb-3 flex items-center justify-between">
            <Radix.Title className="text-section font-bold">{title}</Radix.Title>
            <Radix.Close asChild>
              <Button look="quiet" icon aria-label={t('Close')}>
                <X size={18} />
              </Button>
            </Radix.Close>
          </div>
          {children}
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}
