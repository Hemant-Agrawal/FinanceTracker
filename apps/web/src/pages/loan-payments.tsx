import type { Account, LoanItem, LoanPaymentKind, Transaction } from '@richebutler/contract';
import { HandCoins } from 'lucide-react';
import { useDeferredValue, useState, type FormEvent } from 'react';
import {
  useAccounts,
  useAddEntry,
  useCurrentUser,
  useLoanPayments,
  usePrepayment,
  useSetLoanPayment,
} from '@/data/api';
import { formatFullDay, today } from '@/lib/date';
import { rich, t } from '@/lib/i18n';
import { parseMoney } from '@/lib/money';
import { describeMonths } from '@/pages/asset-parts';
import { Fact } from '@/pages/wealth-overview';
import { whole } from '@/pages/loan-extra';
import { AccountLink } from '@/ui/account-link';
import { AccountSelect } from '@/ui/account-select';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { DayField } from '@/ui/day-field';
import { Dialog } from '@/ui/dialog';
import { BigAmount, FormButtons, TextChips, Tiles } from '@/ui/entry-parts';
import { Problem, SelectField } from '@/ui/field';

export const PAYMENT_KINDS: { value: LoanPaymentKind; label: string }[] = [
  { value: 'emi', label: t('EMI') },
  { value: 'prepayment', label: t('Prepayment') },
];
export const paymentLabel = (kind: LoanPaymentKind) => PAYMENT_KINDS.find(item => item.value === kind)!.label;

interface PaymentKindProps {
  value: LoanPaymentKind | null | undefined;
  onChange: (kind: LoanPaymentKind) => void;
}

/** What a payment into a loan was. Nothing is chosen until someone says so. */
export function PaymentKind({ value, onChange }: PaymentKindProps) {
  return (
    <TextChips<LoanPaymentKind | ''>
      legend={t('What is this payment?')}
      options={PAYMENT_KINDS}
      value={value ?? ''}
      onChange={kind => kind && onChange(kind)}
    />
  );
}

/** Money paid on top of the EMIs, with what it saves. */
export function RecordPrepayment({ loan }: { loan: LoanItem }) {
  const [isOpen, setOpen] = useState(false);
  return (
    <>
      <Button small onClick={() => setOpen(true)}>
        <HandCoins size={14} aria-hidden="true" />
        {t('Record prepayment')}
      </Button>
      <Dialog title={t('Record prepayment')} open={isOpen} onOpenChange={setOpen}>
        <PrepaymentForm loan={loan} onDone={() => setOpen(false)} />
      </Dialog>
    </>
  );
}

/** What went into the loan so far, for the facts about it. Nothing before the first payment. */
export function PaidFacts({ loan }: { loan: LoanItem }) {
  const { data = [] } = useLoanPayments(loan.accountId);
  const of = (kind: LoanPaymentKind) => data.filter(item => item.kind === kind);
  const total = (kind: LoanPaymentKind) => of(kind).reduce((sum, item) => sum + item.amount, 0);
  return (
    <>
      {of('emi').length > 0 && (
        <Fact label={t('EMIs recorded, {count}', { count: of('emi').length })}>
          <Amount value={total('emi')} />
        </Fact>
      )}
      {of('prepayment').length > 0 && (
        <Fact label={t('Prepaid so far')}>
          <Amount value={total('prepayment')} />
        </Fact>
      )}
    </>
  );
}

