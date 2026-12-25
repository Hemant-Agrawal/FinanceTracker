import type { Paise, SharedEntry, SplitGroupDetail, SplitInput } from '@financetracker/contract';
import { useState, type FormEvent } from 'react';
import { useAccounts, useCategories, useCurrentUser, useSaveShared } from '@/data/api';
import { today } from '@/lib/date';
import { formatMoney, parseMoney } from '@/lib/money';
import { Button } from '@/ui/button';
import { Field, Problem, SelectField } from '@/ui/field';
import { PillTabs } from '@/ui/pill-tabs';

const toText = (amount: Paise) => String(amount / 100);

/** Accounts of your own space that money can really leave or reach. */
export function useOwnAccounts() {
  const { spaces } = useCurrentUser();
  const own = spaces.find(item => item.kind === 'private')?.id;
  const { data, error } = useAccounts('all');
  return {
    error,
    accounts: data?.filter(item => item.spaceId === own && ['bank', 'cash', 'card'].includes(item.kind)),
  };
}

export function OwnAccountField({ label, hint }: { label: string; hint: string }) {
  const { accounts } = useOwnAccounts();
  if (!accounts?.length) return null;
  return (
    <SelectField label={label} name="account" hint={hint}>
      <option value="">Say later</option>
      {accounts.map(item => (
        <option key={item.id} value={item.id}>
          {item.name}
        </option>
      ))}
    </SelectField>
  );
}

type Way = SplitInput['type'];

const WAYS: { value: Way; label: string }[] = [
  { value: 'equal', label: 'Equally' },
  { value: 'parts', label: 'By parts' },
  { value: 'exact', label: 'Amounts' },
];

/** Shares that differ by a paisa at most were split equally. */
function wayOf(entry: SharedEntry): Way {
  const amounts = entry.shares.map(share => share.amount);
  return Math.max(...amounts) - Math.min(...amounts) <= 1 ? 'equal' : 'exact';
}

interface FormProps {
  group: SplitGroupDetail;
  /** The one to change. Left out when adding. */
  entry?: SharedEntry;
  onDone: () => void;
}

export function ExpenseForm({ group, entry, onDone }: FormProps) {
  const { spaces } = useCurrentUser();
  const categories = useCategories(spaces.find(item => item.kind === 'private')?.id);
  const save = useSaveShared(group.id, entry?.id);
  const [way, setWay] = useState<Way>(entry ? wayOf(entry) : 'equal');
  const [paidById, setPaidById] = useState(entry?.paidById ?? group.me ?? group.people[0]!.id);
  const [amountText, setAmountText] = useState(entry ? toText(entry.amount) : '');
  // Someone who left is not part of a new expense, but stays in an old one.
  const [included, setIncluded] = useState(
    () => new Set(entry ? entry.shares.map(share => share.personId) : group.people.map(person => person.id))
  );
  const [parts, setParts] = useState<Record<string, string>>({});
  const [amounts, setAmounts] = useState<Record<string, string>>(() =>
    Object.fromEntries(entry?.shares.map(share => [share.personId, toText(share.amount)]) ?? [])
  );
  const [problem, setProblem] = useState<string>();

  const amount = parseMoney(amountText);
  const typed = group.people.reduce((sum, person) => sum + (parseMoney(amounts[person.id] || '0') ?? 0), 0);
  const left = (amount ?? 0) - typed;

  const readSplit = (): SplitInput | string => {
    if (way === 'equal')
      return { type: way, personIds: group.people.map(item => item.id).filter(id => included.has(id)) };
    if (way === 'parts') {
      const values = group.people.map(person => ({ personId: person.id, value: Number(parts[person.id] ?? '1') }));
      if (values.some(({ value }) => !Number.isInteger(value) || value < 0)) return 'Use whole numbers for the parts.';
      return { type: way, parts: values };
    }
    const values = group.people.map(person => ({
      personId: person.id,
      value: parseMoney(amounts[person.id] || '0'),
    }));
    if (values.some(({ value }) => value === null || value < 0)) return 'Enter each amount as a number.';
    if (left !== 0) return `The shares must add up to the amount. ${describeLeft(left)}`;
    return { type: way, parts: values.map(({ personId, value }) => ({ personId, value: value! })) };
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (!amount || amount < 0) return setProblem('Enter an amount above zero, such as 450 or 1,250.50.');
    const split = readSplit();
    if (typeof split === 'string') return setProblem(split);
    setProblem(undefined);
    save.mutate(
      {
        date: String(form.get('date')),
        description: String(form.get('description')),
        amount,
        category: String(form.get('category')),
        paidById,
        split,
        accountId: String(form.get('account') ?? '') || null,
      },
      { onSuccess: onDone }
    );
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field
        label="Description"
        name="description"
        required
        maxLength={200}
        autoFocus={!entry}
        autoComplete="off"
        placeholder="Dinner"
        defaultValue={entry?.description}
      />
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Amount in rupees"
          inputMode="decimal"
          autoComplete="off"
          required
          value={amountText}
          onChange={event => setAmountText(event.target.value)}
        />
        <Field label="Date" name="date" type="date" required defaultValue={entry?.date ?? today()} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <SelectField label="Paid by" value={paidById} onChange={event => setPaidById(event.target.value)}>
          {group.people.map(person => (
            <option key={person.id} value={person.id}>
              {person.id === group.me ? 'You' : person.name}
            </option>
          ))}
        </SelectField>
        <SelectField
          // The list loads after the form, so the saved category is chosen once it is there.
          key={String(categories.data !== undefined)}
          label="Category"
          name="category"
          required
          defaultValue={entry?.category ?? ''}
        >
          <option value="" disabled>
            Choose one
          </option>
          {categories.data?.expense.map(name => (
            <option key={name}>{name}</option>
          ))}
        </SelectField>
      </div>
      {!entry && paidById === group.me && (
        <OwnAccountField
          label="From your account"
          hint="Only you see this. Choose “Say later” if it will come with a bank statement."
        />
      )}
      <fieldset>
        <legend className="mb-1 font-semibold">Split</legend>
        <PillTabs label="How to split" value={way} options={WAYS} onChange={setWay} />
        <div className="mt-2 flex flex-col">
          {group.people.map(person => {
            const name = person.id === group.me ? 'You' : person.name;
            if (way === 'equal') {
              return (
                <label key={person.id} className="flex min-h-(--control-h) cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={included.has(person.id)}
                    onChange={() =>
                      setIncluded(before => {
                        const next = new Set(before);
                        if (!next.delete(person.id)) next.add(person.id);
                        return next;
                      })
                    }
                    className="size-4 accent-accent"
                  />
                  {name}
                </label>
              );
            }
            const isParts = way === 'parts';
            return (
              <label key={person.id} className="flex items-center justify-between gap-3 py-1">
                <span className="min-w-0 truncate">{name}</span>
                <input
                  inputMode={isParts ? 'numeric' : 'decimal'}
                  autoComplete="off"
                  aria-label={isParts ? `Parts of ${name}` : `Amount of ${name}`}
                  placeholder="0"
                  value={isParts ? (parts[person.id] ?? '1') : (amounts[person.id] ?? '')}
                  onChange={event => {
                    const { value } = event.target;
                    (isParts ? setParts : setAmounts)(before => ({ ...before, [person.id]: value }));
                  }}
                  className="h-(--control-h) w-28 rounded-control border border-field-line bg-surface px-3 text-right max-md:text-base"
                />
              </label>
            );
          })}
        </div>
        {way === 'parts' && (
          <p className="text-small text-muted">For example 2 for a couple, and 0 to leave someone out.</p>
        )}
        {way === 'exact' && amount !== null && left !== 0 && (
          <p role="status" className="text-small text-due">
            {describeLeft(left)}
          </p>
        )}
      </fieldset>
      <Problem error={problem ?? categories.error ?? save.error} />
      <Buttons label={entry ? 'Save changes' : 'Add expense'} busy={save.isPending} onCancel={onDone} />
    </form>
  );
}

