import type { Goal } from '@richebutler/contract';
import {
  Car,
  Check,
  CloudRain,
  Goal as GoalIcon,
  GraduationCap,
  HeartHandshake,
  House,
  Plane,
  Plus,
  Trash2,
  UserRound,
} from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import {
  useAccounts,
  useAddGoalEntry,
  useCurrentUser,
  useDeleteGoal,
  useFinishGoal,
  useGoalEntries,
  useGoals,
  useMembers,
  useRemoveGoalEntry,
  useSaveGoal,
} from '@/data/api';
import { formatFullDay, toDay, today } from '@/lib/date';
import { parseMoney } from '@/lib/money';
import { NotFoundPage } from '@/pages/not-found';
import { Amount, RollingAmount } from '@/ui/amount';
import { Avatar, AvatarStack } from '@/ui/avatar';
import { Button } from '@/ui/button';
import { Chip } from '@/ui/chip';
import { Dialog } from '@/ui/dialog';
import { BigAmount, FormButtons, LineInput, MoreOptions, TileChoice, typed } from '@/ui/entry-parts';
import { DayField } from '@/ui/day-field';
import { IconTile } from '@/ui/icon-tile';
import { Problem } from '@/ui/field';
import { Message } from '@/ui/message';
import { PillTabs } from '@/ui/pill-tabs';
import { Section } from '@/ui/section';
import { rich, t, translated } from '@/lib/i18n';
import { spaceTitle } from '@/lib/wording';
import { SharedMark } from '@/ui/shared-mark';

/** Rounded down, so a goal never says 100% before it is reached. */
const percent = (goal: Goal) => Math.max(0, Math.floor((goal.saved / goal.target) * 100));

export function GoalsPage() {
  const { features, spaces } = useCurrentUser();
  const { data, error } = useGoals('all');
  const [adding, setAdding] = useState(false);
  const [openedId, setOpenedId] = useState<string>();
  // Looked up again after each change, so the dialog never shows old numbers.
  const opened = data?.find(item => item.id === openedId);
  if (!features.goals) return <NotFoundPage />;

  const canAdd = spaces.some(item => item.role !== 'viewer');
  const open = data?.filter(item => !item.finished) ?? [];
  const finished = data?.filter(item => item.finished) ?? [];

  const saved = open.reduce((sum, item) => sum + item.saved, 0);
  const monthly = open.reduce((sum, item) => sum + (item.monthly ?? 0), 0);

  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <h1 className="text-title font-bold">{t('Goals')}</h1>
      <Problem error={error} />
      {!data && !error && <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-40 rounded-card" />}
      {data && (
        <section aria-label={t('Overall')} className="rounded-card border border-line bg-surface p-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-muted">{t('Saved for your goals')}</p>
              <RollingAmount value={saved} className="mt-2 block text-hero font-semibold" />
              {monthly > 0 && (
                <p className="mt-2 text-muted">
                  {rich('{amount} a month gets you there in time', {
                    amount: <Amount value={monthly} className="font-semibold text-ink" />,
                  })}
                </p>
              )}
            </div>
            {canAdd && (
              <Button look="main" onClick={() => setAdding(true)}>
                <Plus size={16} />
                {t('Add goal')}
              </Button>
            )}
          </div>
        </section>
      )}
      {data?.length === 0 && (
        <div className="rounded-card border border-line bg-surface">
          <Message icon={GoalIcon} title={t('What are you saving for?')}>
            {canAdd
              ? t('A trip, a home or a rainy day. In a family space you save together, and see who put in what.')
              : t('An owner or editor can add goals to this space.')}
          </Message>
        </div>
      )}
      {open.length > 0 && (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {open.map(item => (
            <li key={item.id}>
              <GoalCard item={item} onOpen={() => setOpenedId(item.id)} />
            </li>
          ))}
        </ul>
      )}
      {finished.length > 0 && (
        <Section title={t('Finished')}>
          {finished.map(item => (
            <button
              key={item.id}
              onClick={() => setOpenedId(item.id)}
              className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-hover"
            >
              <IconTile icon={Check} tint={1} small />
              <span className="min-w-0 flex-1 truncate font-semibold">{item.name}</span>
              <Amount value={item.target} className="shrink-0 text-muted" />
            </button>
          ))}
        </Section>
      )}
      <Dialog title={t('Add goal')} open={adding} onOpenChange={setAdding}>
        <GoalForm onDone={() => setAdding(false)} />
      </Dialog>
      <Dialog
        title={opened?.name ?? ''}
        open={opened !== undefined}
        onOpenChange={next => !next && setOpenedId(undefined)}
      >
        {opened && <GoalDetail item={opened} />}
      </Dialog>
    </div>
  );
}

