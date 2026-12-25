import type { Bill, BillKind, Frequency } from '@financetracker/contract';
import { CalendarClock, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  useAccounts,
  useBills,
  useCategories,
  useCurrentUser,
  useMembers,
  useRemoveBill,
  useSaveBill,
  useSkipPayment,
  useUndoBill,
  type BillUndo,
} from '@/data/api';
import { useChosenSpace } from '@/data/space';
import { formatFullDay, today } from '@/lib/date';
import { formatMoney, parseMoney } from '@/lib/money';
import { DueText, PayDialog } from '@/pages/bill-parts';
import { NotFoundPage } from '@/pages/not-found';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Field, Problem, SelectField } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';

const KINDS: Record<BillKind, string> = {
  bill: 'Bill',
  sip: 'SIP',
  emi: 'EMI',
  card: 'Card payment',
  subscription: 'Subscription',
  insurance: 'Insurance',
};

const FREQUENCIES: Record<Frequency, string> = {
  monthly: 'Every month',
  weekly: 'Every week',
  quarterly: 'Every 3 months',
  half_yearly: 'Every 6 months',
  yearly: 'Every year',
  once: 'Only once',
};

const REMIND_DAYS = [0, 1, 2, 3, 5, 7, 14, 30];

export function BillsPage() {
  const { features, spaces } = useCurrentUser();
  const space = useChosenSpace();
  const { data, error } = useBills(space);
  const undo = useUndoBill();
  const [form, setForm] = useState<{ bill?: Bill }>();
  const [opened, setOpened] = useState<string>();
  const [paying, setPaying] = useState<string>();
  const [done, setDone] = useState<{ text: string; undo: BillUndo }>();
  if (!features.bills) return <NotFoundPage />;

  const canAdd = spaces.some(item => item.role !== 'viewer' && (space === 'all' || item.id === space));
  const open = data?.filter(bill => bill.nextDue !== null) ?? [];
  const ended = data?.filter(bill => bill.nextDue === null) ?? [];
  const rows = (bills: Bill[]) =>
    bills.map(bill => (
      <BillRow key={bill.id} bill={bill} onOpen={() => setOpened(bill.id)} onPay={() => setPaying(bill.id)} />
    ));

  return (
    <div className="max-w-6xl pb-4">
      <div className="flex min-h-(--control-h) items-center justify-between gap-3">
        <h1 className="text-title font-bold">Bills and SIPs</h1>
        {canAdd && (
          <Button look="main" onClick={() => setForm({})}>
            <Plus size={16} />
            Add payment
          </Button>
        )}
      </div>
      <p role="status" className="flex min-h-7 items-center gap-2 text-muted">
        {done ? (
          <>
            {done.text}
            <button
              className="font-semibold text-accent underline underline-offset-4"
              disabled={undo.isPending}
              onClick={() => undo.mutate(done.undo, { onSuccess: () => setDone(undefined) })}
            >
              Undo
            </button>
          </>
        ) : (
          'Everything that repeats, with a reminder before it is due.'
        )}
      </p>
      <Problem error={error ?? undo.error} />
      <div className="mt-2 flex flex-col gap-3">
        {!data && !error && <div aria-busy="true" aria-label="Loading" className="skeleton h-40 rounded-card" />}
        {data?.length === 0 && (
          <div className="rounded-card border border-line bg-surface">
            <Message icon={CalendarClock} title="Nothing here yet">
              {canAdd
                ? 'Add rent, electricity, a SIP or an EMI. You get a reminder before each payment.'
                : 'An owner or editor can add payments to this space.'}
            </Message>
          </div>
        )}
        {open.length > 0 && <Section title="Coming up">{rows(open)}</Section>}
        {ended.length > 0 && <Section title="Ended">{rows(ended)}</Section>}
      </div>

      <PayDialog
        billId={paying}
        onClose={() => setPaying(undefined)}
        onPaid={(bill, dueDate) => setDone({ text: `Marked ${bill.name} as paid.`, undo: { id: bill.id, dueDate } })}
      />
      <DetailsDialog
        bill={data?.find(bill => bill.id === opened)}
        onClose={() => setOpened(undefined)}
        onEdit={bill => {
          setOpened(undefined);
          setForm({ bill });
        }}
        onDone={result => {
          setOpened(undefined);
          setDone(result);
        }}
      />
      <Dialog
        title={form?.bill ? `Change ${form.bill.name}` : 'Add payment'}
        open={form !== undefined}
        onOpenChange={() => setForm(undefined)}
      >
        <BillForm bill={form?.bill} onDone={() => setForm(undefined)} />
      </Dialog>
    </div>
  );
}

const isTransfer = (kind: BillKind) => kind === 'sip' || kind === 'card';
const route = (bill: Bill) =>
  isTransfer(bill.kind) ? `${bill.account} to ${bill.target}` : `${bill.target}, ${bill.account}`;

