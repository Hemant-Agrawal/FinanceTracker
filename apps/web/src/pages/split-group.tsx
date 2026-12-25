import type { Debt, SharedEntry, SplitGroupDetail, SplitPerson } from '@financetracker/contract';
import { ArrowLeft, Plus, Receipt } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import {
  useAddPerson,
  useChangeMember,
  useCurrentUser,
  useDeleteGroup,
  useForgetMoney,
  useGroup,
  useInvite,
  useRecordMoney,
  useRemovePerson,
  useSetSharedDeleted,
  useShared,
} from '@/data/api';
import { formatDay, formatFullDay } from '@/lib/date';
import { NotFoundPage } from '@/pages/not-found';
import { SharedLink } from '@/pages/shared-link';
import { ExpenseForm, OwnAccountField, PaymentForm } from '@/pages/split-forms';
import { Standing } from '@/pages/splitting';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Field, Problem } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';

const PER_PAGE = 25;

type Open = { form: 'expense' } | { form: 'payment'; start?: Debt } | { entryId: string } | { form: 'people' };

export function SplitGroupPage() {
  const { id = '' } = useParams();
  const { features } = useCurrentUser();
  const group = useGroup(id);
  const [pages, setPages] = useState(1);
  const shared = useShared(id, pages * PER_PAGE);
  const [open, setOpen] = useState<Open>();
  const [deleted, setDeleted] = useState<SharedEntry>();
  const change = useSetSharedDeleted();
  if (!features.splitting) return <NotFoundPage />;

  const back = (
    <Link to="/splitting" className="inline-flex min-h-7 items-center gap-1 text-muted hover:text-ink">
      <ArrowLeft size={14} aria-hidden="true" />
      Splitting
    </Link>
  );
  if (!group.data) {
    return (
      <div className="flex max-w-6xl flex-col gap-3">
        {back}
        <Problem error={group.error} />
        {!group.error && <div aria-busy="true" aria-label="Loading" className="skeleton h-40 rounded-card" />}
      </div>
    );
  }

  const data = group.data;
  const nameOf = (personId: string) =>
    personId === data.me ? 'You' : (data.people.find(person => person.id === personId)?.name ?? 'Someone');
  const mine = data.people.find(person => person.id === data.me);
  const entry = open && 'entryId' in open ? shared.data?.rows.find(item => item.id === open.entryId) : undefined;
  const todo = shared.data?.rows.filter(item => item.money === 'todo') ?? [];
  const close = () => setOpen(undefined);

  return (
    <div className="max-w-6xl pb-4">
      {back}
      <div className="flex min-h-(--control-h) flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h1 className="min-w-0 truncate text-title font-bold">{data.name}</h1>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setOpen({ form: 'people' })}>People</Button>
          {data.canEdit && (
            <>
              <Button disabled={data.people.length < 2} onClick={() => setOpen({ form: 'payment' })}>
                Settle up
              </Button>
              <Button look="main" onClick={() => setOpen({ form: 'expense' })}>
                <Plus size={16} />
                Add expense
              </Button>
            </>
          )}
        </div>
      </div>
      {deleted && (
        <p role="status" className="mt-2 text-muted">
          Deleted {deleted.description}.{' '}
          <button
            className="font-semibold text-accent underline underline-offset-4"
            disabled={change.isPending}
            onClick={() =>
              change.mutate({ id: deleted.id, deleted: false }, { onSuccess: () => setDeleted(undefined) })
            }
          >
            Undo
          </button>
        </p>
      )}
      <div className="mt-3 flex flex-col gap-3">
        <Problem error={group.error ?? shared.error ?? change.error} />
        <Section title="Who owes whom" action={mine && <Standing balance={mine.balance} />}>
          {data.debts.length === 0 ? (
            <p className="px-4 py-3 text-muted">Everyone is settled.</p>
          ) : (
            data.debts.map(debt => (
              <div key={`${debt.from}${debt.to}`} className="flex items-center gap-3 px-4 py-2">
                <p className="min-w-0 flex-1">
                  <strong>{nameOf(debt.from)}</strong> {debt.from === data.me ? 'pay' : 'pays'}{' '}
                  <strong>{debt.to === data.me ? 'you' : nameOf(debt.to)}</strong>
                </p>
                <Amount value={debt.amount} className="font-semibold" />
                {data.canEdit && (
                  <Button
                    small
                    aria-label={`Note payment from ${nameOf(debt.from)} to ${nameOf(debt.to)}`}
                    onClick={() => setOpen({ form: 'payment', start: debt })}
                  >
                    Paid
                  </Button>
                )}
              </div>
            ))
          )}
        </Section>
        {todo.length > 0 && (
          <Section title="Not in your accounts yet">
            <p className="px-4 py-2 text-small text-muted">
              Say which account this money left or reached, so your own balances are right. Only you see it.
            </p>
            {todo.map(item => (
              <div key={item.id} className="flex items-center gap-3 px-4 py-2">
                <p className="min-w-0 flex-1 truncate">
                  {item.kind === 'payment' ? describePayment(item, nameOf) : `You paid for ${item.description}`}
                </p>
                <Amount value={item.amount} className="font-semibold" />
                <Button
                  small
                  aria-label={`Choose account for ${item.description}`}
                  onClick={() => setOpen({ entryId: item.id })}
                >
                  Choose account
                </Button>
              </div>
            ))}
          </Section>
        )}
        {shared.data?.total === 0 && (
          <div className="rounded-card border border-line bg-surface">
            <Message icon={Receipt} title="No expenses yet">
              {data.people.length < 2
                ? 'Add the others under People first, then the first expense.'
                : 'Add what someone paid for the others. Everyone’s share goes to their own spending.'}
            </Message>
          </div>
        )}
        {shared.data && shared.data.total > 0 && (
          <Section title="Expenses and payments">
            {shared.data.rows.map(item => (
              <EntryRow
                key={item.id}
                item={item}
                me={data.me}
                nameOf={nameOf}
                onOpen={() => setOpen({ entryId: item.id })}
              />
            ))}
          </Section>
        )}
        {shared.data && shared.data.rows.length < shared.data.total && (
          <Button className="self-start" disabled={shared.isPlaceholderData} onClick={() => setPages(pages + 1)}>
            Load more
          </Button>
        )}
      </div>
      <Dialog
        title={open && 'form' in open && open.form === 'expense' ? 'Add expense' : 'Settle up'}
        open={open !== undefined && 'form' in open && open.form !== 'people'}
        onOpenChange={next => !next && close()}
      >
        {open && 'form' in open && open.form === 'expense' && <ExpenseForm group={data} onDone={close} />}
        {open && 'form' in open && open.form === 'payment' && (
          <PaymentForm group={data} start={open.start} onDone={close} />
        )}
      </Dialog>
      <Dialog
        title={`People in ${data.name}`}
        open={open !== undefined && 'form' in open && open.form === 'people'}
        onOpenChange={next => !next && close()}
      >
        <People group={data} />
      </Dialog>
      <Dialog title={entry?.description ?? ''} open={entry !== undefined} onOpenChange={next => !next && close()}>
        {entry && (
          <EntryDetail
            // Starts fresh for each one, never in the change form of another.
            key={entry.id}
            entry={entry}
            group={data}
            nameOf={nameOf}
            onDeleted={() => {
              setDeleted(entry);
              close();
            }}
          />
        )}
      </Dialog>
    </div>
  );
}