const describeLeft = (left: Paise) => `${formatMoney(left)} ${left > 0 ? 'is still left.' : 'too much.'}`;

interface PaymentFormProps extends FormProps {
  /** Filled in from a suggestion. */
  start?: { from: string; to: string; amount: Paise };
}

export function PaymentForm({ group, entry, start, onDone }: PaymentFormProps) {
  const save = useSaveShared(group.id, entry?.id);
  const others = group.people.filter(person => person.id !== group.me);
  const [fromId, setFromId] = useState(entry?.paidById ?? start?.from ?? group.me ?? group.people[0]!.id);
  const [toId, setToId] = useState(entry?.shares[0]?.personId ?? start?.to ?? others[0]?.id ?? '');
  const [problem, setProblem] = useState<string>();
  const known = entry?.amount ?? start?.amount;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const amount = parseMoney(String(form.get('amount')));
    if (!amount || amount < 0) return setProblem('Enter an amount above zero, such as 450.');
    setProblem(undefined);
    const accountId = String(form.get('account') ?? '') || null;
    save.mutate({ date: String(form.get('date')), amount, fromId, toId, accountId }, { onSuccess: onDone });
  };
  const pick = (label: string, value: string, onPick: (id: string) => void) => (
    <SelectField label={label} value={value} onChange={event => onPick(event.target.value)}>
      {group.people.map(person => (
        <option key={person.id} value={person.id}>
          {person.id === group.me ? 'You' : person.name}
        </option>
      ))}
    </SelectField>
  );

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <p className="text-muted">
        Pay with UPI, cash or a transfer as usual, then note it here. The app moves no money.
      </p>
      <div className="grid grid-cols-2 gap-3">
        {pick('Who paid', fromId, setFromId)}
        {pick('Who received', toId, setToId)}
        <Field
          label="Amount in rupees"
          name="amount"
          inputMode="decimal"
          autoComplete="off"
          required
          defaultValue={known ? toText(known) : ''}
        />
        <Field label="Date" name="date" type="date" required defaultValue={entry?.date ?? today()} />
      </div>
      {!entry && (fromId === group.me || toId === group.me) && (
        <OwnAccountField
          label={fromId === group.me ? 'From your account' : 'Into your account'}
          hint="Only you see this. Choose “Say later” if it will come with a bank statement."
        />
      )}
      <Problem error={problem ?? save.error} />
      <Buttons label={entry ? 'Save changes' : 'Note payment'} busy={save.isPending} onCancel={onDone} />
    </form>
  );
}

function Buttons({ label, busy, onCancel }: { label: string; busy: boolean; onCancel: () => void }) {
  return (
    <div className="flex gap-2">
      <Button type="submit" look="main" disabled={busy}>
        {label}
      </Button>
      <Button onClick={onCancel}>Cancel</Button>
    </div>
  );
}
