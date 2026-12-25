import type { Bill, Day, Paise } from '@financetracker/contract';
import { TriangleAlert } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAccounts, useBillMatches, useBills, usePayBill, type Payment } from '@/data/api';
import { daysBetween, describeDue, formatFullDay, today } from '@/lib/date';
import { formatMoney, parseMoney } from '@/lib/money';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Field, Problem, SelectField } from '@/ui/field';

export function DueText({ dueDate }: { dueDate: Day }) {
  const late = daysBetween(today(), dueDate) < 0;
  return <span className={late ? 'font-medium text-loss' : ''}>{describeDue(dueDate)}</span>;
}

export function ShortWarning({ shortBy }: { shortBy: Paise }) {
  if (shortBy === 0) return null;
  return (
    <span className="flex items-center gap-1 font-medium text-due">
      <TriangleAlert size={14} aria-hidden="true" className="shrink-0" />
      <span>
        Account will be short by <Amount value={shortBy} />
      </span>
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
  const bill = data?.find(item => item.id === billId);
  if (!bill?.nextDue) return null;
  return (
    <Dialog title={`Pay ${bill.name}`} open onOpenChange={onClose}>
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
  const accounts = useAccounts('all');
  const matches = useBillMatches(bill.id);
  const pay = usePayBill(bill.id);
  const [problem, setProblem] = useState<string>();
  const choices = accounts.data?.filter(item => item.spaceId === bill.spaceId && item.id !== bill.targetId) ?? [];

  const send = (payment: Payment) => pay.mutate(payment, { onSuccess: () => onDone(dueDate) });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const amount = parseMoney(String(data.get('amount')));
    if (!amount || amount < 0) return setProblem('Enter an amount above zero, such as 450 or 1,250.50.');
    setProblem(undefined);
    send({ dueDate, amount, date: String(data.get('date')), accountId: String(data.get('account')) });
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted">For {formatFullDay(dueDate)}. This only records the payment. No money is moved.</p>
      {matches.data && matches.data.length > 0 && (
        <section aria-label="Already recorded" className="rounded-control border border-line">
          <h3 className="px-3 pt-2 font-semibold">Is it one of these?</h3>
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
                  aria-label={`Use ${match.description} from ${formatFullDay(match.date)}`}
                  onClick={() => send({ dueDate, transactionId: match.id })}
                >
                  Use this
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}
      {accounts.data && (
        <form onSubmit={submit} className="flex flex-col gap-4">
          <Field
            label="Amount in rupees"
            name="amount"
            inputMode="decimal"
            required
            autoComplete="off"
            defaultValue={formatMoney(bill.amount).slice(1)}
          />
          <SelectField label="Paid from" name="account" defaultValue={bill.accountId}>
            {choices.map(item => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </SelectField>
          <Field label="Paid on" name="date" type="date" required defaultValue={today()} />
          <Problem error={problem ?? pay.error} />
          <Button type="submit" look="main" disabled={pay.isPending}>
            Mark as paid
          </Button>
        </form>
      )}
    </div>
  );
}