function GoalCard({ item, onOpen }: { item: Goal; onOpen: () => void }) {
  const people = item.shares.filter(share => share.amount > 0);
  return (
    <button
      onClick={onOpen}
      className="flex h-full w-full items-center gap-4 rounded-card border border-line bg-surface p-4 text-left transition-colors hover:bg-hover"
    >
      <Ring item={item} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-section font-semibold">{item.name}</span>
        <span className="block">
          <Amount value={item.saved} format="total" className="font-semibold" />
          <span className="text-muted"> {rich('of {amount}', { amount: <Amount value={item.target} /> })}</span>
        </span>
        <span className="block text-small text-muted">
          <Pace item={item} />
          {people.length < 2 && <SharedMark spaceId={item.spaceId} />}
        </span>
        {people.length > 1 && (
          <span className="mt-2 flex items-center gap-2 text-small text-muted">
            <AvatarStack names={people.map(share => share.person)} />
            {spaceTitle(item.spaceName)}
          </span>
        )}
      </span>
    </button>
  );
}

const RADIUS = 26;
const AROUND = 2 * Math.PI * RADIUS;

/** Fills up like a clock. The number inside says the same. */
function Ring({ item }: { item: Goal }) {
  const done = Math.min(100, percent(item));
  return (
    <span className="relative size-16 shrink-0">
      <svg viewBox="0 0 64 64" aria-hidden="true" className="size-full -rotate-90">
        <circle cx="32" cy="32" r={RADIUS} fill="none" strokeWidth="6" className="stroke-hover" />
        <circle
          cx="32"
          cy="32"
          r={RADIUS}
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={AROUND}
          strokeDashoffset={AROUND * (1 - done / 100)}
          className={`transition-[stroke-dashoffset] duration-500 ${done === 0 ? 'stroke-transparent' : done === 100 ? 'stroke-gain' : 'stroke-accent'}`}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-small font-semibold">{done}%</span>
    </span>
  );
}

function Bar({ item }: { item: Goal }) {
  const done = Math.min(100, percent(item));
  return (
    <span
      role="progressbar"
      aria-label={t('Saved for {name}', { name: item.name })}
      aria-valuenow={done}
      aria-valuemin={0}
      aria-valuemax={100}
      className="my-2 block h-2 overflow-hidden rounded-full bg-hover"
    >
      <span
        className="block h-full rounded-full bg-accent transition-[width] duration-300"
        style={{ width: `${done}%` }}
      />
    </span>
  );
}

function Pace({ item }: { item: Goal }) {
  if (item.saved >= item.target) return <span className="font-semibold text-gain">{t('Reached')}</span>;
  if (!item.targetDate) {
    return <>{rich('{amount} to go', { amount: <Amount value={item.target - item.saved} /> })}</>;
  }
  if (item.monthly === null) return t('Was planned for {targetDate}', { targetDate: formatFullDay(item.targetDate) });
  return (
    <>
      {rich('{amount} a month until {targetDate}', {
        amount: <Amount value={item.monthly} />,
        targetDate: formatFullDay(item.targetDate),
      })}
    </>
  );
}

