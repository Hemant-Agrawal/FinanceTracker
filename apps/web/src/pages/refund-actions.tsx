import type { Transaction } from '@richebutler/contract';
import { Undo2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAccounts, useAddRefund, useLinkRefund, useTransactions, useUnlinkRefund } from '@/data/api';
import { addDays, formatDay, formatFullDay, today } from '@/lib/date';
import { parseMoney, typedMoney } from '@/lib/money';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { AccountSelect } from '@/ui/account-select';
import { FormButtons } from '@/ui/entry-parts';
import { DayField } from '@/ui/day-field';
import { Field, Problem } from '@/ui/field';
import { rich, t } from '@/lib/i18n';

/** Money that comes back lowers what was spent, instead of looking like income. */
export function RefundActions({
  row,
  onDone,
  onOpen,
}: {
  row: Transaction;
  onDone: () => void;
  onOpen: (row: NonNullable<Transaction['refundOf']>) => void;
}) {
  const [open, setOpen] = useState(false);
  const unlink = useUnlinkRefund();
  const { refundOf } = row;
  if (refundOf) {
    return (
      <div className="mt-3 flex flex-col gap-2 rounded-control bg-hover px-3 py-2">
        <div className="flex items-center gap-3">
          <Undo2 size={16} aria-hidden="true" className="shrink-0 text-muted" />
          <p className="min-w-0 flex-1">
            {rich('Came back for {description}, {date}. It counts as less spent.', {
              description: (
                <button
                  className="font-semibold text-accent underline underline-offset-4"
                  onClick={() => onOpen(refundOf)}
                >
                  {refundOf.description}
                </button>
              ),
              date: formatFullDay(refundOf.date),
            })}
          </p>
          {row.canEdit && (
            <Button small disabled={unlink.isPending} onClick={() => unlink.mutate(row.id, { onSuccess: onDone })}>
              {t('Not a refund')}
            </Button>
          )}
        </div>
        <Problem error={unlink.error} />
      </div>
    );
  }
  const spent = row.type === 'expense' && row.amount < 0;
  const left = Math.abs(row.amount) - row.refunded;
  const plain = row.canEdit && !row.split && !row.acrossSpaces;
  const canStart = plain && (spent ? left > 0 : row.type === 'income' && !row.parts);
  return (
    <>
      {row.refunded > 0 && (
        <p className="mt-3 rounded-control bg-hover px-3 py-2">
          {rich('{amount} of this came back.', { amount: <Amount value={row.refunded} className="font-semibold" /> })}
        </p>
      )}
      {canStart && !open && (
        <Button className="mt-3" onClick={() => setOpen(true)}>
          <Undo2 size={16} />
          {spent ? t('Money came back') : t('It is a refund')}
        </Button>
      )}
      {open && spent && <CameBack row={row} left={left} onDone={onDone} onCancel={() => setOpen(false)} />}
      {open && !spent && <ChooseExpense row={row} onDone={onDone} onCancel={() => setOpen(false)} />}
    </>
  );
}

interface FormProps {
  row: Transaction;
  onDone: () => void;
  onCancel: () => void;
}

const CARD = 'mt-3 flex flex-col gap-4 rounded-card border border-line p-3';

function CameBack({ row, left, onDone, onCancel }: FormProps & { left: number }) {
  const accounts = useAccounts('all');
  const add = useAddRefund(row.id);
  const usable = accounts.data?.filter(
    item =>
      item.canEdit && item.spaceId === row.spaceId && !item.foreign && ['bank', 'cash', 'card'].includes(item.kind)
  );
  const [text, setText] = useState(typedMoney(left));
  const [day, setDay] = useState(today());
  const [accountId, setAccountId] = useState(row.accountId);
  const [problem, setProblem] = useState<string>();
  const account = usable?.find(item => item.id === accountId) ?? usable?.[0];
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const amount = parseMoney(text);
    if (!amount || amount < 0) return setProblem(t('Enter an amount above zero.'));
    if (!account) return;
    setProblem(undefined);
    add.mutate({ amount, date: day, accountId: account.id }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className={CARD}>
      <Field
        label={t('How much came back?')}
        money
        autoComplete="off"
        required
        value={text}
        onChange={event => setText(event.target.value)}
      />
      <DayField value={day} onChange={setDay} />
      {usable && usable.length > 0 && (
        <AccountSelect label={t('Into')} accounts={usable} value={account?.id ?? ''} onChange={setAccountId} />
      )}
      <Problem error={problem ?? accounts.error ?? add.error} />
      <FormButtons label={t('Save refund')} busy={add.isPending || !account} onCancel={onCancel} />
    </form>
  );
}

const LOOK_BACK_DAYS = 180;

/** The bank already listed the money. Only the expense it belongs to is missing. */
function ChooseExpense({ row, onDone, onCancel }: FormProps) {
  const link = useLinkRefund();
  const [search, setSearch] = useState('');
  const { data, error } = useTransactions({
    space: row.spaceId,
    search,
    type: 'expense',
    sort: 'date',
    direction: 'desc',
    page: 1,
    pageSize: 50,
    from: addDays(row.date, -LOOK_BACK_DAYS),
    to: row.date,
  });
  const amount = Math.abs(row.amount);
  const fits = data?.rows
    .filter(item => item.amount < 0 && -item.amount - item.refunded >= amount && !item.split && !item.acrossSpaces)
    // The same amount is most likely the one that was sent back.
    .sort((a, b) => Number(b.amount === -amount) - Number(a.amount === -amount))
    .slice(0, 6);
  return (
    <div className={CARD}>
      <Field
        label={t('What did it come back for?')}
        type="search"
        placeholder={t('Search your expenses')}
        value={search}
        onChange={event => setSearch(event.target.value)}
      />
      <ul className="divide-y divide-line">
        {fits?.map(item => (
          <li key={item.id}>
            <button
              type="button"
              disabled={link.isPending}
              onClick={() => link.mutate({ id: row.id, expenseId: item.id }, { onSuccess: onDone })}
              className="flex w-full items-center justify-between gap-3 rounded-control px-2 py-2 text-left hover:bg-hover"
            >
              <span className="min-w-0">
                <span className="block truncate font-semibold">{item.description}</span>
                <span className="block text-small text-muted">
                  {formatDay(item.date)}, {item.category}
                </span>
              </span>
              <Amount value={item.amount} format="signed" className="font-semibold" />
            </button>
          </li>
        ))}
      </ul>
      {fits?.length === 0 && (
        <p className="text-muted">{t('No expense of at least this amount in the last six months.')}</p>
      )}
      <Problem error={error ?? link.error} />
      <Button className="self-start" onClick={onCancel}>
        {t('Cancel')}
      </Button>
    </div>
  );
}
