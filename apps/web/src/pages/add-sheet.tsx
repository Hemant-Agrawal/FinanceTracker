import type { Account, EntryType } from '@richebutler/contract';
import { House, Split, UserRound } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import {
  useAccounts,
  useAddCategory,
  useAddEntry,
  useCategories,
  useCurrentUser,
  useSplitNow,
  useSuggestedCategory,
} from '@/data/api';
import type { AddStart } from '@/layout/add';
import { today } from '@/lib/date';
import { useSettled } from '@/lib/settled';
import { parseMoney } from '@/lib/money';
import { moneyOf, useForeign } from '@/pages/foreign-parts';
import { ReceiptButton } from '@/pages/receipt-button';
import { DivideButton, PartsEditor, useParts } from '@/pages/parts-editor';
import { EQUAL, readShares, ShareEditor } from '@/pages/share-editor';
import { companyOf, NOBODY, SplitWith, useSharers } from '@/pages/split-with';
import { Button } from '@/ui/button';
import { Chip } from '@/ui/chip';
import { Dialog } from '@/ui/dialog';
import { AccountSelect, BigAmount, CategoryChips, DayChips, IconTile, LineInput } from '@/ui/entry-parts';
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

type For = 'me' | 'split' | (string & {});

function AddForm({ start, onDone }: { start: AddStart; onDone: () => void }) {
  const { spaces, features } = useCurrentUser();
  const accounts = useAccounts('all');
  const add = useAddEntry();
  const split = useSplitNow();
  const [type, setType] = useState<EntryType>(start.type ?? 'expense');
  const [amountText, setAmountText] = useState(start.receipt?.amount ?? '');
  const [description, setDescription] = useState(start.receipt?.shop ?? '');
  const [receipt, setReceipt] = useState(start.receipt);
  const [chosenCategory, setCategory] = useState('');
  const [day, setDay] = useState(start.receipt?.date ?? today());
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
    (type === 'transfer' || (item.kind !== 'investment' && item.kind !== 'loan' && item.holds !== 'split')) &&
    // Shared expenses are kept in rupees.
    (!isSplit || (item.spaceId === own && !item.foreign));
  const editable = accounts.data?.filter(canUse) ?? [];
  const from = editable.find(item => item.id === fromId) ?? editable[0];
  const receivers = editable
    .filter(item => item.id !== from?.id)
    .sort((a, b) => Number(b.spaceId === from?.spaceId) - Number(a.spaceId === from?.spaceId));
  const to = receivers.find(item => item.id === toId) ?? receivers[0];
  // Paying from a family account is the family's already.
  const isOwnMoney = from?.spaceId === own;
  const familyId = type === 'expense' && isOwnMoney && families.some(item => item.id === whom) ? whom : undefined;
  const categorySpace = isSplit ? own : (from?.spaceId ?? own);
  const categories = useCategories(categorySpace);
  const addCategory = useAddCategory(categorySpace);
  const text = useSettled(description.trim());
  const suggested = useSuggestedCategory(
    categorySpace,
    type === 'income' ? 'income' : 'expense',
    type === 'transfer' ? '' : text
  );
  // Only until the person chooses, and only one that is on the list.
  const offered = type === 'transfer' ? undefined : categories.data?.[type];
  const suggestion = offered?.find(name => name === suggested.data?.category);
  const category = chosenCategory || suggestion || '';
  const parts = useParts(null);
  // Shared expenses and other currencies have one category.
  const canDivide = type !== 'transfer' && !isSplit && !familyId && !from?.foreign;
  const isDivided = canDivide && parts.rows !== null;
  const amount = parseMoney(amountText, moneyOf(from).decimals) ?? 0;
  const foreign = useForeign({ type, from, to: type === 'transfer' ? to : undefined, amount });
  const paidByMe = !isSplit || paidBy === 'me';
  const busy = add.isPending || split.isPending;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    if (amount <= 0) return setProblem('Enter an amount above zero, such as 450 or 1,250.50.');
    const divided = isDivided ? parts.read(amount) : undefined;
    if (typeof divided === 'string') return setProblem(divided);
    if (type !== 'transfer' && !category && !divided) return setProblem('Choose a category.');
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
    const more = foreign.read();
    if (typeof more === 'string') return setProblem(more);
    setProblem(undefined);
    add.mutate(
      {
        ...more,
        type,
        accountId: from.id,
        amount,
        date: day,
        description,
        ...(type === 'transfer' ? { toAccountId: to!.id } : divided ? { parts: divided } : { category }),
        ...(familyId && { familyId }),
      },
      { onSuccess: onDone }
    );
  };

  const changeType = (next: EntryType) => {
    setType(next);
    setCategory('');
    parts.setRows(null);
  };
  // Someone else can pay for a split, so that works without an account. Everything else needs one.
  const needsAccount = accounts.data !== undefined && !isSplit && editable.length === 0;
  const crosses = type === 'transfer' && from && to && from.spaceId !== to.spaceId;
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="flex flex-col items-center gap-1">
        <PillTabs label="Type" value={type} options={TYPES} onChange={changeType} />
        <BigAmount value={amountText} onChange={setAmountText} currency={moneyOf(from).currency} />
        <LineInput name="description" hint={HINTS[type]} value={description} onChange={setDescription} />
        {type === 'expense' && !from?.foreign && (
          <ReceiptButton
            receipt={receipt}
            onRead={read => {
              if (read.amount) setAmountText(read.amount);
              if (read.shop) setDescription(read.shop);
              if (read.date) setDay(read.date);
              setReceipt(read);
            }}
          />
        )}
      </div>
      {isDivided && (
        <PartsEditor
          parts={parts}
          names={categories.data?.[type as 'expense' | 'income'] ?? []}
          amount={amount}
          onStop={() => parts.setRows(null)}
        />
      )}
      {type !== 'transfer' && !isDivided && (
        <CategoryChips
          names={categories.data?.[type]}
          value={category}
          hint={!chosenCategory && suggestion ? 'Suggested. Tap another one if it does not fit.' : undefined}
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
      {type === 'expense' && (features.splitting || families.length > 0) && (
        <fieldset>
          <legend className="mb-1.5 font-semibold">Who is it for?</legend>
          <div className="flex flex-wrap gap-2">
            <Chip type="radio" name="for" checked={!isSplit && !familyId} onChange={() => setWhom('me')}>
              <IconTile icon={UserRound} tint={0} small />
              {isOwnMoney || !from ? 'Just me' : from.spaceName}
            </Chip>
            {features.splitting && (
              <Chip type="radio" name="for" checked={isSplit} onChange={() => setWhom('split')}>
                <IconTile icon={Split} tint={0} small />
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
                  <IconTile icon={House} tint={0} small />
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
      {foreign.fields}
      {needsAccount && (
        <p role="status" className="rounded-control bg-hover px-3 py-2">
          Add a bank account, card or cash first, so this has a place.{' '}
          <Link to="/accounts" onClick={onDone} className="font-semibold text-accent underline underline-offset-4">
            Go to Accounts
          </Link>
        </p>
      )}
      <Problem error={problem ?? accounts.error ?? categories.error ?? addCategory.error ?? add.error ?? split.error} />
      <Button type="submit" look="main" disabled={busy || !accounts.data || needsAccount} className="h-11">
        {busy ? 'Saving…' : isSplit ? 'Save and split' : 'Save'}
      </Button>
    </form>
  );
}