function BillRow({ bill, onOpen, onPay }: { bill: Bill; onOpen: () => void; onPay: () => void }) {
  return (
    <div className="flex items-center gap-3 px-4 py-2">
      <button className="min-w-0 flex-1 text-left" onClick={onOpen}>
        <span className="block truncate font-semibold hover:underline">{bill.name}</span>
        <span className="block truncate text-small text-muted">
          {bill.nextDue ? <DueText dueDate={bill.nextDue} /> : 'Ended'}
          <span className="max-md:hidden">
            , {FREQUENCIES[bill.frequency].toLowerCase()}, {route(bill)}
          </span>
        </span>
      </button>
      <Amount value={bill.amount} className="font-semibold" />
      {bill.canEdit && bill.nextDue && (
        <Button small onClick={onPay} aria-label={`Mark ${bill.name} as paid`}>
          Mark paid
        </Button>
      )}
    </div>
  );
}

interface DetailsDialogProps {
  bill: Bill | undefined;
  onClose: () => void;
  onEdit: (bill: Bill) => void;
  onDone: (result: { text: string; undo: BillUndo } | undefined) => void;
}

function DetailsDialog({ bill, ...props }: DetailsDialogProps) {
  if (!bill) return null;
  return (
    <Dialog title={bill.name} open onOpenChange={props.onClose}>
      <Details key={bill.id} bill={bill} {...props} />
    </Dialog>
  );
}

function Details({ bill, onEdit, onDone }: Omit<DetailsDialogProps, 'bill'> & { bill: Bill }) {
  const skip = useSkipPayment(bill.id);
  const remove = useRemoveBill();
  const undo = useUndoBill();
  const busy = skip.isPending || remove.isPending || undo.isPending;
  const { nextDue, last } = bill;
  const facts = [
    ['Kind', KINDS[bill.kind]],
    ['Next payment', nextDue ? formatFullDay(nextDue) : 'Ended'],
    ['Repeats', FREQUENCIES[bill.frequency]],
    ...(bill.endDate ? [['Until', formatFullDay(bill.endDate)]] : []),
    ['From', bill.account],
    [isTransfer(bill.kind) ? 'To' : 'Category', bill.target],
    ['Space', bill.spaceName],
    ['Reminds', bill.responsible ?? 'Every owner of the space'],
    ...(last ? [[last.status === 'paid' ? 'Last paid for' : 'Last skipped', formatFullDay(last.dueDate)]] : []),
  ];
  return (
    <>
      <p className="text-title font-semibold">
        <Amount value={bill.amount} />
      </p>
      <dl className="mt-3 divide-y divide-line">
        {facts.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-2">
            <dt className="text-muted">{label}</dt>
            <dd className="text-right font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      <Problem error={skip.error ?? remove.error ?? undo.error} />
      {bill.canEdit && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => onEdit(bill)}>
            Change
          </Button>
          {nextDue && (
            <Button
              disabled={busy}
              onClick={() =>
                skip.mutate(nextDue, {
                  onSuccess: () =>
                    onDone({
                      text: `Skipped ${bill.name} for ${formatFullDay(nextDue)}.`,
                      undo: { id: bill.id, dueDate: nextDue },
                    }),
                })
              }
            >
              Skip next
            </Button>
          )}
          {last && (
            <Button
              disabled={busy}
              onClick={() =>
                undo.mutate({ id: bill.id, dueDate: last.dueDate }, { onSuccess: () => onDone(undefined) })
              }
            >
              Undo last
            </Button>
          )}
          <Button
            className="text-loss"
            disabled={busy}
            onClick={() =>
              remove.mutate(bill.id, {
                onSuccess: () => onDone({ text: `Removed ${bill.name}.`, undo: { id: bill.id, removed: true } }),
              })
            }
          >
            Remove
          </Button>
        </div>
      )}
    </>
  );
}