function describePayment(item: SharedEntry, nameOf: (id: string) => string): string {
  const to = nameOf(item.shares[0]?.personId ?? '');
  return `${nameOf(item.paidById)} paid ${to === 'You' ? 'you' : to}`;
}

interface EntryRowProps {
  item: SharedEntry;
  me: string | null;
  nameOf: (id: string) => string;
  onOpen: () => void;
}

function EntryRow({ item, me, nameOf, onOpen }: EntryRowProps) {
  const own = item.shares.find(share => share.personId === me)?.amount ?? 0;
  const isPayment = item.kind === 'payment';
  return (
    <button onClick={onOpen} className="flex w-full items-center gap-4 px-4 py-2 text-left hover:bg-hover">
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">
          {isPayment ? describePayment(item, nameOf) : item.description}
        </span>
        <span className="block text-small text-muted">
          {formatDay(item.date)}
          {!isPayment && `, paid by ${item.paidById === me ? 'you' : nameOf(item.paidById)}`}
        </span>
      </span>
      <span className="shrink-0 text-right">
        <Amount value={item.amount} className="block font-semibold" />
        {!isPayment && (
          <span className="block text-small text-muted">
            {own > 0 ? (
              <>
                your share <Amount value={own} />
              </>
            ) : (
              'not for you'
            )}
          </span>
        )}
      </span>
    </button>
  );
}

