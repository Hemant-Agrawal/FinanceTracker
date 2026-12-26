import type { Account, EntryType } from '@financetracker/contract';
import { CalendarDays, House, Split, UserRound } from 'lucide-react';
import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useAccounts, useAddEntry, useCategories, useCurrentUser, useSplitNow } from '@/data/api';
import type { AddStart } from '@/layout/add';
import { formatDay, toDay, today } from '@/lib/date';
import { parseMoney } from '@/lib/money';
import { EQUAL, readShares, ShareEditor } from '@/pages/share-editor';
import { companyOf, NOBODY, SplitWith, useSharers } from '@/pages/split-with';
import { Button } from '@/ui/button';
import { CategoryIcon } from '@/ui/category-icon';
import { Chip } from '@/ui/chip';
import { Dialog } from '@/ui/dialog';
import { Problem, SelectField } from '@/ui/field';
import { PillTabs } from '@/ui/pill-tabs';

const TYPES: { value: EntryType; label: string }[] = [
  { value: 'expense', label: 'Spent' },
  { value: 'income', label: 'Received' },
  { value: 'transfer', label: 'Moved' },
];

const HINTS: Record<EntryType, string> = {
  expense: 'What was it for?',
  income: 'Where did it come from?',
  transfer: 'What is it for?',
};

export function AddSheet({ start, onClose }: { start: AddStart | undefined; onClose: () => void }) {
  return (
    <Dialog title="Add" open={start !== undefined} onOpenChange={open => !open && onClose()}>
      {start && <AddForm start={start} onDone={onClose} />}
    </Dialog>
  );
}

/** The one big number of the sheet. Grows with what is typed. */
export function BigAmount({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <label className="flex items-baseline justify-center gap-1 py-2">
      <span className="sr-only">Amount in rupees</span>
      <span aria-hidden="true" className="text-[28px] font-semibold text-muted">
        ₹
      </span>
      <input
        inputMode="decimal"
        autoComplete="off"
        required
        autoFocus
        placeholder="0"
        value={value}
        onChange={event => onChange(event.target.value)}
        // For browsers that cannot size a field to its text yet.
        size={Math.max(1, value.length)}
        className="field-sizing-content max-w-full min-w-6 bg-transparent text-[40px] leading-[52px] font-semibold outline-none placeholder:text-field-line"
      />
    </label>
  );
}

const DESCRIPTION =
  'h-11 w-full rounded-control border border-field-line bg-surface px-3 text-center text-section placeholder:text-muted';

export function DescriptionInput({ hint, defaultValue }: { hint: string; defaultValue?: string }) {
  return (
    <input
      name="description"
      aria-label={hint}
      placeholder={hint}
      required
      maxLength={200}
      autoComplete="off"
      defaultValue={defaultValue}
      className={DESCRIPTION}
    />
  );
}

interface CategoryChipsProps {
  names: string[] | undefined;
  value: string;
  onChange: (name: string) => void;
}

export function CategoryChips({ names, value, onChange }: CategoryChipsProps) {
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">Category</legend>
      {!names && <div aria-busy="true" aria-label="Loading" className="skeleton h-20" />}
      <div className="flex flex-wrap gap-2">
        {names?.map(name => (
          <Chip key={name} type="radio" name="category" checked={value === name} onChange={() => onChange(name)}>
            <CategoryIcon name={name} small />
            {name}
          </Chip>
        ))}
      </div>
    </fieldset>
  );
}

export function DayChips({ value, onChange }: { value: string; onChange: (day: string) => void }) {
  const id = useId();
  const now = new Date();
  const yesterday = toDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  const isOther = value !== today() && value !== yesterday;
  return (
    <fieldset className="flex flex-wrap items-center gap-2">
      <legend className="mb-1.5 font-semibold">When</legend>
      {[[today(), 'Today'] as const, [yesterday, 'Yesterday'] as const].map(([day, label]) => (
        <Chip key={day} type="radio" name="day" checked={value === day} onChange={() => onChange(day)}>
          <span className="pl-2">{label}</span>
        </Chip>
      ))}
      <label
        htmlFor={id}
        className={`relative inline-flex min-h-(--control-h) items-center gap-2 rounded-full border px-3.5 ${isOther ? 'border-accent bg-accent-soft font-semibold text-accent' : 'border-line bg-surface'}`}
      >
        <CalendarDays size={16} aria-hidden="true" />
        <span aria-hidden="true">{isOther && value ? formatDay(value) : 'Pick a day'}</span>
        <span className="sr-only">Another day</span>
        <input
          id={id}
          type="date"
          required
          value={value}
          onChange={event => event.target.value && onChange(event.target.value)}
          onClick={event => event.currentTarget.showPicker?.()}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
      </label>
    </fieldset>
  );
}