function BillForm({ bill, onDone }: { bill?: Bill; onDone: () => void }) {
  const me = useCurrentUser();
  const chosen = useChosenSpace();
  const accounts = useAccounts('all');
  const save = useSaveBill(bill?.id);
  const [kind, setKind] = useState<BillKind>(bill?.kind ?? 'bill');
  const [accountId, setAccountId] = useState(bill?.accountId);
  const [frequency, setFrequency] = useState<Frequency>(bill?.frequency ?? 'monthly');
  const [problem, setProblem] = useState<string>();

  // An existing bill stays in its space.
  const payable = accounts.data?.filter(item => item.canEdit && (!bill || item.spaceId === bill.spaceId)) ?? [];
  const account =
    payable.find(item => item.id === accountId) ?? payable.find(item => item.spaceId === chosen) ?? payable[0];
  const into = kind === 'sip' ? 'investment' : 'card';
  const targets = payable.filter(
    item => item.spaceId === account?.spaceId && item.kind === into && item.id !== account.id
  );
  const categories = useCategories(account?.spaceId);
  const members = useMembers(account?.spaceId);
  const severalSpaces = new Set(payable.map(item => item.spaceId)).size > 1;

  if (!accounts.data) return <div aria-busy="true" aria-label="Loading" className="skeleton h-60" />;
  if (payable.length === 0) {
    return <p className="text-muted">Add an account first. Every payment is made from one.</p>;
  }
  // The form stays in place while these load for another space, so nothing typed is lost.
  const ready = categories.data !== undefined && members.data !== undefined;
  const people = members.data ?? [];

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? '');
    const amount = parseMoney(text('amount'));
    if (!amount || amount < 0) return setProblem('Enter an amount above zero, such as 450 or 1,250.50.');
    if (!account || !ready) return;
    setProblem(undefined);
    save.mutate(
      {
        name: text('name'),
        kind,
        amount,
        accountId: account.id,
        ...(isTransfer(kind) ? { toAccountId: text('target') } : { category: text('category') }),
        frequency,
        nextDue: text('nextDue'),
        endDate: text('endDate') || null,
        remindDaysBefore: Number(text('remind')),
        responsibleId: people.length === 1 ? me.id : text('responsible') || null,
      },
      { onSuccess: onDone }
    );
  };

  const noTarget = isTransfer(kind) && targets.length === 0;
  const targetLabel = kind === 'sip' ? 'Investment account' : 'Credit card';
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <SelectField label="Kind" value={kind} onChange={event => setKind(event.target.value as BillKind)}>
        {Object.entries(KINDS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </SelectField>
      <Field
        label="Name"
        name="name"
        required
        maxLength={100}
        autoComplete="off"
        defaultValue={bill?.name}
        placeholder="Rent"
      />
      <Field
        label="Usual amount in rupees"
        name="amount"
        inputMode="decimal"
        required
        autoComplete="off"
        defaultValue={bill && formatMoney(bill.amount).slice(1)}
        hint="You can enter the real amount each time you pay."
      />
      <SelectField label="Paid from" value={account?.id} onChange={event => setAccountId(event.target.value)}>
        {payable.map(item => (
          <option key={item.id} value={item.id}>
            {severalSpaces ? `${item.name} (${item.spaceName})` : item.name}
          </option>
        ))}
      </SelectField>
      {isTransfer(kind) ? (
        <SelectField
          key={`${kind}${account?.spaceId}`}
          label={targetLabel}
          name="target"
          required
          disabled={noTarget}
          defaultValue={bill?.targetId}
          hint={
            noTarget && `Add ${kind === 'sip' ? 'an investment account' : 'a credit card'} to the same space first.`
          }
        >
          {targets.map(item => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </SelectField>
      ) : (
        <SelectField
          key={`${account?.spaceId}${ready}`}
          label="Category"
          name="category"
          required
          defaultValue={bill && !isTransfer(bill.kind) ? bill.target : ''}
        >
          <option value="" disabled>
            Choose one
          </option>
          {categories.data?.expense.map(name => (
            <option key={name}>{name}</option>
          ))}
        </SelectField>
      )}
      <div className="grid grid-cols-2 gap-3">
        <SelectField
          label="Repeats"
          value={frequency}
          onChange={event => setFrequency(event.target.value as Frequency)}
        >
          {Object.entries(FREQUENCIES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
        <Field label="Next payment" name="nextDue" type="date" required defaultValue={bill?.nextDue ?? today()} />
        {frequency !== 'once' && (
          <Field label="Until (optional)" name="endDate" type="date" defaultValue={bill?.endDate ?? undefined} />
        )}
        <SelectField label="Remind me" name="remind" defaultValue={bill?.remindDaysBefore ?? 3}>
          {REMIND_DAYS.map(days => (
            <option key={days} value={days}>
              {days === 0 ? 'On the day only' : days === 1 ? '1 day before' : `${days} days before`}
            </option>
          ))}
        </SelectField>
      </div>
      {people.length > 1 && (
        <SelectField
          key={`who${account?.spaceId}`}
          label="Who gets the reminders"
          name="responsible"
          defaultValue={bill ? (bill.responsibleId ?? '') : me.id}
        >
          {people.map(member => (
            <option key={member.userId} value={member.userId}>
              {member.name}
            </option>
          ))}
          <option value="">Every owner of the space</option>
        </SelectField>
      )}
      <Problem error={problem ?? save.error} />
      <Button type="submit" look="main" disabled={save.isPending || !ready || noTarget}>
        {bill ? 'Save changes' : 'Add payment'}
      </Button>
    </form>
  );
}
