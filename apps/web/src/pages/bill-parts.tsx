import type { Bill, Day, Paise } from '@richebutler/contract';
import { TriangleAlert } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAccounts, useBillMatches, useBills, usePayBill, type Payment } from '@/data/api';
import { daysBetween, describeDue, formatFullDay, today } from '@/lib/date';
import { parseMoney } from '@/lib/money';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Dialog, useLastOpened } from '@/ui/dialog';
import { AccountSelect } from '@/ui/account-select';
import { BigAmount, FormButtons, typed } from '@/ui/entry-parts';
import { DayField } from '@/ui/day-field';
import { Problem } from '@/ui/field';
import { rich, t } from '@/lib/i18n';

export function DueText({ dueDate }: { dueDate: Day }) {
  const late = daysBetween(today(), dueDate) < 0;
  return <span className={late ? 'font-medium text-loss' : ''}>{describeDue(dueDate)}</span>;
}

export function ShortWarning({ shortBy }: { shortBy: Paise }) {
  if (shortBy === 0) return null;
  return (
    <span className="flex items-center gap-1 font-medium text-due">
      <TriangleAlert size={14} aria-hidden="true" className="shrink-0" />
      <span>{rich('Account will be short by {amount}', { amount: <Amount value={shortBy} /> })}</span>
    </span>
  );
}

interface PayDialogProps {
  /** Closed when empty. */
  billId: string | undefined;
  onClose: () => void;
  onPaid?: (bill: Bill, dueDate: Day) => void;
}

export function PayDialog({ billId, onClose, onPaid }: PayDialogProps) {
  const { data } = useBills('all');
  const opened = data?.find(item => item.id === billId && item.nextDue);
  const bill = useLastOpened(opened);
  if (!bill?.nextDue) return null;
  return (
    <Dialog title={t('Pay {name}', { name: bill.name })} open={opened !== undefined} onOpenChange={onClose}>
      <PayForm
        // The date it was opened for. A refresh behind the dialog must not switch it to the next month.
        key={bill.id}
        bill={bill}
        dueDate={bill.nextDue}
        onDone={dueDate => {
          onClose();
          onPaid?.(bill, dueDate);
        }}
      />
    </Dialog>
  );
}

function PayForm({ bill, dueDate: opened, onDone }: { bill: Bill; dueDate: Day; onDone: (dueDate: Day) => void }) {
  const [dueDate] = useState(opened);
  const isIncome = bill.kind === 'income';
  const accounts = useAccounts('all');
  const matches = useBillMatches(bill.id);
  const pay = usePayBill(bill.id);
  const [amountText, setAmountText] = useState(typed(bill.amount));
  const [day, setDay] = useState(today());
  const [accountId, setAccountId] = useState(bill.accountId);
  const [problem, setProblem] = useState<string>();
  const choices =
    accounts.data?.filter(item => item.spaceId === bill.spaceId && item.id !== bill.targetId && !item.foreign) ?? [];

  const send = (payment: Payment) => pay.mutate(payment, { onSuccess: () => onDone(dueDate) });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const amount = parseMoney(amountText);
    if (!amount || amount < 0) return setProblem(t('Enter an amount above zero, such as 450 or 1,250.50.'));
    setProblem(undefined);
    send({ dueDate, amount, date: day, accountId });
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted">
        {rich('For {dueDate}. This only records the payment. No money is moved.', { dueDate: formatFullDay(dueDate) })}
      </p>
      {matches.data && matches.data.length > 0 && (
        <section aria-label={t('Already recorded')} className="rounded-control border border-line">
          <h3 className="px-3 pt-2 font-semibold">{t('Is it one of these?')}</h3>
          <div className="divide-y divide-line">
            {matches.data.map(match => (
              <div key={match.id} className="flex items-center gap-3 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate">{match.description}</p>
                  <p className="text-small text-muted">
                    {formatFullDay(match.date)}, <Amount value={match.amount} />
                  </p>
                </div>
                <Button
                  small
                  disabled={pay.isPending}
                  aria-label={t('Use {description} from {date}', {
                    description: match.description,
                    date: formatFullDay(match.date),
                  })}
                  onClick={() => send({ dueDate, transactionId: match.id })}
                >
                  {t('Use this')}
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}
      {accounts.data && (
        <form onSubmit={submit} className="flex flex-col gap-5">
          <BigAmount value={amountText} onChange={setAmountText} />
          <DayField label={isIncome ? t('Received on') : t('Paid on')} value={day} onChange={setDay} />
          <AccountSelect
            label={isIncome ? t('Into') : t('Paid from')}
            accounts={choices}
            value={accountId}
            onChange={setAccountId}
          />
          <Problem error={problem ?? pay.error} />
          <FormButtons label={isIncome ? t('Mark as received') : t('Mark as paid')} busy={pay.isPending} />
        </form>
      )}
    </div>
  );
}
