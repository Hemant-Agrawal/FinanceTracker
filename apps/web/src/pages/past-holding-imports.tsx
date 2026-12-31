import type { PastHoldingImport } from '@richebutler/contract';
import { useUndoHoldings } from '@/data/api';
import { formatFullDay, formatTime } from '@/lib/date';
import { OriginalButton } from '@/pages/kept-files';
import { Button } from '@/ui/button';
import { Problem } from '@/ui/field';
import { Section } from '@/ui/section';
import { rich, t } from '@/lib/i18n';

/** Earlier imports of funds or stocks. Only the newest of each account can be taken back. */
export function PastHoldingImports({ title, items }: { title: string; items: PastHoldingImport[] | undefined }) {
  const undo = useUndoHoldings();
  if (!items?.length) return null;
  return (
    <Section title={title}>
      {undo.error && (
        <div className="px-4 py-3">
          <Problem error={undo.error} />
        </div>
      )}
      {items.map(item => (
        <div key={item.id} className="flex items-center gap-3 px-4 py-2">
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{rich('Until {to}', { to: formatFullDay(item.to) })}</p>
            <p className="text-small text-muted">
              {rich('Into {account}, {createdAt}', { account: item.account, createdAt: formatTime(item.createdAt) })}
            </p>
          </div>
          <OriginalButton id={item.fileId} name={formatFullDay(item.to)} />
          {item.canUndo && (
            <Button
              small
              disabled={undo.isPending}
              aria-label={t('Undo import until {to}', { to: formatFullDay(item.to) })}
              onClick={() => {
                if (window.confirm(t('Take back everything this import added?'))) undo.mutate(item.id);
              }}
            >
              {t('Undo')}
            </Button>
          )}
        </div>
      ))}
    </Section>
  );
}
