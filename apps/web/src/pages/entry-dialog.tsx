import type { EntryType, Transaction } from '@richebutler/contract';
import { useState, type FormEvent } from 'react';
import { useAccounts, useAddCategory, useCategories, useUpdateEntry, type NewEntry } from '@/data/api';
import { parseMoney, typedMoney } from '@/lib/money';
import { DivideButton, PartsEditor, useParts } from '@/pages/parts-editor';
import { PaymentKind } from '@/pages/loan-payments';
import { moneyOf, useForeign } from '@/pages/foreign-parts';
import { Dialog } from '@/ui/dialog';
import { AccountSelect } from '@/ui/account-select';
import { BigAmount, FormButtons, LineInput, FormEnd, MoneyPanel, Tiles } from '@/ui/entry-parts';
import { DayField } from '@/ui/day-field';
import { CategoryPicker } from '@/ui/category-picker';
import { Problem } from '@/ui/field';
import { PillTabs } from '@/ui/pill-tabs';
import { t } from '@/lib/i18n';

const TYPES: { value: EntryType; label: string }[] = [
  { value: 'expense', label: t('Spent') },
  { value: 'income', label: t('Received') },
  { value: 'transfer', label: t('Moved') },
];

/** A saved transaction as it would be typed in, for example to put it back after a change. */
export function toEntry(row: Transaction): NewEntry {
  const type = row.type as EntryType;
  return {
    type,
    accountId: row.accountId,
    amount: Math.abs(row.foreign?.amount ?? row.amount),
    ...(row.foreign && { worth: Math.abs(row.amount) }),
    ...(type === 'transfer' &&
      (row.foreign ?? row.received) && { toAmount: row.received?.amount ?? Math.abs(row.amount) }),
    date: row.date,
    description: row.description,
    tags: row.tags,
    ...(type === 'transfer'
      ? { toAccountId: row.targetId, ...(row.loanPayment?.kind && { loanPayment: row.loanPayment.kind }) }
      : row.parts
        ? { parts: row.parts }
        : { category: row.category }),
  };
}

interface EntryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The transaction to change. */
  row: Transaction | undefined;
  onSaved?: () => void;
}

/** Changes a transaction. New ones are added with the sheet that every page has. */
export function EntryDialog({ row, onSaved, ...props }: EntryDialogProps) {
  return (
    <Dialog title={row ? t('Change {description}', { description: row.description }) : ''} {...props}>
      {row && (
        <EntryForm
          row={row}
          onDone={() => {
            props.onOpenChange(false);
            onSaved?.();
          }}
        />
      )}
    </Dialog>
  );
}