function PrepaymentForm({ loan, onDone }: { loan: LoanItem; onDone: () => void }) {
  const accounts = useAccounts('all');
  const add = useAddEntry();
  const [text, setText] = useState('');
  const [fromId, setFromId] = useState('');
  const [day, setDay] = useState(today());
  const [problem, setProblem] = useState<string>();
  const amount = Math.max(0, parseMoney(text) ?? 0);
  const once = useDeferredValue(loan.plan && amount <= loan.owed ? amount : 0);
  const saves = usePrepayment(loan.accountId, { once, afterMonths: 0, monthly: 0, keep: 'emi', feeRate: 0 }).data
    ?.result;
  const rank = (item: Account) => Number(item.spaceId === loan.spaceId) * 2 + Number(item.kind === 'bank');
  const sources = (accounts.data ?? [])
    .filter(item => item.canEdit && ['bank', 'cash', 'card', 'other'].includes(item.kind) && !item.foreign)
    .filter(item => item.holds !== 'split')
    // A bank account of the same space first. Hardly anyone pays a loan by card.
    .sort((a, b) => rank(b) - rank(a));
  const from = sources.find(item => item.id === fromId) ?? sources[0];
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (amount <= 0) return setProblem(t('Enter an amount above zero, such as 450 or 1,250.50.'));
    if (amount > loan.owed) return setProblem(t('That is more than you still owe.'));
    if (!from) return setProblem(t('You need a second account to move money to.'));
    setProblem(undefined);
    add.mutate(
      {
        type: 'transfer',
        accountId: from.id,
        toAccountId: loan.accountId,
        amount,
        date: day,
        description: t('Prepayment of {name}', { name: loan.name }),
        loanPayment: 'prepayment',
      },
      { onSuccess: onDone }
    );
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <BigAmount value={text} onChange={setText} caption={t('How much did you pay extra?')} />
      <Tiles>
        <DayField value={day} onChange={setDay} max={today()} />
        {sources.length > 0 && (
          <AccountSelect label={t('From')} accounts={sources} value={from?.id ?? ''} onChange={setFromId} />
        )}
      </Tiles>
      {once > 0 && saves && saves.saved > 0 && (
        <p aria-live="polite" className="rounded-control bg-hover px-3 py-2">
          {rich('Saves about {amount} of interest, and the loan ends {time} sooner.', {
            amount: <Amount value={whole(saves.saved)} className="font-semibold text-gain" />,
            time: describeMonths(saves.monthsSaved) || t('less than a month'),
          })}
        </p>
      )}
      {day <= loan.valueDate && (
        <p className="text-small text-muted">
          {t(
            'What you owe was entered on {date}, and already counts everything paid until then. So it does not go down again.',
            { date: formatFullDay(loan.valueDate) }
          )}
        </p>
      )}
      <Problem error={problem ?? accounts.error ?? add.error} />
      <FormButtons label={t('Save')} busy={add.isPending || !accounts.data} onCancel={onDone} />
    </form>
  );
}

/** In the details of a transaction: whether it was an EMI or a prepayment, and of which loan. */
export function LoanPaymentActions({ row }: { row: Transaction }) {
  const { features } = useCurrentUser();
  const accounts = useAccounts('all');
  const set = useSetLoanPayment();
  const [isOpen, setOpen] = useState(false);
  const loans = accounts.data?.filter(item => item.kind === 'loan' && item.spaceId === row.spaceId) ?? [];
  const [chosen, setChosen] = useState('');
  const loanId = row.loanPayment?.accountId ?? (chosen || loans[0]?.id);
  const isSpent = row.type === 'expense' && row.amount < 0;
  const canStart = isSpent && !row.split && !row.acrossSpaces && !row.refundOf && row.refunded === 0;
  if (!features.investments || !loanId || !row.canEdit || !(row.loanPayment || canStart)) return null;
  if (!row.loanPayment && !isOpen) {
    return (
      <Button className="mt-3" onClick={() => setOpen(true)}>
        <HandCoins size={16} aria-hidden="true" />
        {t('It paid a loan')}
      </Button>
    );
  }
  const say = (kind: LoanPaymentKind | null) =>
    set.mutate({ id: row.id, loanId, kind }, { onSuccess: () => setOpen(false) });
  return (
    <div className="mt-3 flex flex-col gap-3 rounded-control border border-line p-3">
      {row.loanPayment ? (
        <p className="text-muted">
          {rich('Paid for {name}', {
            name: <AccountLink id={loanId} className="font-semibold text-accent" />,
          })}
        </p>
      ) : (
        loans.length > 1 && (
          <SelectField label={t('Loan')} value={loanId} onChange={event => setChosen(event.target.value)}>
            {loans.map(item => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </SelectField>
        )
      )}
      <PaymentKind value={row.loanPayment?.kind} onChange={say} />
      {isSpent && (
        <p className="text-small text-muted">
          {t('An EMI stays spending. A prepayment becomes money moved into the loan, so you owe less.')}
        </p>
      )}
      {isSpent && row.loanPayment && (
        <Button small className="self-start" disabled={set.isPending} onClick={() => say(null)}>
          {t('Not for a loan')}
        </Button>
      )}
      <Problem error={set.error} />
    </div>
  );
}
