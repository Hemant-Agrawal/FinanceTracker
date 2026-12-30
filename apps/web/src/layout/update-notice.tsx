import { Sparkles } from 'lucide-react';
import { useState } from 'react';
import { GUIDE } from '@/config';
import { useUpdates } from '@/data/api';
import { formatFullDay } from '@/lib/date';
import { t } from '@/lib/i18n';
import { LINK_BUTTON } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Hint } from '@/ui/hint';
import { Notes } from '@/ui/notes';

interface UpdateNoticeProps {
  folded?: boolean;
  /** Shows the changes at once, for someone who comes from a notification. */
  startsOpen?: boolean;
}

/** Stands in the menu while a newer version is out. It opens what changed since the one that runs. */
export function UpdateNotice({ folded = false, startsOpen = false }: UpdateNoticeProps) {
  const { data } = useUpdates();
  const [open, setOpen] = useState(startsOpen);
  const newest = data?.newer[0];
  if (!newest) return null;
  const label = t('Update available');
  const button = (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className={`mb-1 flex w-full items-center gap-3 rounded-control border border-accent bg-accent-soft px-2 text-left text-accent transition-opacity hover:opacity-85 ${folded ? 'h-(--control-h) justify-center' : 'min-h-11 py-1.5'}`}
    >
      <Sparkles size={folded ? 18 : 20} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
      <span className={folded ? 'sr-only' : 'min-w-0'}>
        <span className="block truncate font-semibold">{label}</span>
        <span className="block text-small">{t('Version {version}', { version: newest.version })}</span>
      </span>
    </button>
  );
  return (
    <>
      {folded ? <Hint text={`${label}: ${newest.version}`}>{button}</Hint> : button}
      <Dialog title={t('What is new')} open={open} onOpenChange={setOpen}>
        <p className="text-muted">
          {t('This server runs version {current}. The newest one is {version}.', {
            current: data.current,
            version: newest.version,
          })}
        </p>
        <a href={`${GUIDE}/server/update/`} target="_blank" rel="noreferrer" className={`${LINK_BUTTON} mt-3`}>
          {t('How to update')}
        </a>
        <div className="mt-4 flex flex-col divide-y divide-line border-t border-line">
          {data.newer.map(({ version, date, notes }) => (
            <section key={version} aria-label={t('Version {version}', { version })} className="py-4">
              <h3 className="mb-2 flex items-baseline justify-between gap-3">
                <span className="text-section font-bold">{version}</span>
                <span className="text-small text-muted">{formatFullDay(date)}</span>
              </h3>
              <Notes text={notes || t('No notes were written for this version.')} />
            </section>
          ))}
        </div>
      </Dialog>
    </>
  );
}