interface EntryDetailProps {
  entry: SharedEntry;
  group: SplitGroupDetail;
  nameOf: (id: string) => string;
  onDeleted: () => void;
}

function EntryDetail({ entry, group, nameOf, onDeleted }: EntryDetailProps) {
  const [changing, setChanging] = useState(false);
  const remove = useSetSharedDeleted();
  if (changing) {
    const Form = entry.kind === 'expense' ? ExpenseForm : PaymentForm;
    return <Form group={group} entry={entry} onDone={() => setChanging(false)} />;
  }
  return (
    <div className="flex flex-col gap-3">
      <Amount value={entry.amount} className="text-title font-semibold" />
      <dl className="divide-y divide-line">
        <Line label="Date">{formatFullDay(entry.date)}</Line>
        <Line label="Paid by">{nameOf(entry.paidById)}</Line>
        {entry.category && <Line label="Category">{entry.category}</Line>}
        <Line label="Added by">{entry.addedBy}</Line>
      </dl>
      <div>
        <h3 className="font-semibold">{entry.kind === 'payment' ? 'Received by' : 'Shares'}</h3>
        <dl className="divide-y divide-line">
          {entry.shares.map(share => (
            <Line key={share.personId} label={nameOf(share.personId)}>
              <Amount value={share.amount} />
            </Line>
          ))}
        </dl>
      </div>
      {entry.money !== 'none' && <OwnMoney entry={entry} groupName={group.name} />}
      <Problem error={remove.error} />
      {group.canEdit && (
        <div className="flex gap-2">
          <Button onClick={() => setChanging(true)}>Change</Button>
          <Button
            className="text-loss"
            disabled={remove.isPending}
            onClick={() => remove.mutate({ id: entry.id, deleted: true }, { onSuccess: onDeleted })}
          >
            Delete
          </Button>
        </div>
      )}
    </div>
  );
}

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}

function OwnMoney({ entry, groupName }: { entry: SharedEntry; groupName: string }) {
  const record = useRecordMoney(entry.id);
  const forget = useForgetMoney(entry.id);
  const [problem, setProblem] = useState<string>();
  if (entry.money === 'done') {
    return (
      <div className="flex items-center justify-between gap-3 rounded-control bg-hover px-3 py-2">
        <p>Your own account is up to date with this.</p>
        <Button small disabled={forget.isPending} onClick={() => forget.mutate(undefined)}>
          Undo
        </Button>
      </div>
    );
  }
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const accountId = String(new FormData(event.currentTarget).get('account') ?? '');
    if (!accountId) return setProblem('Choose an account.');
    setProblem(undefined);
    record.mutate(accountId);
  };
  return (
    <form onSubmit={submit} className="flex flex-col items-start gap-3 rounded-control bg-hover p-3">
      <div className="w-full">
        <OwnAccountField label="Which of your accounts was it?" hint="Only you see this." />
      </div>
      <Problem error={problem ?? record.error ?? forget.error} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" look="main" disabled={record.isPending}>
          Save
        </Button>
        <Button disabled={record.isPending} onClick={() => record.mutate(null)}>
          Already in my accounts
        </Button>
      </div>
      <p className="text-small text-muted">
        If it came with a bank statement, change that transaction to Moved, with “Splitting: {groupName}” as the other
        account. As spending or income, it would count twice.
      </p>
    </form>
  );
}

