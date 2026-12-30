import type { Account, Bill } from '@richebutler/contract';
import { CalendarClock } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useBills, useCurrentUser } from '@/data/api';
import { daysBetween, describeDue, formatFullDay, today } from '@/lib/date';
import { rich, t } from '@/lib/i18n';
import { BillForm } from '@/pages/bills';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';

/** From here on it is in the colour for what is due. */
const SOON = 7;

/** The next payment of each credit card, from the bills that pay them off. */
export function useCardDues(): Map<string, Bill & { nextDue: string }> {
  const { features } = useCurrentUser();
  const { data } = useBills('all');
  const dues = new Map<string, Bill & { nextDue: string }>();
  for (const bill of data ?? []) {
    const { nextDue } = bill;
    if (!features.bills || bill.kind !== 'card' || !nextDue) continue;
    const known = dues.get(bill.targetId);
    if (!known || nextDue < known.nextDue) dues.set(bill.targetId, { ...bill, nextDue });
  }
  return dues;
}

export function DueText({ due }: { due: string }) {
  const isSoon = daysBetween(today(), due) <= SOON;
  return (
    <span title={formatFullDay(due)} className={isSoon ? 'font-medium text-due' : ''}>
      {describeDue(due)}
    </span>
  );
}

/** When the bill of a card is due, or the way to say so. */
export function CardDue({ card, bill }: { card: Account; bill: (Bill & { nextDue: string }) | undefined }) {
  const { features } = useCurrentUser();
  const [adding, setAdding] = useState(false);
  if (!features.bills) return null;
  return (
    <div className="flex min-h-(--control-h-small) items-center gap-2">
      <CalendarClock size={16} aria-hidden="true" className="shrink-0 text-muted" />
      {bill ? (
        <p>
          {rich('Bill: {due}', { due: <DueText due={bill.nextDue} /> })}{' '}
          <Link to="/bills" className="font-semibold text-accent underline-offset-4 hover:underline">
            {t('Pay or change')}
          </Link>
        </p>
      ) : (
        <>
          <p className="text-muted">{t('No due date yet')}</p>
          {card.canEdit && !card.foreign && (
            <Button
              small
              aria-label={t('Set the due date of {name}', { name: card.name })}
              onClick={() => setAdding(true)}
            >
              {t('Set due date')}
            </Button>
          )}
        </>
      )}
      <Dialog title={t('Bill of {name}', { name: card.name })} open={adding} onOpenChange={setAdding}>
        <BillForm card={card} onDone={() => setAdding(false)} />
      </Dialog>
    </div>
  );
}