function EntryForm({ row, onDone }: { row: Transaction; onDone: () => void }) {
  const accounts = useAccounts('all');
  const save = useUpdateEntry();
  const [type, setType] = useState(row.type as EntryType);
  const [amountText, setAmountText] = useState(typedMoney(row.foreign?.amount ?? row.amount, row.foreign?.decimals));
  const [category, setCategory] = useState(row.type === 'transfer' ? '' : row.category);
  const [day, setDay] = useState(row.date);
  // Where money left and arrived. Kept apart, so changing the kind does not mix them up.
  const [fromId, setFromId] = useState(row.type === 'income' ? '' : row.accountId);
  const [toId, setToId] = useState(row.type === 'income' ? row.accountId : row.type === 'transfer' ? row.targetId : '');
  const [paymentKind, setPaymentKind] = useState(row.loanPayment?.kind);
  const [problem, setProblem] = useState<string>();

  // What the bank reported stays as it is.
  const fromBank = row.bankText !== null;
  const editable = accounts.data?.filter(item => item.canEdit && item.spaceId === row.spaceId) ?? [];
  const mainId = type === 'income' ? toId || fromId : fromId || (type === 'expense' ? toId : '');
  const other = (id: string) => editable.find(item => item.id !== id);
  const from = editable.find(item => item.id === mainId) ?? (type === 'transfer' && toId ? other(toId) : editable[0]);
  const receivers = editable.filter(item => item.id !== from?.id);
  const receiver = receivers.find(item => item.id === toId) ?? receivers[0];
  const categories = useCategories(row.spaceId);
  const addCategory = useAddCategory(row.spaceId);
  const { currency, decimals } = moneyOf(from);
  const parts = useParts(row.parts);
  const canDivide = type !== 'transfer' && !from?.foreign;
  const isDivided = canDivide && parts.rows !== null;
  const amount = parseMoney(amountText, decimals) ?? 0;
  const paysLoan = type === 'transfer' && receiver?.kind === 'loan';
  const old = toEntry(row);
  // Changing only the name or category must not change what it was worth on that day.
  const isSameMoney = from?.id === row.accountId && amount === old.amount && day === row.date;
  const foreign = useForeign(
    { type, from, to: type === 'transfer' ? receiver : undefined, amount },
    {
      arrived: old.toAmount ? typedMoney(old.toAmount, row.received?.decimals) : '',
      worth: isSameMoney ? old.worth : undefined,
    }
  );

  // An older version let people move money to a splitting group by hand. A group is no account, so there is none to choose.
  const isWithGroup =
    row.type === 'transfer' &&
    accounts.data !== undefined &&
    [row.accountId, row.targetId].some(id => !accounts.data.some(item => item.id === id));
  if (isWithGroup) {
    return (
      <p className="text-muted">
        {t('This was moved to or from a splitting group by hand. To change it, delete it and add it again.')}
      </p>
    );
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (amount <= 0) return setProblem(t('Enter an amount above zero, such as 450 or 1,250.50.'));
    const divided = isDivided ? parts.read(amount) : undefined;
    if (typeof divided === 'string') return setProblem(divided);
    if (type !== 'transfer' && !category && !divided) return setProblem(t('Choose a category.'));
    if (!from) return;
    const more = foreign.read();
    if (typeof more === 'string') return setProblem(more);
    setProblem(undefined);
    const entry: NewEntry = {
      ...more,
      type,
      accountId: from.id,
      amount,
      date: fromBank ? row.date : day,
      description: String(new FormData(event.currentTarget).get('description')),
      ...(type === 'transfer' ? { toAccountId: receiver?.id } : divided ? { parts: divided } : { category }),
      ...(paysLoan && paymentKind && { loanPayment: paymentKind }),
    };
    save.mutate({ id: row.id, entry }, { onSuccess: onDone });
  };

  const noReceiver = type === 'transfer' && receivers.length === 0;
  // The bank's own account cannot be swapped, but the other side of moved money can.
  const isFromFixed = fromBank && !(type === 'transfer' && row.type !== 'expense');
  const isToFixed = fromBank && row.type === 'income';
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <MoneyPanel type={type}>
        <PillTabs
          label={t('Type')}
          value={type}
          options={TYPES}
          onChange={next => {
            setType(next);
            setCategory(next === row.type ? row.category : '');
            parts.setRows(null);
          }}
        />
        <BigAmount value={amountText} onChange={setAmountText} currency={currency} disabled={fromBank} />
        <LineInput name="description" hint={t('What was it for?')} defaultValue={row.description} />
      </MoneyPanel>
      {fromBank && (
        <p className="rounded-control bg-hover px-3 py-2 text-small">
          {t(
            'The date, amount and account came from your bank, so they stay as they are. To change them, delete this one.'
          )}
        </p>
      )}
      <Tiles>
        <DayField value={day} onChange={setDay} disabled={fromBank} />
        <AccountSelect
          label={type === 'income' ? t('Into') : t('From')}
          accounts={editable}
          value={from?.id ?? ''}
          disabled={isFromFixed}
          onChange={type === 'income' ? setToId : setFromId}
        />
        {type === 'transfer' && (
          <AccountSelect
            label={t('To')}
            accounts={receivers}
            value={receiver?.id ?? ''}
            disabled={noReceiver || isToFixed}
            onChange={setToId}
            hint={noReceiver && t('You need a second account in this space.')}
          />
        )}
      </Tiles>
      {paysLoan && <PaymentKind value={paymentKind} onChange={setPaymentKind} />}
      {foreign.fields}
      {isDivided && (
        <PartsEditor
          parts={parts}
          names={categories.data?.[type as 'expense' | 'income'] ?? []}
          amount={amount}
          onStop={() => parts.setRows(null)}
        />
      )}
      {type !== 'transfer' && !isDivided && (
        <CategoryPicker
          kind={type}
          spaceId={row.spaceId}
          names={categories.data?.[type]}
          value={category}
          onChange={setCategory}
          onAdd={(name, done) => addCategory.mutate({ kind: type, name }, { onSuccess: done })}
        />
      )}
      {canDivide && !isDivided && (
        <DivideButton
          onClick={() =>
            parts.setRows([
              { category, text: '' },
              { category: '', text: '' },
            ])
          }
        />
      )}
      <FormEnd>
        <Problem error={problem ?? accounts.error ?? categories.error ?? addCategory.error ?? save.error} />
        <FormButtons label={t('Save changes')} busy={save.isPending || !from || noReceiver} />
      </FormEnd>
    </form>
  );
}
