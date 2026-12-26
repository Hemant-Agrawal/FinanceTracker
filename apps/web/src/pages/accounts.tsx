import type { Account, AccountKind } from '@financetracker/contract';
import { ChevronRight, Landmark, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useAccounts, useAddAccount, useCurrentUser } from '@/data/api';
import { useChosenSpace } from '@/data/space';
import { lookOf, ACCOUNT_KINDS } from '@/lib/account-look';
import { today } from '@/lib/date';
import { parseMoney } from '@/lib/money';
import { Amount, RollingAmount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { BigAmount, FormButtons, IconTile, LineInput, MoreOptions, TileChoice } from '@/ui/entry-parts';
import { Field, Problem, SelectField } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';

type PlainKind = Exclude<AccountKind, 'loan'>;

const NAME_HINTS: Record<PlainKind, string> = {
  bank: 'Which bank? Such as HDFC Savings',
  cash: 'What do you call it? Such as Wallet',
  card: 'Which card? Such as ICICI card',
  investment: 'What is in it? Such as Mutual funds',
  other: 'What is it?',
};

export function AccountsPage() {
  const space = useChosenSpace();
  const { data, error } = useAccounts(space);
  const [adding, setAdding] = useState(false);
  const { spaces } = useCurrentUser();
  const canAdd = spaces.some(item => item.role !== 'viewer' && (space === 'all' || item.id === space));
  const groups = Map.groupBy(data ?? [], item => item.spaceId);

  const total = data?.reduce((sum, item) => sum + item.balance, 0);
  const owed = data?.reduce((sum, item) => sum + Math.min(0, item.balance), 0) ?? 0;

  return (
    <div className="flex max-w-4xl flex-col gap-4 pb-4">
      <h1 className="sr-only">Accounts</h1>
      <Problem error={error} />
      {!data && !error && <div aria-busy="true" aria-label="Loading" className="skeleton h-40 rounded-card" />}
      {total !== undefined && (
        <section aria-label="Overall" className="rounded-card border border-line bg-surface p-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-muted">Net worth</p>
              <RollingAmount value={total} className="mt-2 block text-[40px] font-semibold" />
              {owed < 0 && (
                <p className="mt-2 text-small text-muted">
                  You have <Amount value={total - owed} />, and owe <Amount value={owed} />
                </p>
              )}
            </div>
            {canAdd && <AddButton onClick={() => setAdding(true)} />}
          </div>
        </section>
      )}
      {data?.length === 0 && (
        <div className="rounded-card border border-line bg-surface">
          <Message icon={Landmark} title="Where is your money?">
            {canAdd
              ? 'Start with the bank account you use most, and what is in it today.'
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
  const look = lookOf(item);
  return (
    <Link to={`/accounts/${item.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-hover">
      <IconTile icon={look.icon} tint={look.tint} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{item.name}</p>
        <p className="text-small text-muted">
          {look.label}
          {item.holder && `, ${item.holder}`}
        </p>
      </div>
      <Amount value={item.balance} format="total" className="font-semibold" />
      <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted" />
    </Link>
  );
}

function AccountForm({ onDone }: { onDone: () => void }) {
  const { spaces } = useCurrentUser();
  const chosen = useChosenSpace();
  const add = useAddAccount();
  const [kind, setKind] = useState<PlainKind>('bank');
  const [amountText, setAmountText] = useState('');
  const [problem, setProblem] = useState<string>();
  const editable = spaces.filter(item => item.role !== 'viewer');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const amount = parseMoney(amountText || '0');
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
    <form onSubmit={submit} className="flex flex-col gap-5">
      <TileChoice legend="What is it?" tiles={ACCOUNT_KINDS} value={kind} onChange={setKind} />
      <div className="flex flex-col gap-3">
        <LineInput name="name" hint={NAME_HINTS[kind]} maxLength={80} />
        <BigAmount
          value={amountText}
          onChange={setAmountText}
          required={false}
          label={kind === 'card' ? 'Owed on it today, in rupees' : 'Balance today, in rupees'}
          caption={kind === 'card' ? 'What do you owe on it today?' : 'What is in it today?'}
        />
      </div>
      <MoreOptions summary={editable.length > 1 ? 'Family, holder' : 'Holder'}>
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
          label="Holder"
          name="holder"
          maxLength={80}
          autoComplete="off"
          hint="Whose money it is, such as Self or Papa."
        />
      </MoreOptions>
      <Problem error={problem ?? add.error} />
      <FormButtons label="Add account" busy={add.isPending} />
    </form>
  );
}
