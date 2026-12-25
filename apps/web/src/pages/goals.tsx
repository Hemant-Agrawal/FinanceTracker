import type { Goal } from '@financetracker/contract';
import { Goal as GoalIcon, Plus, Trash2 } from 'lucide-react';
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
import { useChosenSpace } from '@/data/space';
import { formatFullDay, today } from '@/lib/date';
import { parseMoney } from '@/lib/money';
import { NotFoundPage } from '@/pages/not-found';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Field, Problem, SelectField } from '@/ui/field';
import { Message } from '@/ui/message';
import { PillTabs } from '@/ui/pill-tabs';
import { Section } from '@/ui/section';

/** Rounded down, so a goal never says 100% before it is reached. */
const percent = (goal: Goal) => Math.max(0, Math.floor((goal.saved / goal.target) * 100));

export function GoalsPage() {
  const { features, spaces } = useCurrentUser();
  const space = useChosenSpace();
  const { data, error } = useGoals(space);
  const [adding, setAdding] = useState(false);
  const [openedId, setOpenedId] = useState<string>();
  // Looked up again after each change, so the dialog never shows old numbers.
  const opened = data?.find(item => item.id === openedId);
  if (!features.goals) return <NotFoundPage />;

  const canAdd = spaces.some(item => item.role !== 'viewer' && (space === 'all' || item.id === space));
  const open = data?.filter(item => !item.finished) ?? [];
  const finished = data?.filter(item => item.finished) ?? [];

  return (
    <div className="max-w-6xl pb-4">
      <div className="flex min-h-(--control-h) items-center justify-between gap-3">
        <h1 className="text-title font-bold">Goals</h1>
        {canAdd && (
          <Button look="main" onClick={() => setAdding(true)}>
            <Plus size={16} />
            Add goal
          </Button>
        )}
      </div>
      <div className="mt-3 flex flex-col gap-3">
        <Problem error={error} />
        {!data && !error && <div aria-busy="true" aria-label="Loading" className="skeleton h-40 rounded-card" />}
        {data?.length === 0 && (
          <div className="rounded-card border border-line bg-surface">
            <Message icon={GoalIcon} title="No goals yet">
              {canAdd
                ? 'Save for a trip, a home or a rainy day. In a family space you save together, and see who put in what.'
                : 'An owner or editor can add goals to this space.'}
            </Message>
          </div>
        )}
        {open.length > 0 && (
          <Section title="Saving for">
            {open.map(item => (
              <GoalRow key={item.id} item={item} onOpen={() => setOpenedId(item.id)} />
            ))}
          </Section>
        )}
        {finished.length > 0 && (
          <Section title="Finished">
            {finished.map(item => (
              <button
                key={item.id}
                onClick={() => setOpenedId(item.id)}
                className="flex w-full items-center justify-between gap-4 px-4 py-2 text-left hover:bg-hover"
              >
                <span className="min-w-0 truncate font-semibold">{item.name}</span>
                <Amount value={item.target} className="shrink-0 text-muted" />
              </button>
            ))}
          </Section>
        )}
      </div>
      <Dialog title="Add goal" open={adding} onOpenChange={setAdding}>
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

function GoalRow({ item, onOpen }: { item: Goal; onOpen: () => void }) {
  const people = item.shares.filter(share => share.amount > 0);
  return (
    <button onClick={onOpen} className="block w-full px-4 py-3 text-left hover:bg-hover">
      <span className="flex items-baseline justify-between gap-4">
        <span className="min-w-0 truncate font-semibold">{item.name}</span>
        <span className="shrink-0">
          <Amount value={item.saved} format="total" className="font-semibold" />
          <span className="text-muted">
            {' '}
            of <Amount value={item.target} />
          </span>
        </span>
      </span>
      <Bar item={item} />
      <span className="flex flex-wrap justify-between gap-x-4 text-small text-muted">
        <span>
          <Pace item={item} />
        </span>
        <span>
          {people.length > 1
            ? people.map(share => `${share.person} ${shareOf(share.amount, item)}`).join(', ')
            : item.spaceName}
        </span>
      </span>
    </button>
  );
}

const shareOf = (amount: number, goal: Goal) => `${Math.round((amount / goal.saved) * 100)}%`;

function Bar({ item }: { item: Goal }) {
  const done = Math.min(100, percent(item));
  return (
    <span
      role="progressbar"
      aria-label={`Saved for ${item.name}`}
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
  if (item.saved >= item.target) return <span className="font-semibold text-gain">Reached</span>;
  const done = `${percent(item)}% saved`;
  if (!item.targetDate) return done;
  if (item.monthly === null) return `${done}, date was ${formatFullDay(item.targetDate)}`;
  return (
    <>
      {done}, <Amount value={item.monthly} /> a month until {formatFullDay(item.targetDate)}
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
            <span className="text-muted">
              {' '}
              of <Amount value={item.target} />
            </span>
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
                Put aside
              </Button>
              <Button onClick={() => setView('change')}>Change</Button>
            </>
          )}
          <Button disabled={finish.isPending} onClick={() => finish.mutate(!item.finished)}>
            {item.finished ? 'Open again' : 'Mark as finished'}
          </Button>
        </div>
      )}
      <Problem error={error ?? remove.error ?? finish.error} />
      {item.shares.length > 0 && !item.finished && (
        <List title="Who put in">
          {item.shares.map(share => (
            <li key={share.person} className="flex justify-between gap-4 py-2">
              <span>{share.person}</span>
              <Amount value={share.amount} format="total" className="font-semibold" />
            </li>
          ))}
        </List>
      )}
      {item.accounts.length > 0 && !item.finished && (
        <List title="Accounts for this goal">
          {item.accounts.map(account => (
            <li key={account.id} className="flex justify-between gap-4 py-2">
              <span>{account.name}</span>
              <Amount value={account.balance} format="total" />
            </li>
          ))}
          <li className="py-2 text-small text-muted">
            Money moved in from someone’s own space counts as theirs. Add it under Transactions, as Moved.
          </li>
        </List>
      )}
      {data && data.length > 0 && (
        <List title="Put aside by hand">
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
                  aria-label={`Remove entry of ${entry.person}, ${formatFullDay(entry.date)}`}
                  disabled={remove.isPending}
                  onClick={() => {
                    if (window.confirm('Remove this entry?')) remove.mutate(entry.id);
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
  const [problem, setProblem] = useState<string>();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const amount = parseMoney(String(form.get('amount')));
    if (!amount || amount < 0) return setProblem('Enter an amount above zero, such as 5,000.');
    setProblem(undefined);
    add.mutate(
      {
        date: String(form.get('date')),
        person: String(form.get('person')),
        amount: direction === 'in' ? amount : -amount,
      },
      { onSuccess: onDone }
    );
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <PillTabs
        label="Direction"
        value={direction}
        options={[
          { value: 'in', label: 'Put aside' },
          { value: 'out', label: 'Took out' },
        ]}
        onChange={setDirection}
      />
      <p className="text-muted">
        This is only a note. It moves no money, so use it for savings kept in an account that is not linked to this
        goal.
      </p>
      <Field label="Amount in rupees" name="amount" inputMode="decimal" autoComplete="off" required autoFocus />
      <Field
        label="Who"
        name="person"
        required
        maxLength={80}
        autoComplete="off"
        defaultValue={me.name}
        list={`${item.id}-people`}
        hint="Anyone in the family. They do not need a login."
      />
      <datalist id={`${item.id}-people`}>
        {members.data?.map(member => (
          <option key={member.userId} value={member.name} />
        ))}
      </datalist>
      <Field label="Date" name="date" type="date" required defaultValue={today()} />
      <Problem error={problem ?? add.error} />
      <div className="flex gap-2">
        <Button type="submit" look="main" disabled={add.isPending}>
          Save
        </Button>
        <Button onClick={onDone}>Cancel</Button>
      </div>
    </form>
  );
}

/** Adds a goal, or changes one. */
function GoalForm({ item, onDone }: { item?: Goal; onDone: () => void }) {
  const { spaces } = useCurrentUser();
  const chosen = useChosenSpace();
  const accounts = useAccounts('all');
  const goals = useGoals('all');
  const save = useSaveGoal(item?.id);
  const remove = useDeleteGoal();
  const editable = spaces.filter(space => space.role !== 'viewer');
  const [spaceId, setSpaceId] = useState(
    item?.spaceId ?? (editable.some(space => space.id === chosen) ? chosen : (editable[0]?.id ?? ''))
  );
  const [linked, setLinked] = useState(() => new Set(item?.accounts.map(account => account.id)));
  const [problem, setProblem] = useState<string>();

  const taken = new Set(
    goals.data
      ?.filter(goal => goal.id !== item?.id && !goal.finished)
      .flatMap(goal => goal.accounts.map(({ id }) => id))
  );
  const free = accounts.data?.filter(
    account => account.spaceId === spaceId && account.kind !== 'card' && !taken.has(account.id)
  );

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const target = parseMoney(String(form.get('target')));
    if (!target || target < 0) return setProblem('Enter the target as a number above zero, such as 1,50,000.');
    setProblem(undefined);
    save.mutate(
      {
        spaceId,
        name: String(form.get('name')),
        target,
        targetDate: String(form.get('targetDate')) || null,
        accountIds: free?.filter(account => linked.has(account.id)).map(account => account.id) ?? [],
      },
      { onSuccess: onDone }
    );
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field
        label="Name"
        name="name"
        required
        maxLength={80}
        autoComplete="off"
        placeholder="Trip to Goa"
        defaultValue={item?.name}
      />
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Target, in rupees"
          name="target"
          inputMode="decimal"
          autoComplete="off"
          required
          defaultValue={item ? String(item.target / 100) : ''}
        />
        <Field label="By (optional)" name="targetDate" type="date" defaultValue={item?.targetDate ?? ''} />
      </div>
      {!item && (
        <SelectField
          label="Space"
          value={spaceId}
          onChange={event => setSpaceId(event.target.value)}
          hint="Everyone in a shared space sees the goal."
        >
          {editable.map(space => (
            <option key={space.id} value={space.id}>
              {space.name}
            </option>
          ))}
        </SelectField>
      )}
      {free && free.length > 0 && (
        <fieldset>
          <legend className="font-semibold">Accounts only for this goal (optional)</legend>
          <p className="text-small text-muted">
            Their whole balance counts. Leave out accounts you also use otherwise.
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
      )}
      <Problem error={problem ?? accounts.error ?? goals.error ?? save.error ?? remove.error} />
      <div className="flex flex-wrap gap-2">
        {/* Without the lists, saving would quietly unlink the accounts. */}
        <Button type="submit" look="main" disabled={save.isPending || !accounts.data || !goals.data}>
          {item ? 'Save changes' : 'Add goal'}
        </Button>
        {item && (
          <>
            <Button onClick={onDone}>Cancel</Button>
            <Button
              className="text-loss"
              disabled={remove.isPending}
              onClick={() => {
                if (
                  window.confirm(`Delete the goal ${item.name} and what was put aside by hand? Your accounts stay.`)
                ) {
                  remove.mutate(item.id);
                }
              }}
            >
              Delete goal
            </Button>
          </>
        )}
      </div>
    </form>
  );
}