function GoalDetail({ item }: { item: Goal }) {
  const [view, setView] = useState<'overview' | 'entry' | 'change'>('overview');
  const { data, error } = useGoalEntries(item.id);
  const remove = useRemoveGoalEntry(item.id);
  const finish = useFinishGoal(item.id);
  const back = () => setView('overview');
  if (view === 'entry') return <EntryForm item={item} onDone={back} />;
  if (view === 'change') return <GoalForm item={item} onDone={back} />;

  return (
    <div className="flex flex-col gap-3">
      {!item.finished && (
        <div>
          <p>
            <Amount value={item.saved} format="total" className="text-title font-semibold" />
            <span className="text-muted"> {rich('of {amount}', { amount: <Amount value={item.target} /> })}</span>
          </p>
          <Bar item={item} />
          <p className="text-small text-muted">
            <Pace item={item} />
          </p>
        </div>
      )}
      {item.canEdit && (
        <div className="flex flex-wrap gap-2">
          {!item.finished && (
            <>
              <Button look="main" onClick={() => setView('entry')}>
                {t('Put aside')}
              </Button>
              <Button onClick={() => setView('change')}>{t('Change')}</Button>
            </>
          )}
          <Button disabled={finish.isPending} onClick={() => finish.mutate(!item.finished)}>
            {item.finished ? t('Open again') : t('Mark as finished')}
          </Button>
        </div>
      )}
      <Problem error={error ?? remove.error ?? finish.error} />
      {item.shares.length > 0 && !item.finished && (
        <List title={t('Who put in')}>
          {item.shares.map(share => (
            <li key={share.person} className="flex items-center gap-3 py-2">
              <Avatar name={share.person} size="small" />
              <span className="min-w-0 flex-1 truncate">{translated(share.person)}</span>
              <Amount value={share.amount} format="total" className="font-semibold" />
            </li>
          ))}
        </List>
      )}
      {item.accounts.length > 0 && !item.finished && (
        <List title={t('Accounts for this goal')}>
          {item.accounts.map(account => (
            <li key={account.id} className="flex justify-between gap-4 py-2">
              <span>{account.name}</span>
              <Amount value={account.balance} format="total" />
            </li>
          ))}
          <li className="py-2 text-small text-muted">
            {t('Money moved in from someone’s own space counts as theirs. Add it under Transactions, as Moved.')}
          </li>
        </List>
      )}
      {data && data.length > 0 && (
        <List title={t('Put aside by hand')}>
          {data.map(entry => (
            <li key={entry.id} className="flex items-center gap-3 py-2">
              <span className="min-w-0 flex-1">
                <span className="block">{entry.person}</span>
                <span className="block text-small text-muted">{formatFullDay(entry.date)}</span>
              </span>
              <Amount value={entry.amount} format="signed" />
              {item.canEdit && (
                <Button
                  small
                  icon
                  look="quiet"
                  aria-label={t('Remove entry of {person}, {date}', {
                    person: entry.person,
                    date: formatFullDay(entry.date),
                  })}
                  disabled={remove.isPending}
                  onClick={() => {
                    if (window.confirm(t('Remove this entry?'))) remove.mutate(entry.id);
                  }}
                >
                  <Trash2 size={14} />
                </Button>
              )}
            </li>
          ))}
        </List>
      )}
    </div>
  );
}

function List({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <h3 className="font-semibold">{title}</h3>
      <ul className="divide-y divide-line">{children}</ul>
    </section>
  );
}

