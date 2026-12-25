import type { Account, AccountKind } from '@financetracker/contract';
import { Landmark, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAccounts, useAddAccount, useCurrentUser } from '@/data/api';
import { useChosenSpace } from '@/data/space';
import { today } from '@/lib/date';
import { parseMoney } from '@/lib/money';
import { ASSET_KINDS } from '@/pages/asset-parts';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Field, Problem, SelectField } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';

const KINDS: Record<AccountKind, string> = {
  bank: 'Bank account',
  cash: 'Cash',
  card: 'Credit card',
  investment: 'Investment',
  other: 'Other',
};

const describeKind = ({ kind, holds }: Account) => {
  if (holds === 'fund') return 'Mutual funds';
  if (holds === 'stock') return 'Stocks and ETFs';
  return holds && holds !== 'other' ? ASSET_KINDS[holds].label : KINDS[kind];
};

export function AccountsPage() {
  const space = useChosenSpace();
  const { data, error } = useAccounts(space);
  const [adding, setAdding] = useState(false);
  const { spaces } = useCurrentUser();
  const canAdd = spaces.some(item => item.role !== 'viewer' && (space === 'all' || item.id === space));
  const groups = Map.groupBy(data ?? [], item => item.spaceId);

  return (
    <div className="max-w-6xl pb-4">
      <div className="flex min-h-(--control-h) items-center justify-between gap-3">
        <h1 className="text-title font-bold">Accounts</h1>
        {canAdd && <AddButton onClick={() => setAdding(true)} />}
      </div>
      <div className="mt-3 flex flex-col gap-3">
        <Problem error={error} />
        {!data && !error && <div aria-busy="true" aria-label="Loading" className="skeleton h-40 rounded-card" />}
        {data?.length === 0 && (
          <div className="rounded-card border border-line bg-surface">
            <Message icon={Landmark} title="No accounts yet">
              {canAdd
                ? 'Add a bank account, card, cash or investment with what is in it today.'
                : 'An owner or editor can add accounts to this space.'}
            </Message>
          </div>
        )}
        {[...groups].map(([spaceId, accounts]) => (
          <Section
            key={spaceId}
            title={accounts[0]!.spaceName}
            action={
              <Amount
                value={accounts.reduce((sum, item) => sum + item.balance, 0)}
                format="total"
                className="font-semibold"
              />
            }
          >
            {accounts.map(item => (
              <AccountRow key={item.id} item={item} />
            ))}
          </Section>
        ))}
      </div>
      <Dialog title="Add account" open={adding} onOpenChange={setAdding}>
        <AccountForm onDone={() => setAdding(false)} />
      </Dialog>
    </div>
  );
}

function AddButton({ onClick }: { onClick: () => void }) {
  return (
    <Button look="main" onClick={onClick}>
      <Plus size={16} />
      Add account
    </Button>
  );
}

function AccountRow({ item }: { item: Account }) {
  return (
    <div className="flex items-center gap-3 px-4 py-2">
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{item.name}</p>
        <p className="text-small text-muted">
          {describeKind(item)}
          {item.holder && `, ${item.holder}`}
        </p>
      </div>
      <Amount value={item.balance} format="total" className="font-semibold" />
    </div>
  );
}

function AccountForm({ onDone }: { onDone: () => void }) {
  const { spaces } = useCurrentUser();
  const chosen = useChosenSpace();
  const add = useAddAccount();
  const [kind, setKind] = useState<AccountKind>('bank');
  const [problem, setProblem] = useState<string>();
  const editable = spaces.filter(item => item.role !== 'viewer');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const amount = parseMoney(String(data.get('balance')) || '0');
    if (amount === null) return setProblem('Enter the balance as a number, such as 25,000 or 1,250.50.');
    setProblem(undefined);
    add.mutate(
      {
        spaceId: String(data.get('space')),
        name: String(data.get('name')),
        kind,
        holder: String(data.get('holder')),
        // People type what they owe on a card as a plain number.
        openingBalance: kind === 'card' ? 0 - amount : amount,
        date: today(),
      },
      { onSuccess: onDone }
    );
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field label="Name" name="name" required maxLength={80} autoFocus autoComplete="off" placeholder="HDFC Savings" />
      <SelectField label="Kind" value={kind} onChange={event => setKind(event.target.value as AccountKind)}>
        {Object.entries(KINDS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </SelectField>
      <Field
        label={kind === 'card' ? 'Owed on it today, in rupees' : 'Balance today, in rupees'}
        name="balance"
        inputMode="decimal"
        autoComplete="off"
        placeholder="0"
      />
      <SelectField
        label="Space"
        name="space"
        defaultValue={editable.some(item => item.id === chosen) ? chosen : editable[0]?.id}
        hint="Everyone in a shared space sees the whole account."
      >
        {editable.map(item => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </SelectField>
      <Field
        label="Holder (optional)"
        name="holder"
        maxLength={80}
        autoComplete="off"
        hint="Whose money it is, such as Self or Papa."
      />
      <Problem error={problem ?? add.error} />
      <Button type="submit" look="main" disabled={add.isPending}>
        Add account
      </Button>
    </form>
  );
}