function AccountSelect({ label, accounts, value, onChange, hint }: AccountSelectProps) {
  const several = new Set(accounts.map(item => item.spaceId)).size > 1;
  return (
    <SelectField label={label} value={value} onChange={event => onChange(event.target.value)} hint={hint}>
      {accounts.map(item => (
        <option key={item.id} value={item.id}>
          {several ? `${item.name} (${item.spaceName})` : item.name}
        </option>
      ))}
    </SelectField>
  );
}

interface AccountSelectProps {
  label: string;
  accounts: Account[];
  value: string;
  onChange: (id: string) => void;
  hint?: ReactNode;
}

type For = 'me' | 'split' | (string & {});

function AddForm({ start, onDone }: { start: AddStart; onDone: () => void }) {
  const { spaces, features } = useCurrentUser();
  const accounts = useAccounts('all');
  const add = useAddEntry();
  const split = useSplitNow();
  const [type, setType] = useState<EntryType>(start.type ?? 'expense');
  const [amountText, setAmountText] = useState('');
  const [category, setCategory] = useState('');
  const [day, setDay] = useState(today());
  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  /** me, split, or the id of a family. */
  const [whom, setWhom] = useState<For>(start.split ? 'split' : 'me');
  const [chosen, setChosen] = useState(start.split?.groupId ? { ...NOBODY, groupId: start.split.groupId } : NOBODY);
  const [shares, setShares] = useState(EQUAL);
  const [paidBy, setPaidBy] = useState('me');
  const [problem, setProblem] = useState<string>();
  const people = useSharers(chosen);

  const own = spaces.find(item => item.kind === 'private')!.id;
  const families = spaces.filter(item => item.kind === 'family' && item.role !== 'viewer');
  const isSplit = type === 'expense' && whom === 'split';
  const canUse = (item: Account) =>
    item.canEdit &&
    // Money put into funds or a group is moved there, not spent from there.
    (type === 'transfer' || (item.kind !== 'investment' && !item.name.startsWith('Splitting: '))) &&
    (!isSplit || item.spaceId === own);
  const editable = accounts.data?.filter(canUse) ?? [];
  const from = editable.find(item => item.id === fromId) ?? editable[0];
  const receivers = editable
    .filter(item => item.id !== from?.id)
    .sort((a, b) => Number(b.spaceId === from?.spaceId) - Number(a.spaceId === from?.spaceId));
  const to = receivers.find(item => item.id === toId) ?? receivers[0];
  // Paying from a family account is the family's already.
  const isOwnMoney = from?.spaceId === own;
  const familyId = type === 'expense' && isOwnMoney && families.some(item => item.id === whom) ? whom : undefined;
  const categories = useCategories(isSplit ? own : (from?.spaceId ?? own));
  const amount = parseMoney(amountText) ?? 0;
  const paidByMe = !isSplit || paidBy === 'me';
  const busy = add.isPending || split.isPending;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const description = String(new FormData(event.currentTarget).get('description'));
    if (amount <= 0) return setProblem('Enter an amount above zero, such as 450 or 1,250.50.');
    if (type !== 'transfer' && !category) return setProblem('Choose a category.');
    if (isSplit) {
      if (people.length < 2) return setProblem('Choose who to split with.');
      const parts = readShares(shares, people, amount);
      if (typeof parts === 'string') return setProblem(parts);
      setProblem(undefined);
      split.mutate(
        {
          company: companyOf(chosen),
          date: day,
          description,
          amount,
          category,
          paidBy,
          split: parts,
          accountId: paidByMe ? (from?.id ?? null) : null,
        },
        { onSuccess: onDone }
      );
      return;
    }
    if (!from) return;
    if (type === 'transfer' && !to) return setProblem('You need a second account to move money to.');
    setProblem(undefined);
    add.mutate(
      {
        type,
        accountId: from.id,
        amount,
        date: day,
        description,
        ...(type === 'transfer' ? { toAccountId: to!.id } : { category }),
        ...(familyId && { familyId }),
      },
      { onSuccess: onDone }
    );
  };

  const changeType = (next: EntryType) => {
    setType(next);
    setCategory('');
  };
  // Someone else can pay for a split, so that works without an account. Everything else needs one.
  const needsAccount = accounts.data !== undefined && !isSplit && editable.length === 0;
  const crosses = type === 'transfer' && from && to && from.spaceId !== to.spaceId;
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="flex flex-col items-center gap-1">
        <PillTabs label="Type" value={type} options={TYPES} onChange={changeType} />
        <BigAmount value={amountText} onChange={setAmountText} />
        <DescriptionInput hint={HINTS[type]} />
      </div>
      {type !== 'transfer' && <CategoryChips names={categories.data?.[type]} value={category} onChange={setCategory} />}
      {type === 'expense' && (features.splitting || families.length > 0) && (
        <fieldset>
          <legend className="mb-1.5 font-semibold">Who is it for?</legend>
          <div className="flex flex-wrap gap-2">
            <Chip type="radio" name="for" checked={!isSplit && !familyId} onChange={() => setWhom('me')}>
              <Tile icon={<UserRound size={15} />} />
              {isOwnMoney || !from ? 'Just me' : from.spaceName}
            </Chip>
            {features.splitting && (
              <Chip type="radio" name="for" checked={isSplit} onChange={() => setWhom('split')}>
                <Tile icon={<Split size={15} />} />
                Split it
              </Chip>
            )}
            {isOwnMoney &&
              families.map(item => (
                <Chip
                  key={item.id}
                  type="radio"
                  name="for"
                  checked={familyId === item.id}
                  onChange={() => setWhom(item.id)}
                >
                  <Tile icon={<House size={15} />} />
                  {item.name}
                </Chip>
              ))}
          </div>
          {familyId && (
            <p className="mt-2 text-small text-muted">
              You pay, and it counts as spending of {families.find(item => item.id === familyId)!.name}. Everyone there
              sees it, but not your account.
            </p>
          )}
          {isSplit && (
            <div className="mt-3 flex flex-col gap-3 rounded-card border border-line p-3">
              <SplitWith
                value={chosen}
                onChange={next => {
                  setChosen(next);
                  setShares(EQUAL);
                  setPaidBy('me');
                }}
              />
              {people.length > 1 && (
                <>
                  <ShareEditor people={people} amount={amount} value={shares} onChange={setShares} />
                  <SelectField label="Paid by" value={paidBy} onChange={event => setPaidBy(event.target.value)}>
                    {people.map(person => (
                      <option key={person.key} value={person.key}>
                        {person.key === 'me' ? 'You' : person.name}
                      </option>
                    ))}
                  </SelectField>
                </>
              )}
            </div>
          )}
        </fieldset>
      )}
      <DayChips value={day} onChange={setDay} />
      {paidByMe && editable.length > 0 && (
        <AccountSelect
          label={type === 'income' ? 'Into' : 'From'}
          accounts={editable}
          value={from?.id ?? ''}
          onChange={setFromId}
        />
      )}
      {type === 'transfer' && receivers.length > 0 && (
        <AccountSelect
          label="To"
          accounts={receivers}
          value={to?.id ?? ''}
          onChange={setToId}
          hint={
            crosses &&
            `This goes to ${to.spaceName}. People there see the amount and description, but not the account it came from.`
          }
        />
      )}
      {needsAccount && (
        <p role="status" className="rounded-control bg-hover px-3 py-2">
          Add a bank account, card or cash first, so this has a place.{' '}
          <Link to="/accounts" onClick={onDone} className="font-semibold text-accent underline underline-offset-4">
            Go to Accounts
          </Link>
        </p>
      )}
      <Problem error={problem ?? accounts.error ?? categories.error ?? add.error ?? split.error} />
      <Button type="submit" look="main" disabled={busy || !accounts.data || needsAccount} className="h-11">
        {busy ? 'Saving…' : isSplit ? 'Save and split' : 'Save'}
      </Button>
    </form>
  );
}

function Tile({ icon }: { icon: ReactNode }) {
  return (
    <span aria-hidden="true" className="tint-0 inline-flex size-7 items-center justify-center rounded-control">
      {icon}
    </span>
  );
}
