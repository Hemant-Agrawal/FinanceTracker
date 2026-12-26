import type { EntryType, Transaction } from '@financetracker/contract';
import { useState, type FormEvent } from 'react';
import { useAccounts, useCategories, useUpdateEntry, type NewEntry } from '@/data/api';
import { parseMoney } from '@/lib/money';
import { Dialog } from '@/ui/dialog';
import { AccountSelect, BigAmount, CategoryChips, DayChips, FormButtons, LineInput, typed } from '@/ui/entry-parts';
import { Problem } from '@/ui/field';
import { PillTabs } from '@/ui/pill-tabs';

const TYPES: { value: EntryType; label: string }[] = [
  { value: 'expense', label: 'Spent' },
  { value: 'income', label: 'Received' },
  { value: 'transfer', label: 'Moved' },
];

/** A saved transaction as it would be typed in, for example to put it back after a change. */
export function toEntry(row: Transaction): NewEntry {
  const type = row.type as EntryType;
  return {
    type,
    accountId: row.accountId,
    amount: Math.abs(row.amount),
    date: row.date,
    description: row.description,
    ...(type === 'transfer' ? { toAccountId: row.targetId } : { category: row.category }),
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
    <Dialog title={row ? `Change ${row.description}` : ''} {...props}>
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
  const [amountText, setAmountText] = useState(typed(Math.abs(row.amount)));
  const [category, setCategory] = useState(row.type === 'transfer' ? '' : row.category);
  const [day, setDay] = useState(row.date);
  // Where money left and arrived. Kept apart, so changing the kind does not mix them up.
  const [fromId, setFromId] = useState(row.type === 'income' ? '' : row.accountId);
  const [toId, setToId] = useState(row.type === 'income' ? row.accountId : row.type === 'transfer' ? row.targetId : '');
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

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const amount = fromBank ? Math.abs(row.amount) : parseMoney(amountText);
    if (!amount || amount < 0) return setProblem('Enter an amount above zero, such as 450 or 1,250.50.');
    if (type !== 'transfer' && !category) return setProblem('Choose a category.');
    if (!from) return;
    setProblem(undefined);
    const entry: NewEntry = {
      type,
      accountId: from.id,
      amount,
      date: fromBank ? row.date : day,
      description: String(new FormData(event.currentTarget).get('description')),
      ...(type === 'transfer' ? { toAccountId: receiver?.id } : { category }),
    };
    save.mutate({ id: row.id, entry }, { onSuccess: onDone });
  };

  const noReceiver = type === 'transfer' && receivers.length === 0;
  // The bank's own account cannot be swapped, but the other side of moved money can.
  const isFromFixed = fromBank && !(type === 'transfer' && row.type !== 'expense');
  const isToFixed = fromBank && row.type === 'income';
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="flex flex-col items-center gap-1">
        <PillTabs
          label="Type"
          value={type}
          options={TYPES}
          onChange={next => {
            setType(next);
            setCategory(next === row.type ? row.category : '');
          }}
        />
        <BigAmount value={amountText} onChange={setAmountText} disabled={fromBank} />
        <LineInput name="description" hint="What was it for?" defaultValue={row.description} />
      </div>
      {fromBank && (
        <p className="rounded-control bg-hover px-3 py-2 text-small">
          The date, amount and account came from your bank, so they stay as they are. To change them, delete this one.
        </p>
      )}
      {type !== 'transfer' && <CategoryChips names={categories.data?.[type]} value={category} onChange={setCategory} />}
      <DayChips value={day} onChange={setDay} disabled={fromBank} />
      <AccountSelect
        label={type === 'income' ? 'Into' : 'From'}
        accounts={editable}
        value={from?.id ?? ''}
        disabled={isFromFixed}
        onChange={type === 'income' ? setToId : setFromId}
      />
      {type === 'transfer' && (
        <AccountSelect
          label="To"
          accounts={receivers}
          value={receiver?.id ?? ''}
          disabled={noReceiver || isToFixed}
          onChange={setToId}
          hint={noReceiver && 'You need a second account in this space.'}
        />
      )}
      <Problem error={problem ?? accounts.error ?? categories.error ?? save.error} />
      <FormButtons label="Save changes" busy={save.isPending || !from || noReceiver} />
    </form>
  );
}