function People({ group }: { group: SplitGroupDetail }) {
  const me = useCurrentUser();
  const navigate = useNavigate();
  const add = useAddPerson(group.id);
  const remove = useRemovePerson(group.id);
  const member = useChangeMember(group.id);
  const invite = useInvite();
  const removeGroup = useDeleteGroup();
  const isOwner = group.role === 'owner';
  const isGroup = group.kind === 'group';

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    add.mutate(String(new FormData(form).get('name')), { onSuccess: () => form.reset() });
  };
  const drop = (person: SplitPerson) => {
    if (!person.userId) return remove.mutate(person.id);
    const question = person.id === group.me ? `Leave ${group.name}?` : `Remove ${person.name} from ${group.name}?`;
    if (!window.confirm(question)) return;
    const leaving = person.id === group.me;
    member.mutate({ userId: person.userId, role: null }, { onSuccess: () => leaving && void navigate('/splitting') });
  };
  const label = (person: SplitPerson) => {
    if (person.isMember) return 'Has a login';
    return person.userId ? 'Left' : 'No login';
  };

  return (
    <div className="flex flex-col gap-4">
      <ul className="divide-y divide-line">
        {group.people.map(person => (
          <li key={person.id} className="flex items-center gap-2 py-2">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">
                {person.name}
                {person.id === group.me && ' (you)'}
              </span>
              <span className="block text-small text-muted">{label(person)}</span>
            </span>
            {isOwner && !person.userId && (
              <Button
                small
                disabled={invite.isPending}
                aria-label={`Invite ${person.name}`}
                onClick={() =>
                  invite.mutate({ spaceId: group.id, role: isGroup ? 'editor' : 'viewer', personId: person.id })
                }
              >
                Invite
              </Button>
            )}
            {/* Members of a family are managed under Settings, where their money access is explained. */}
            {((!person.userId && group.canEdit) ||
              (isGroup && person.isMember && (isOwner || person.id === group.me))) && (
              <Button
                small
                disabled={remove.isPending || member.isPending}
                aria-label={person.id === group.me ? undefined : `Remove ${person.name}`}
                onClick={() => drop(person)}
              >
                {person.id === group.me ? 'Leave' : 'Remove'}
              </Button>
            )}
          </li>
        ))}
      </ul>
      <Problem error={remove.error ?? member.error ?? invite.error} />
      {invite.data && (
        <div>
          <SharedLink link={invite.data} />
          <p className="mt-1 text-small text-muted">
            Whoever opens it takes over that name and its history.
            {!isGroup && ' They also see every account in this family space.'}
            {me.role !== 'admin' && ' It works for people who already have a login here.'}
          </p>
        </div>
      )}
      {group.canEdit && (
        <form onSubmit={submit} className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <Field label="Add a friend by name" name="name" required maxLength={80} autoComplete="off" />
          </div>
          <Button type="submit" disabled={add.isPending}>
            Add
          </Button>
        </form>
      )}
      <Problem error={add.error ?? removeGroup.error} />
      {isOwner && isGroup && (
        <div className="border-t border-line pt-4">
          <Button
            className="text-loss"
            disabled={removeGroup.isPending}
            onClick={() => {
              if (window.confirm(`Delete ${group.name} for everyone? This cannot be undone.`)) {
                removeGroup.mutate(group.id, { onSuccess: () => void navigate('/splitting') });
              }
            }}
          >
            Delete group
          </Button>
          <p className="mt-1 text-small text-muted">
            Possible once everyone is settled. What is in people’s own accounts stays there.
          </p>
        </div>
      )}
    </div>
  );
}