function EntryForm({ item, onDone }: { item: Goal; onDone: () => void }) {
  const me = useCurrentUser();
  const members = useMembers(item.spaceId);
  const add = useAddGoalEntry(item.id);
  const [direction, setDirection] = useState<'in' | 'out'>('in');
  const [amountText, setAmountText] = useState('');
  const [person, setPerson] = useState(me.name);
  const [day, setDay] = useState(today());
  const [problem, setProblem] = useState<string>();
  // Everyone in the space, and whoever put something in before.
  const names = [
    ...new Set([
      me.name,
      ...(members.data?.map(member => member.name) ?? []),
      ...item.shares.map(share => share.person),
    ]),
  ].filter(name => name !== 'Shared money');
  const isOther = !names.includes(person);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const amount = parseMoney(amountText);
    if (!amount || amount < 0) return setProblem(t('Enter an amount above zero, such as 5,000.'));
    if (!person.trim()) return setProblem(t('Enter whose money it is.'));
    setProblem(undefined);
    add.mutate({ date: day, person, amount: direction === 'in' ? amount : -amount }, { onSuccess: onDone });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="flex flex-col items-center gap-1">
        <PillTabs
          label={t('Direction')}
          value={direction}
          options={[
            { value: 'in', label: t('Put aside') },
            { value: 'out', label: t('Took out') },
          ]}
          onChange={setDirection}
        />
        <BigAmount value={amountText} onChange={setAmountText} />
      </div>
      <fieldset>
        <legend className="mb-1.5 font-semibold">{t('Whose money?')}</legend>
        <div className="flex flex-wrap gap-2">
          {names.map(name => (
            <Chip key={name} type="radio" name="person" checked={person === name} onChange={() => setPerson(name)}>
              <Avatar name={name} size="small" />
              {name === me.name ? t('Me') : translated(name)}
            </Chip>
          ))}
          <input
            aria-label={t('Someone else')}
            placeholder={t('Someone else')}
            autoComplete="off"
            maxLength={80}
            value={isOther ? person : ''}
            onChange={event => setPerson(event.target.value)}
            className={`h-(--control-h) w-36 rounded-full border border-dashed bg-surface px-3.5 placeholder:text-muted max-md:text-base ${isOther ? 'border-accent' : 'border-field-line'}`}
          />
        </div>
      </fieldset>
      <DayField value={day} onChange={setDay} />
      <Problem error={problem ?? add.error} />
      <FormButtons label={t('Save')} busy={add.isPending} onCancel={onDone} />
      <p className="text-small text-muted">
        {t('This is only a note and moves no money. Use it for savings in an account that is not linked to this goal.')}
      </p>
    </form>
  );
}

const IDEAS = [
  { value: 'Trip', label: t('Trip'), icon: Plane, tint: 5 },
  { value: 'Home', label: t('Home'), icon: House, tint: 2 },
  { value: 'Car', label: t('Car'), icon: Car, tint: 0 },
  { value: 'Wedding', label: t('Wedding'), icon: HeartHandshake, tint: 4 },
  { value: 'Studies', label: t('Studies'), icon: GraduationCap, tint: 3 },
  { value: 'Rainy day', label: t('Rainy day'), icon: CloudRain, tint: 1 },
];

function monthsFromNow(months: number): string {
  const now = new Date();
  // The last day of a shorter month, so 31 August plus six months is never in March.
  const last = new Date(now.getFullYear(), now.getMonth() + months + 1, 0).getDate();
  return toDay(new Date(now.getFullYear(), now.getMonth() + months, Math.min(now.getDate(), last)));
}

