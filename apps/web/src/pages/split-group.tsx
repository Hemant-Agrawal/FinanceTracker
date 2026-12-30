import { Split } from '@/ui/page';
import type { Debt, SharedEntry, SplitGroupDetail, SplitPerson } from '@richebutler/contract';
import { ArrowLeft, CircleHelp, HandCoins, Plus, Receipt } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  useAddPerson,
  useChangeMember,
  useCurrentUser,
  useDeleteGroup,
  useForgetMoney,
  useGroup,
  useGroups,
  useInvite,
  useInviteContact,
  useMoneyMatches,
  useRecordMoney,
  useRemovePerson,
  useSetSharedDeleted,
  useShared,
} from '@/data/api';
import { useAdd } from '@/layout/add';
import { formatDay, formatFullDay, formatMonth } from '@/lib/date';
import { useNamed } from '@/lib/use-named';
import { NotFoundPage } from '@/pages/not-found';
import { SharedLink } from '@/pages/shared-link';
import { ExpenseForm, OwnAccountField, PaymentForm } from '@/pages/split-forms';
import { GroupTile, useKnownPeople } from '@/pages/split-with';
import { Amount, RollingAmount } from '@/ui/amount';
import { Avatar, AvatarStack } from '@/ui/avatar';
import { BalanceBars } from '@/ui/balance-bars';
import { Button } from '@/ui/button';
import { Section } from '@/ui/section';
import { CategoryIcon } from '@/ui/category-icon';
import { Dialog } from '@/ui/dialog';
import { Field, Problem } from '@/ui/field';
import { Message } from '@/ui/message';
import { rich, t } from '@/lib/i18n';
import { categoryTitle } from '@/lib/wording';

const PER_PAGE = 25;

type Open = { form: 'payment'; start?: Debt } | { entryId: string } | { form: 'people' };

export function SplitGroupPage() {
  const groups = useGroups();
  const id = useNamed(groups.data);
  if (id === null) return <NotFoundPage />;
  if (!id) return groups.error ? <Problem error={groups.error} /> : null;
  return <OneGroup key={id} id={id} />;
}

