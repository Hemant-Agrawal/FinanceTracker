import type { EntryType, Transaction } from '@financetracker/contract';
import { useState, type FormEvent } from 'react';
import { useAccounts, useAddEntry, useCategories, useUpdateEntry, type NewEntry } from '@/data/api';
import { today } from '@/lib/date';
import { formatMoney, parseMoney } from '@/lib/money';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Field, Problem, SelectField } from '@/ui/field';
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
  /** The transaction to change. Left out when adding a new one. */
  row?: Transaction;
  onSaved?: () => void;
}

export function EntryDialog({ row, onSaved, ...props }: EntryDialogProps) {
  return (
    <Dialog title={row ? `Change ${row.description}` : 'Add transaction'} {...props}>
      <EntryForm
        row={row}
        onDone={() => {
          props.onOpenChange(false);
          onSaved?.();
        }}
      />
    </Dialog>
  );
}

function EntryForm({ row, onDone }: { row?: Transaction; onDone: () => void }) {
  const accounts = useAccounts('all');
  const add = useAddEntry();
  const update = useUpdateEntry();
  const save = row ? update : add;
  const [type, setType] = useState<EntryType>(row ? (row.type as EntryType) : 'expense');
  // Where money left and arrived. Kept apart, so changing the kind does not mix them up.
  const [fromId, setFromId] = useState(row && row.type !== 'income' ? row.accountId : '');
  const [toId, setToId] = useState(
    row ? (row.type === 'income' ? row.accountId : row.type === 'transfer' ? row.targetId : '') : ''
  );
  const [problem, setProblem] = useState<string>();

  // What the bank reported stays as it is.
  const fromBank = row !== undefined && row.bankText !== null;
  const editable = accounts.data?.filter(item => item.canEdit && (!row || item.spaceId === row.spaceId)) ?? [];
  const mainId = type === 'income' ? toId || fromId : fromId || (type === 'expense' ? toId : '');
  const other = (id: string) => editable.find(item => item.id !== id);
  const from = editable.find(item => item.id === mainId) ?? (type === 'transfer' && toId ? other(toId) : editable[0]);
  // Accounts of the same space come first, so moving money to another space is always a choice.
  const receivers = editable
    .filter(item => item.id !== from?.id)
    .sort((a, b) => Number(b.spaceId === from?.spaceId) - Number(a.spaceId === from?.spaceId));
  const receiver = receivers.find(item => item.id === toId) ?? receivers[0];
  const crosses = type === 'transfer' && receiver !== undefined && receiver.spaceId !== from?.spaceId;
  const categories = useCategories(from?.spaceId);
  const severalSpaces = new Set(editable.map(item => item.spaceId)).size > 1;

  if (accounts.data && editable.length === 0) {
    return <p className="text-muted">Add an account first. Every transaction belongs to one.</p>;
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const amount = fromBank ? Math.abs(row.amount) : parseMoney(String(data.get('amount')));
    if (!amount || amount < 0) return setProblem('Enter an amount above zero, such as 450 or 1,250.50.');
    if (!from) return;
    setProblem(undefined);
    const entry: NewEntry = {
      type,
      accountId: from.id,
      amount,
      date: fromBank ? row.date : String(data.get('date')),
      description: String(data.get('description')),
      ...(type === 'transfer' ? { toAccountId: receiver?.id } : { category: String(data.get('category')) }),
    };
    if (row) update.mutate({ id: row.id, entry }, { onSuccess: onDone });
    else add.mutate(entry, { onSuccess: onDone });
  };

  const noReceiver = type === 'transfer' && receivers.length === 0;
  // The bank's own account cannot be swapped, but the other side of moved money can.
  const isFromFixed = fromBank && !(type === 'transfer' && row.type !== 'expense');
  const isToFixed = fromBank && row.type === 'income';
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <PillTabs label="Type" value={type} options={TYPES} onChange={setType} />
      {fromBank && (
        <p className="text-muted">
          The date, amount and account came from your bank, so they stay as they are. To change them, delete this one.
        </p>
      )}
      <Field
        label="Amount in rupees"
        name="amount"
        inputMode="decimal"
        required
        autoFocus={!row}
        autoComplete="off"
        placeholder="0"
        disabled={fromBank}
        defaultValue={row && formatMoney(row.amount).slice(1)}
      />
      <Field
        label="Description"
        name="description"
        required
        maxLength={200}
        autoComplete="off"
        defaultValue={row?.description}
      />
      <SelectField
        label={type === 'transfer' ? 'From account' : 'Account'}
        value={from?.id ?? ''}
        disabled={isFromFixed}
        onChange={event => (type === 'income' ? setToId(event.target.value) : setFromId(event.target.value))}
      >
        {editable.map(item => (
          <option key={item.id} value={item.id}>
            {severalSpaces ? `${item.name} (${item.spaceName})` : item.name}
          </option>
        ))}
      </SelectField>
      {type === 'transfer' ? (
        <SelectField
          label="To account"
          value={receiver?.id ?? ''}
          disabled={noReceiver || isToFixed}
          onChange={event => setToId(event.target.value)}
          hint={
            noReceiver
              ? 'You need a second account.'
              : crosses &&
                `This goes to ${receiver.spaceName}. People there see the amount and description, but not the account it came from.`
          }
        >
          {receivers.map(item => (
            <option key={item.id} value={item.id}>
              {severalSpaces ? `${item.name} (${item.spaceName})` : item.name}
            </option>
          ))}
        </SelectField>
      ) : (
        <SelectField
          // The list loads after the form, so the saved category is chosen once it is there.
          key={`${type}${from?.spaceId}${categories.data !== undefined}`}
          label="Category"
          name="category"
          required
          defaultValue={row?.type === type ? row.category : ''}
        >
          <option value="" disabled>
            Choose one
          </option>
          {categories.data?.[type].map(name => (
            <option key={name}>{name}</option>
          ))}
        </SelectField>
      )}
      <Field label="Date" name="date" type="date" required disabled={fromBank} defaultValue={row?.date ?? today()} />
      <Problem error={problem ?? save.error} />
      <Button type="submit" look="main" disabled={save.isPending || !from || noReceiver}>
        {row ? 'Save changes' : 'Add transaction'}
      </Button>
    </form>
  );
}