/** Adds a goal, or changes one. */
function GoalForm({ item, onDone }: { item?: Goal; onDone: () => void }) {
  const { spaces } = useCurrentUser();
  const accounts = useAccounts('all');
  const goals = useGoals('all');
  const save = useSaveGoal(item?.id);
  const remove = useDeleteGoal();
  const editable = spaces.filter(space => space.role !== 'viewer');
  const [spaceId, setSpaceId] = useState(item?.spaceId ?? editable[0]?.id ?? '');
  const [name, setName] = useState(item?.name ?? '');
  const [amountText, setAmountText] = useState(typed(item?.target));
  const [day, setDay] = useState(item?.targetDate ?? '');
  const [linked, setLinked] = useState(() => new Set(item?.accounts.map(account => account.id)));
  const [problem, setProblem] = useState<string>();

  const taken = new Set(
    goals.data
      ?.filter(goal => goal.id !== item?.id && !goal.finished)
      .flatMap(goal => goal.accounts.map(({ id }) => id))
  );
  const free = accounts.data?.filter(
    account =>
      account.spaceId === spaceId &&
      !account.foreign &&
      account.kind !== 'card' &&
      account.kind !== 'loan' &&
      account.holds !== 'split' &&
      !taken.has(account.id)
  );

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const target = parseMoney(amountText);
    if (!target || target < 0) return setProblem(t('Enter the target as a number above zero, such as 1,50,000.'));
    setProblem(undefined);
    save.mutate(
      {
        spaceId,
        name,
        target,
        targetDate: day || null,
        accountIds: free?.filter(account => linked.has(account.id)).map(account => account.id) ?? [],
      },
      { onSuccess: onDone }
    );
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      {!item && (
        <TileChoice
          legend={t('What are you saving for?')}
          tiles={IDEAS}
          value={IDEAS.find(idea => idea.value === name)?.value}
          onChange={setName}
        />
      )}
      <div className="flex flex-col gap-3">
        <LineInput name="name" hint={t('Give it a name')} maxLength={80} value={name} onChange={setName} />
        <BigAmount
          value={amountText}
          onChange={setAmountText}
          label={t('Target, in rupees')}
          caption={t('How much do you need?')}
        />
      </div>
      <DayField
        label={t('By when?')}
        value={day}
        onChange={setDay}
        quick={[
          { label: t('No rush'), day: '' },
          { label: t('In 6 months'), day: monthsFromNow(6) },
          { label: t('In a year'), day: monthsFromNow(12) },
          { label: t('In 3 years'), day: monthsFromNow(36) },
        ]}
      />
      {!item && editable.length > 1 && (
        <fieldset>
          <legend className="mb-1.5 font-semibold">{t('Who is saving?')}</legend>
          <div className="flex flex-wrap gap-2">
            {editable.map(space => (
              <Chip
                key={space.id}
                type="radio"
                name="space"
                checked={spaceId === space.id}
                onChange={() => setSpaceId(space.id)}
              >
                <IconTile icon={space.kind === 'private' ? UserRound : House} tint={0} small />
                {space.kind === 'private' ? t('Just me') : space.name}
              </Chip>
            ))}
          </div>
        </fieldset>
      )}
      {free && free.length > 0 && (
        <MoreOptions summary={linked.size > 0 ? t('Linked to an account') : t('Link an account')}>
          <fieldset>
            <legend className="font-semibold">{t('Accounts only for this goal')}</legend>
            <p className="text-small text-muted">
              {t('Their whole balance counts. Leave out accounts you also use otherwise.')}
            </p>
            <div className="mt-1 max-h-44 overflow-y-auto">
              {free.map(account => (
                <label key={account.id} className="flex cursor-pointer items-center gap-3 py-1.5">
                  <input
                    type="checkbox"
                    checked={linked.has(account.id)}
                    onChange={() =>
                      setLinked(before => {
                        const next = new Set(before);
                        if (!next.delete(account.id)) next.add(account.id);
                        return next;
                      })
                    }
                    className="size-4 shrink-0 accent-accent"
                  />
                  <span className="min-w-0 flex-1 truncate">{account.name}</span>
                  <Amount value={account.balance} format="total" className="text-muted" />
                </label>
              ))}
            </div>
          </fieldset>
        </MoreOptions>
      )}
      <Problem error={problem ?? accounts.error ?? goals.error ?? save.error ?? remove.error} />
      {/* Without the lists, saving would quietly unlink the accounts. */}
      <FormButtons
        label={item ? t('Save changes') : t('Start saving')}
        busy={save.isPending || !accounts.data || !goals.data}
        onCancel={item && onDone}
      />
      {item && (
        <Button
          className="self-start text-loss"
          disabled={remove.isPending}
          onClick={() => {
            if (
              window.confirm(
                t('Delete the goal {name} and what was put aside by hand? Your accounts stay.', { name: item.name })
              )
            ) {
              remove.mutate(item.id);
            }
          }}
        >
          {t('Delete goal')}
        </Button>
      )}
    </form>
  );
}