function OneGroup({ id }: { id: string }) {
  const { features } = useCurrentUser();
  const group = useGroup(id);
  const add = useAdd();
  const [pages, setPages] = useState(1);
  const shared = useShared(id, pages * PER_PAGE);
  const [open, setOpen] = useState<Open>();
  const [deleted, setDeleted] = useState<SharedEntry>();
  const change = useSetSharedDeleted();
  if (!features.splitting) return <NotFoundPage />;

  const back = (
    <Link to="/splitting" className="inline-flex min-h-7 items-center gap-1 self-start text-muted hover:text-ink">
      <ArrowLeft size={14} aria-hidden="true" />
      {t('Splitting')}
    </Link>
  );
  if (!group.data) {
    return (
      <div className="page-wide flex flex-col gap-4">
        {back}
        <Problem error={group.error} />
        {!group.error && <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-40 rounded-card" />}
      </div>
    );
  }

  const data = group.data;
  const nameOf = (personId: string) =>
    personId === data.me ? t('You') : (data.people.find(person => person.id === personId)?.name ?? t('Someone'));
  const mine = data.people.find(person => person.id === data.me)?.balance ?? 0;
  const entry = open && 'entryId' in open ? shared.data?.rows.find(item => item.id === open.entryId) : undefined;
  const todo = shared.data?.rows.filter(item => item.money === 'todo') ?? [];
  const months = Map.groupBy(shared.data?.rows ?? [], item => item.date.slice(0, 7));
  const close = () => setOpen(undefined);
  const isAlone = data.people.length < 2;

  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      {back}
      <Split
        side={
          <>
            <section aria-label={data.name} className="rounded-card border border-line bg-surface p-5">
              <div className="flex items-center gap-3">
                <GroupTile name={data.name} />
                <h1 className="line-clamp-2 min-w-0 flex-1 text-title font-bold break-words">{data.name}</h1>
                <button
                  aria-label={t('People in {name}', { name: data.name })}
                  onClick={() => setOpen({ form: 'people' })}
                  className="flex items-center gap-2 rounded-full p-1.5 pr-3 font-semibold hover:bg-hover"
                >
                  <AvatarStack names={data.people.map(person => person.name)} />
                  {isAlone ? t('Add people') : data.people.length}
                </button>
              </div>
              <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-muted">
                    {mine === 0 ? t('Between you and the others') : mine > 0 ? t('You are owed') : t('You owe')}
                  </p>
                  {mine === 0 ? (
                    <p className="mt-1 text-[28px] leading-9 font-semibold">{t('All settled')}</p>
                  ) : (
                    <RollingAmount
                      value={Math.abs(mine)}
                      className={`mt-2 block text-hero font-semibold ${mine > 0 ? 'text-gain' : 'text-loss'}`}
                    />
                  )}
                </div>
                {data.canEdit && (
                  <div className="flex flex-wrap gap-2">
                    <Button disabled={isAlone} onClick={() => setOpen({ form: 'payment' })}>
                      <HandCoins size={16} />
                      {t('Settle up')}
                    </Button>
                    <Button look="main" disabled={isAlone} onClick={() => add({ split: { groupId: id } })}>
                      <Plus size={16} />
                      {t('Add expense')}
                    </Button>
                  </div>
                )}
              </div>
              {data.debts.length > 0 && (
                <ul className="mt-4 flex flex-col gap-1 border-t border-line pt-3">
                  {data.debts.map(debt => (
                    <li key={`${debt.from}${debt.to}`} className="flex items-center gap-2.5 py-1">
                      <Avatar name={data.people.find(person => person.id === debt.from)?.name ?? ''} size="small" />
                      <p className="min-w-0 flex-1">
                        {rich(
                          debt.from === data.me
                            ? 'You owe {to} {amount}'
                            : debt.to === data.me
                              ? '{from} owes you {amount}'
                              : '{from} owes {to} {amount}',
                          {
                            from: <strong>{nameOf(debt.from)}</strong>,
                            to: <strong>{nameOf(debt.to)}</strong>,
                            amount: (
                              <Amount
                                value={debt.amount}
                                className={`font-semibold ${debt.to === data.me ? 'text-gain' : debt.from === data.me ? 'text-loss' : ''}`}
                              />
                            ),
                          }
                        )}
                      </p>
                      {data.canEdit && (
                        <Button
                          small
                          aria-label={t('Note payment from {from} to {to}', {
                            from: nameOf(debt.from),
                            to: nameOf(debt.to),
                          })}
                          onClick={() => setOpen({ form: 'payment', start: debt })}
                        >
                          {t('Paid')}
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
            {data.people.some(person => person.balance !== 0) && (
              <Section title={t('Where everyone stands')}>
                <div className="p-4">
                  <BalanceBars
                    title={t('What each person gets or has to pay')}
                    pays={t('Has to pay')}
                    gets={t('Gets back')}
                    items={data.people
                      .filter(person => person.balance !== 0)
                      .map(person => ({ key: person.id, name: nameOf(person.id), value: person.balance }))}
                  />
                </div>
              </Section>
            )}
          </>
        }
      >
        {deleted && (
          <p role="status" className="text-muted">
            {rich('Deleted {description}. {button}', {
              description: deleted.description,
              button: (
                <button
                  className="font-semibold text-accent underline underline-offset-4"
                  disabled={change.isPending}
                  onClick={() =>
                    change.mutate({ id: deleted.id, deleted: false }, { onSuccess: () => setDeleted(undefined) })
                  }
                >
                  {t('Undo')}
                </button>
              ),
            })}
          </p>
        )}
        <Problem error={group.error ?? shared.error ?? change.error} />
        {todo.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 rounded-card border border-line bg-surface px-4 py-3">
            <CircleHelp size={18} aria-hidden="true" className="shrink-0 text-due" />
            <p className="min-w-0 flex-1 basis-60">
              {rich('Which account was it? {part}', {
                part: <span className="text-muted">{describeTodo(todo, data.me, nameOf)}</span>,
              })}
            </p>
            <Button small onClick={() => setOpen({ entryId: todo[0]!.id })}>
              {t('Choose account')}
            </Button>
          </div>
        )}
        {shared.data?.total === 0 && (
          <div className="rounded-card border border-line bg-surface">
            <Message icon={Receipt} title={t('No expenses yet')}>
              {isAlone
                ? t('Add the others first, then the first expense.')
                : t('Add what someone paid. Everyone’s share goes to their own spending.')}
            </Message>
          </div>
        )}
        {[...months].map(([month, items]) => (
          <section key={month} aria-label={formatMonth(month)}>
            <h2 className="px-1 pb-1.5 text-small font-semibold text-muted">{formatMonth(month)}</h2>
            <ul className="divide-y divide-line rounded-card border border-line bg-surface">
              {items.map(item => (
                <li key={item.id}>
                  <EntryRow item={item} me={data.me} nameOf={nameOf} onOpen={() => setOpen({ entryId: item.id })} />
                </li>
              ))}
            </ul>
          </section>
        ))}
        {shared.data && shared.data.rows.length < shared.data.total && (
          <Button className="self-start" disabled={shared.isPlaceholderData} onClick={() => setPages(pages + 1)}>
            {t('Load more')}
          </Button>
        )}
      </Split>
      <Dialog
        title={t('Settle up')}
        open={open !== undefined && 'form' in open && open.form === 'payment'}
        onOpenChange={next => !next && close()}
      >
        {open && 'form' in open && open.form === 'payment' && (
          <PaymentForm group={data} start={open.start} onDone={close} />
        )}
      </Dialog>
      <Dialog
        title={t('People in {name}', { name: data.name })}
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

function describeTodo(items: SharedEntry[], me: string | null, nameOf: (id: string) => string): string {
  const [first] = items;
  const text =
    first!.kind === 'payment'
      ? describePayment(first!, me, nameOf)
      : t('You paid for {description}', { description: first!.description });
  return items.length === 1 ? `${text}.` : t('{text}, and {count} more.', { text, count: items.length - 1 });
}

function describePayment({ paidById, shares }: SharedEntry, me: string | null, nameOf: (id: string) => string): string {
  const toId = shares[0]?.personId ?? '';
  const names = { from: nameOf(paidById), to: nameOf(toId) };
  if (paidById === me) return t('You paid {to}', names);
  return toId === me ? t('{from} paid you', names) : t('{from} paid {to}', names);
}

interface EntryRowProps {
  item: SharedEntry;
  me: string | null;
  nameOf: (id: string) => string;
  onOpen: () => void;
}

function EntryRow({ item, me, nameOf, onOpen }: EntryRowProps) {
  const [month, day] = formatDay(item.date).split(' ').reverse();
  const date = (
    <span className="w-8 shrink-0 text-center leading-tight text-muted">
      <span className="block text-[11px]">{month}</span>
      <span className="block text-section font-semibold">{day}</span>
    </span>
  );
  if (item.kind === 'payment') {
    return (
      <button onClick={onOpen} className="flex w-full items-center gap-3 px-4 py-2 text-left hover:bg-hover">
        {date}
        <span className="tint-1 inline-flex size-9 shrink-0 items-center justify-center rounded-control">
          <HandCoins size={18} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1 text-muted">
          {describePayment(item, me, nameOf)} <Amount value={item.amount} className="font-semibold text-ink" />
        </span>
      </button>
    );
  }
  const own = item.shares.find(share => share.personId === me)?.amount ?? 0;
  const paidByMe = item.paidById === me;
  // What this one expense changed between you and the others.
  const effect = (paidByMe ? item.amount : 0) - own;
  return (
    <button onClick={onOpen} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-hover">
      {date}
      <CategoryIcon name={item.category} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{item.description}</span>
        <span className="block text-small text-muted">
          {rich(paidByMe ? 'You paid {amount}' : '{name} paid {amount}', {
            name: nameOf(item.paidById),
            amount: <Amount value={item.amount} />,
          })}
        </span>
      </span>
      {effect === 0 ? (
        <span className="shrink-0 text-small text-muted">{own > 0 ? t('only yours') : t('not for you')}</span>
      ) : (
        <span className={`shrink-0 text-right ${effect > 0 ? 'text-gain' : 'text-loss'}`}>
          <span className="block text-small">{effect > 0 ? t('you lent') : t('you borrowed')}</span>
          <Amount value={effect} className="block font-semibold" />
        </span>
      )}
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
        <Line label={t('Date')}>{formatFullDay(entry.date)}</Line>
        <Line label={t('Paid by')}>{nameOf(entry.paidById)}</Line>
        {entry.category && <Line label={t('Category')}>{categoryTitle(entry.category)}</Line>}
        <Line label={t('Added by')}>{entry.addedBy}</Line>
      </dl>
      <div>
        <h3 className="font-semibold">{entry.kind === 'payment' ? t('Received by') : t('Shares')}</h3>
        <dl className="divide-y divide-line">
          {entry.shares.map(share => (
            <Line key={share.personId} label={nameOf(share.personId)}>
              <Amount value={share.amount} />
            </Line>
          ))}
        </dl>
      </div>
      {entry.money !== 'none' && <OwnMoney entry={entry} />}
      <Problem error={remove.error} />
      {group.canEdit && (
        <div className="flex gap-2">
          <Button onClick={() => setChanging(true)}>{t('Change')}</Button>
          <Button
            className="text-loss"
            disabled={remove.isPending}
            onClick={() => remove.mutate({ id: entry.id, deleted: true }, { onSuccess: onDeleted })}
          >
            {t('Delete')}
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

function OwnMoney({ entry }: { entry: SharedEntry }) {
  const record = useRecordMoney(entry.id);
  const forget = useForgetMoney(entry.id);
  const [problem, setProblem] = useState<string>();
  if (entry.money === 'done') {
    return (
      <div className="flex items-center justify-between gap-3 rounded-control bg-hover px-3 py-2">
        <p>{t('Your own account is up to date with this.')}</p>
        <Button small disabled={forget.isPending} onClick={() => forget.mutate(undefined)}>
          {t('Undo')}
        </Button>
      </div>
    );
  }
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const accountId = String(new FormData(event.currentTarget).get('account') ?? '');
    if (!accountId) return setProblem(t('Choose an account.'));
    setProblem(undefined);
    record.mutate({ accountId });
  };
  return (
    <form onSubmit={submit} className="flex flex-col items-start gap-3 rounded-control bg-hover p-3">
      <Matches
        entryId={entry.id}
        busy={record.isPending}
        onChoose={transactionId => record.mutate({ transactionId })}
      />
      <div className="w-full">
        <OwnAccountField label={t('Which of your accounts was it?')} hint={t('Only you see this.')} />
      </div>
      <Problem error={problem ?? record.error ?? forget.error} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" look="main" disabled={record.isPending}>
          {t('Save')}
        </Button>
        <Button disabled={record.isPending} onClick={() => record.mutate({ accountId: null })}>
          {t('Leave out')}
        </Button>
      </div>
      <p className="text-small text-muted">
        {t(
          'It comes with a bank statement? Import that first. Then the payment shows up here to choose, and is not counted twice.'
        )}
      </p>
    </form>
  );
}

/** Came in with a statement already? Then it only has to be recognised. */
function Matches({ entryId, busy, onChoose }: { entryId: string; busy: boolean; onChoose: (id: string) => void }) {
  const { data } = useMoneyMatches(entryId);
  if (!data?.length) return null;
  return (
    <div className="w-full">
      <h3 className="font-semibold">{t('Is it one of these?')}</h3>
      <ul className="divide-y divide-line">
        {data.map(item => (
          <li key={item.id} className="flex items-center gap-3 py-2">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{item.description}</span>
              <span className="block text-small text-muted">
                {formatDay(item.date)}, {item.account}
              </span>
            </span>
            <Amount value={item.amount} format="signed" className="shrink-0" />
            <Button
              small
              disabled={busy}
              aria-label={t('It is {description}', { description: item.description })}
              onClick={() => onChoose(item.id)}
            >
              {t('This one')}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function People({ group }: { group: SplitGroupDetail }) {
  const me = useCurrentUser();
  const navigate = useNavigate();
  const add = useAddPerson(group.id);
  const remove = useRemovePerson(group.id);
  const member = useChangeMember(group.id);
  const invite = useInvite();
  const ask = useInviteContact();
  const known = useKnownPeople();
  const removeGroup = useDeleteGroup();
  const isOwner = group.role === 'owner';
  const isGroup = group.kind === 'group';

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    add.mutate(String(new FormData(form).get('name')), { onSuccess: () => form.reset() });
  };
  /** Someone known gets it in the app. For anyone else there is a link to send. */
  const inviteAs = (person: SplitPerson) => {
    const target = { spaceId: group.id, role: isGroup ? 'editor' : 'viewer', personId: person.id } as const;
    const contact = known.find(item => item.userId && item.name.toLowerCase() === person.name.toLowerCase());
    const isHere = group.people.some(item => item.userId === contact?.userId && item.isMember);
    if (contact?.userId && !isHere) ask.mutate({ ...target, userId: contact.userId });
    else invite.mutate(target);
  };
  const drop = (person: SplitPerson) => {
    if (!person.userId) return remove.mutate(person.id);
    const question =
      person.id === group.me
        ? t('Leave {name}?', { name: group.name })
        : t('Remove {name} from {name2}?', { name: person.name, name2: group.name });
    if (!window.confirm(question)) return;
    const leaving = person.id === group.me;
    member.mutate({ userId: person.userId, role: null }, { onSuccess: () => leaving && void navigate('/splitting') });
  };
  const label = (person: SplitPerson) => {
    if (person.isMember) return t('Joined');
    if (person.userId) return t('Left');
    return person.invited ? t('Invited, no answer yet') : t('No login needed');
  };

  return (
    <div className="flex flex-col gap-4">
      <ul className="divide-y divide-line">
        {group.people.map(person => (
          <li key={person.id} className="flex items-center gap-3 py-2">
            <Avatar name={person.name} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">
                {person.name}
                {person.id === group.me && t(' (you)')}
              </span>
              <span className="block text-small text-muted">{label(person)}</span>
            </span>
            {isOwner && !person.userId && (
              <Button
                small
                disabled={invite.isPending || ask.isPending}
                aria-label={t('Invite {name}', { name: person.name })}
                onClick={() => inviteAs(person)}
              >
                {t('Invite')}
              </Button>
            )}
            {/* Members of a family are managed under Settings, where their money access is explained. */}
            {((!person.userId && group.canEdit) ||
              (isGroup && person.isMember && (isOwner || person.id === group.me))) && (
              <Button
                small
                disabled={remove.isPending || member.isPending}
                aria-label={person.id === group.me ? undefined : t('Remove {name}', { name: person.name })}
                onClick={() => drop(person)}
              >
                {person.id === group.me ? t('Leave') : t('Remove')}
              </Button>
            )}
          </li>
        ))}
      </ul>
      <Problem error={remove.error ?? member.error ?? invite.error ?? ask.error} />
      {invite.data && (
        <div>
          <SharedLink link={invite.data} />
          <p className="mt-1 text-small text-muted">
            {t('Whoever opens it takes over that name and its history.')}
            {!isGroup && t(' They also see every account in this family space.')}
            {me.role !== 'admin' && t(' It works for people who already have a login here.')}
          </p>
        </div>
      )}
      {group.canEdit && (
        <form onSubmit={submit} className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <Field label={t('Add a friend by name')} name="name" required maxLength={80} autoComplete="off" />
          </div>
          <Button type="submit" disabled={add.isPending}>
            {t('Add')}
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
              if (window.confirm(t('Delete {name} for everyone? This cannot be undone.', { name: group.name }))) {
                removeGroup.mutate(group.id, { onSuccess: () => void navigate('/splitting') });
              }
            }}
          >
            {t('Delete group')}
          </Button>
          <p className="mt-1 text-small text-muted">
            {t('Possible once everyone is settled. What is in people’s own accounts stays there.')}
          </p>
        </div>
      )}
    </div>
  );
}
