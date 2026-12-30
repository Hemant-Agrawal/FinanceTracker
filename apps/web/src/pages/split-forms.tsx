import type { Paise, SharedEntry, SplitGroupDetail } from '@richebutler/contract';
import { useState, type FormEvent } from 'react';
import { useAccounts, useCategories, useCurrentUser, useSaveShared } from '@/data/api';
import { today } from '@/lib/date';
import { parseMoney, sumMoney } from '@/lib/money';
import { readShares, ShareEditor, type Sharer, type Shares } from '@/pages/share-editor';
import { BigAmount, FormButtons, LineInput, typed, MoneyPanel } from '@/ui/entry-parts';
import { DayField } from '@/ui/day-field';
import { CategoryPicker } from '@/ui/category-picker';
import { Problem, SelectField } from '@/ui/field';
import { PaidBy } from '@/pages/split-with';
import { t } from '@/lib/i18n';

const toText = (amount: Paise) => String(amount / 100);

/** Accounts of your own space that money can really leave or reach. */
export function useOwnAccounts() {
  const { spaces } = useCurrentUser();
  const own = spaces.find(item => item.kind === 'private')?.id;
  const { data, error } = useAccounts('all');
  return {
    error,
    accounts: data?.filter(
      item => item.spaceId === own && ['bank', 'cash', 'card'].includes(item.kind) && !item.foreign
    ),
  };
}

export function OwnAccountField({ label, hint }: { label: string; hint: string }) {
  const { accounts } = useOwnAccounts();
  if (!accounts?.length) return null;
  return (
    <SelectField label={label} name="account" hint={hint}>
      <option value="">{t('Say later')}</option>
      {accounts.map(item => (
        <option key={item.id} value={item.id}>
          {item.name}
        </option>
      ))}
    </SelectField>
  );
}

interface FormProps {
  group: SplitGroupDetail;
  entry?: SharedEntry;
  onDone: () => void;
}

/** Shares that differ by a paisa at most were split equally. */
function sharesOf(entry: SharedEntry, people: Sharer[]): Shares {
  const amounts = entry.shares.map(share => share.amount);
  const isEqual = Math.max(...amounts) - Math.min(...amounts) <= 1;
  return {
    way: isEqual ? 'equal' : 'exact',
    out: people.map(person => person.key).filter(key => !entry.shares.some(share => share.personId === key)),
    parts: {},
    percents: {},
    extras: {},
    amounts: Object.fromEntries(entry.shares.map(share => [share.personId, toText(share.amount)])),
  };
}

/** Changes a shared expense. New ones are added with the sheet that every page has. */
export function ExpenseForm({ group, entry, onDone }: FormProps & { entry: SharedEntry }) {
  const { spaces } = useCurrentUser();
  const own = spaces.find(item => item.kind === 'private')?.id;
  const categories = useCategories(own);
  const save = useSaveShared(group.id, entry.id);
  const people = group.people.map(person => ({
    key: person.id,
    name: person.id === group.me ? t('You') : person.name,
  }));
  const [paidById, setPaidById] = useState(entry.paidById);
  const [amountText, setAmountText] = useState(toText(entry.amount));
  const [category, setCategory] = useState(entry.category);
  const [day, setDay] = useState(entry.date);
  const [shares, setShares] = useState(() => sharesOf(entry, people));
  const [problem, setProblem] = useState<string>();
  const amount = sumMoney(amountText) ?? 0;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const description = String(new FormData(event.currentTarget).get('description'));
    if (amount <= 0) return setProblem(t('Enter an amount above zero, such as 450 or 1,250.50.'));
    const split = readShares(shares, people, amount);
    if (typeof split === 'string') return setProblem(split);
    setProblem(undefined);
    save.mutate({ date: day, description, amount, category, paidById, split, accountId: null }, { onSuccess: onDone });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <MoneyPanel type="expense">
        <BigAmount value={amountText} onChange={setAmountText} sums />
        <LineInput name="description" hint={t('What was it for?')} defaultValue={entry.description} />
      </MoneyPanel>
      <DayField value={day} onChange={setDay} />
      <CategoryPicker
        kind="expense"
        spaceId={own}
        names={categories.data?.expense}
        value={category}
        onChange={setCategory}
      />
      <PaidBy people={people} value={paidById} onChange={setPaidById} />
      <ShareEditor people={people} amount={amount} value={shares} onChange={setShares} />
      <Problem error={problem ?? categories.error ?? save.error} />
      <FormButtons label={t('Save changes')} busy={save.isPending} onCancel={onDone} />
    </form>
  );
}

interface PaymentFormProps extends FormProps {
  /** Filled in from a suggestion. */
  start?: { from: string; to: string; amount: Paise };
}

export function PaymentForm({ group, entry, start, onDone }: PaymentFormProps) {
  const save = useSaveShared(group.id, entry?.id);
  const others = group.people.filter(person => person.id !== group.me);
  const [fromId, setFromId] = useState(entry?.paidById ?? start?.from ?? group.me ?? group.people[0]!.id);
  const [toId, setToId] = useState(entry?.shares[0]?.personId ?? start?.to ?? others[0]?.id ?? '');
  const [amountText, setAmountText] = useState(typed(entry?.amount ?? start?.amount));
  const [day, setDay] = useState(entry?.date ?? today());
  const [problem, setProblem] = useState<string>();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const amount = parseMoney(amountText);
    if (!amount || amount < 0) return setProblem(t('Enter an amount above zero, such as 450.'));
    setProblem(undefined);
    const accountId = String(form.get('account') ?? '') || null;
    save.mutate({ date: day, amount, fromId, toId, accountId }, { onSuccess: onDone });
  };
  const pick = (label: string, value: string, onPick: (id: string) => void) => (
    <SelectField label={label} value={value} onChange={event => onPick(event.target.value)}>
      {group.people.map(person => (
        <option key={person.id} value={person.id}>
          {person.id === group.me ? t('You') : person.name}
        </option>
      ))}
    </SelectField>
  );

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <MoneyPanel type="transfer">
        <BigAmount value={amountText} onChange={setAmountText} />
      </MoneyPanel>
      <div className="grid grid-cols-2 gap-3">
        {pick(t('Who paid'), fromId, setFromId)}
        {pick(t('Who received'), toId, setToId)}
      </div>
      <DayField value={day} onChange={setDay} />
      {!entry && (fromId === group.me || toId === group.me) && (
        <OwnAccountField
          label={fromId === group.me ? t('From your account') : t('Into your account')}
          hint={t('Only you see this. Choose “Say later” if it will come with a bank statement.')}
        />
      )}
      <Problem error={problem ?? save.error} />
      <p className="text-small text-muted">{t('Pay with UPI, cash or a transfer as usual. The app only notes it.')}</p>
      <FormButtons label={entry ? t('Save changes') : t('Note payment')} busy={save.isPending} onCancel={onDone} />
    </form>
  );
}
