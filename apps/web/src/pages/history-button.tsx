import { History } from 'lucide-react';
import { useState } from 'react';
import { t } from '@/lib/i18n';
import { HistoryScroll } from '@/pages/history-list';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';

/** Who made and changed an account or a fund, together with what happened to its transactions. */
export function HistoryButton({ id, name }: { id: string; name: string }) {
  const [isOpen, setOpen] = useState(false);
  const title = t('History of {name}', { name });
  return (
    <>
      <Button look="quiet" icon aria-label={title} title={t('History')} onClick={() => setOpen(true)}>
        <History size={18} />
      </Button>
      <Dialog title={title} open={isOpen} onOpenChange={setOpen} side>
        <HistoryScroll
          plain
          filter={{ subject: id, entries: true }}
          className="-mx-5 -mb-5 h-[72dvh] md:h-[calc(100dvh-4.5rem)]"
        />
      </Dialog>
    </>
  );
}
