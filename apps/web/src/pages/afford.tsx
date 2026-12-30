import type { PurchaseCheck } from '@richebutler/contract';
import { CircleCheck, CircleX, ShoppingBag } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAccounts, useCheckPurchase } from '@/data/api';
import { formatDay, formatFullDay, today } from '@/lib/date';
import { rich, t } from '@/lib/i18n';
import { parseMoney } from '@/lib/money';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { AccountSelect } from '@/ui/account-select';
import { BigAmount, FormButtons, TextChips } from '@/ui/entry-parts';
import { DayField, TODAY_OR_TOMORROW } from '@/ui/day-field';
import { IconTile } from '@/ui/icon-tile';
import { Problem } from '@/ui/field';

const PARTS = ['1', '3', '6', '9', '12'].map(value => ({
  value,
  label: value === '1' ? t('All at once') : t('{count} months', { count: value }),
}));

/** Tries out a purchase against everything that is planned. Nothing is written down. */
export function Afford() {
  const [open, setOpen] = useState(false);
  return (
    <section className="flex flex-wrap items-center gap-3 rounded-card border border-line bg-surface px-4 py-3">
      <IconTile icon={ShoppingBag} tint={3} />
      <div className="min-w-0 flex-1 basis-48">
        <h2 className="font-semibold">{t('Can I afford it?')}</h2>
        <p className="text-small text-muted">{t('Try a purchase next to your bills, income and usual spending.')}</p>
      </div>
      <Button onClick={() => setOpen(true)}>{t('Try it')}</Button>
      <Dialog title={t('Can I afford it?')} open={open} onOpenChange={setOpen}>
        <AffordForm />
      </Dialog>
    </section>
  );
}

function AffordForm() {
  const accounts = useAccounts('all');
  const check = useCheckPurchase();
  const [text, setText] = useState('');
  const [chosen, setChosen] = useState('');
  const [date, setDate] = useState(today());
  const [months, setMonths] = useState('1');
  const [problem, setProblem] = useState<string>();
  const usable =
    accounts.data?.filter(item => (item.kind === 'bank' || item.kind === 'cash') && !item.foreign && !item.holds) ?? [];
  const accountId = usable.find(item => item.id === chosen)?.id ?? usable[0]?.id ?? '';
  // An answer to something that was changed since would be wrong.
  const change =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setProblem(undefined);
      check.reset();
    };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const amount = parseMoney(text);
    if (!amount || amount < 0) return setProblem(t('Enter an amount above zero.'));
    check.mutate({ accountId, amount, date, months: Number(months) });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <BigAmount value={text} onChange={change(setText)} />
      <DayField value={date} onChange={change(setDate)} quick={TODAY_OR_TOMORROW()} />
      <TextChips legend={t('Paid')} options={PARTS} value={months} onChange={change(setMonths)} />
      <AccountSelect
        label={t('From')}
        accounts={usable}
        value={accountId}
        onChange={change(setChosen)}
        hint={t('For a credit card, choose the account it is paid from.')}
      />
      {check.data && <Answer data={check.data} />}
      <Problem error={problem ?? accounts.error ?? check.error} />
      <FormButtons label={t('Check|purchase')} busy={check.isPending || !accountId} />
    </form>
  );
}

function Answer({ data }: { data: PurchaseCheck }) {
  const { fits, account, before, after, fitsFrom, until } = data;
  const Icon = fits ? CircleCheck : CircleX;
  return (
    <div role="status" className="flex gap-3 rounded-card border border-line p-3">
      <Icon size={20} aria-hidden="true" className={`mt-0.5 shrink-0 ${fits ? 'text-gain' : 'text-loss'}`} />
      <div className="flex flex-col gap-1">
        <p className="font-semibold">
          {fits
            ? t('Yes, it fits')
            : fitsFrom
              ? t('Not yet. It fits from {day}', { day: formatDay(fitsFrom) })
              : t('No, it does not fit')}
        </p>
        <p className="text-muted">
          {after.balance < 0
            ? rich('{account} would be {amount} short on {day}.', {
                account,
                amount: <Amount value={-after.balance} className="font-semibold text-ink" />,
                day: formatFullDay(after.date),
              })
            : rich('{account} would still have {amount} on its lowest day, {day}.', {
                account,
                amount: <Amount value={after.balance} className="font-semibold text-ink" />,
                day: formatFullDay(after.date),
              })}
        </p>
        {before.balance < 0 && (
          <p className="text-muted">
            {rich('It runs short even without this, by {amount}.', { amount: <Amount value={-before.balance} /> })}
          </p>
        )}
        <p className="text-small text-muted">
          {t('Looked at every day until {day}. An estimate, not a promise.', { day: formatFullDay(until) })}
        </p>
      </div>
    </div>
  );
}
