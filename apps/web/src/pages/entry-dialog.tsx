import type { EntryType } from '@financetracker/contract';
import { useState, type FormEvent } from 'react';
import { useAccounts, useAddEntry, useCategories } from '@/data/api';
import { today } from '@/lib/date';
import { parseMoney } from '@/lib/money';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Field, Problem, SelectField } from '@/ui/field';
import { PillTabs } from '@/ui/pill-tabs';

const TYPES: { value: EntryType; label: string }[] = [
  { value: 'expense', label: 'Spent' },
  { value: 'income', label: 'Received' },
  { value: 'transfer', label: 'Moved' },
];

interface EntryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EntryDialog(props: EntryDialogProps) {
  return (
    <Dialog title="Add transaction" {...props}>
      <EntryForm onDone={() => props.onOpenChange(false)} />
    </Dialog>
  );
}

function EntryForm({ onDone }: { onDone: () => void }) {
  const accounts = useAccounts('all');
  const add = useAddEntry();
  const [type, setType] = useState<EntryType>('expense');
  const [chosenId, setChosenId] = useState('');
  const [problem, setProblem] = useState<string>();

  const editable = accounts.data?.filter(item => item.canEdit) ?? [];
  const account = editable.find(item => item.id === chosenId) ?? editable[0];
  const others = editable.filter(item => item.spaceId === account?.spaceId && item.id !== account.id);
  const categories = useCategories(account?.spaceId);
  const severalSpaces = new Set(editable.map(item => item.spaceId)).size > 1;

  if (accounts.data && editable.length === 0) {
    return <p className="text-muted">Add an account first. Every transaction belongs to one.</p>;
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const amount = parseMoney(String(data.get('amount')));
    if (!amount || amount < 0) return setProblem('Enter an amount above zero, such as 450 or 1,250.50.');
    if (!account) return;
    setProblem(undefined);
    add.mutate(
      {
        type,
        accountId: account.id,
        amount,
        date: String(data.get('date')),
        description: String(data.get('description')),
        ...(type === 'transfer' ? { toAccountId: String(data.get('to')) } : { category: String(data.get('category')) }),
      },
      { onSuccess: onDone }
    );
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <PillTabs label="Type" value={type} options={TYPES} onChange={setType} />
      <Field
        label="Amount in rupees"
        name="amount"
        inputMode="decimal"
        required
        autoFocus
        autoComplete="off"
        placeholder="0"
      />
      <Field label="Description" name="description" required maxLength={200} autoComplete="off" />
      <SelectField
        label={type === 'transfer' ? 'From account' : 'Account'}
        value={account?.id ?? ''}
        onChange={event => setChosenId(event.target.value)}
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
          name="to"
          required
          disabled={others.length === 0}
          hint={others.length === 0 && 'You need a second account in the same space.'}
        >
          {others.map(item => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </SelectField>
      ) : (
        <SelectField key={`${type}${account?.spaceId}`} label="Category" name="category" required defaultValue="">
          <option value="" disabled>
            Choose one
          </option>
          {categories.data?.[type].map(name => (
            <option key={name}>{name}</option>
          ))}
        </SelectField>
      )}
      <Field label="Date" name="date" type="date" required defaultValue={today()} />
      <Problem error={problem ?? add.error} />
      <Button
        type="submit"
        look="main"
        disabled={add.isPending || !account || (type === 'transfer' && others.length === 0)}
      >
        Add transaction
      </Button>
    </form>
  );
}
