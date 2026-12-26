import type { Budget } from '@financetracker/contract';
import { Gauge, House, Plus, UserRound } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useBudgets, useCategories, useCurrentUser, useRemoveBudget, useSetBudget, useUsualSpending } from '@/data/api';
import { useChosenSpace } from '@/data/space';
import { daysBetween, endOfMonth, formatMonth, today } from '@/lib/date';
import { parseMoney } from '@/lib/money';
import { NotFoundPage } from '@/pages/not-found';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { CategoryIcon } from '@/ui/category-icon';
import { Chip } from '@/ui/chip';
import { Dialog } from '@/ui/dialog';
import { BigAmount, FormButtons, IconTile, typed } from '@/ui/entry-parts';
import { Problem } from '@/ui/field';
import { Message } from '@/ui/message';

const EVERYTHING = 'Everything';

export function BudgetsPage() {
  const { features, spaces } = useCurrentUser();
  const space = useChosenSpace();
  const { data, error } = useBudgets(space);
  const [form, setForm] = useState<{ budget?: Budget }>();
  if (!features.budgets) return <NotFoundPage />;
  const canAdd = spaces.some(item => item.role !== 'viewer' && (space === 'all' || item.id === space));
  const groups = Map.groupBy(data ?? [], item => item.spaceId);
  // Today counts too, because it can still be spent on.
  const daysLeft = daysBetween(today(), endOfMonth(today())) + 1;

  return (
    <div className="flex max-w-4xl flex-col gap-4 pb-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-title font-bold">Budgets</h1>
          <p className="text-muted">
            {formatMonth(today().slice(0, 7))}, {daysLeft} {daysLeft === 1 ? 'day' : 'days'} to go
          </p>
        </div>
        {canAdd && (
          <Button look="main" onClick={() => setForm({})}>
            <Plus size={16} />
            Add budget
          </Button>
        )}
      </div>
      <Problem error={error} />
      {!data && !error && <div aria-busy="true" aria-label="Loading" className="skeleton h-40 rounded-card" />}
      {data?.length === 0 && (
        <div className="rounded-card border border-line bg-surface">
          <Message icon={Gauge} title="Decide where your money goes">
            {canAdd
              ? 'Set what you want to spend at most, for one category or for everything. In a family space it counts what all of you spend.'
              : 'An owner or editor can set budgets for this space.'}
          </Message>
        </div>
      )}
      {[...groups].map(([id, items]) => (
        <section key={id} aria-label={items[0]!.spaceName}>
          <h2 className="px-1 pb-1.5 text-small font-semibold text-muted">
            {items[0]!.isShared ? `${items[0]!.spaceName}, together` : 'Just you'}
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {items.map(item => (
              <li key={item.id}>
                <BudgetCard item={item} daysLeft={daysLeft} onOpen={() => setForm({ budget: item })} />
              </li>
            ))}
          </ul>
        </section>
      ))}
      <Dialog
        title={form?.budget ? `Budget for ${(form.budget.category ?? EVERYTHING).toLowerCase()}` : 'Add budget'}
        open={form !== undefined}
        onOpenChange={next => !next && setForm(undefined)}
      >
        {form && <BudgetForm budget={form.budget} onDone={() => setForm(undefined)} />}
      </Dialog>
    </div>
  );
}

function BudgetCard({ item, daysLeft, onOpen }: { item: Budget; daysLeft: number; onOpen: () => void }) {
  const left = item.amount - item.spent;
  const used = (item.spent / item.amount) * 100;
  const tone = left < 0 ? 'bg-loss' : used >= 80 ? 'bg-due-mark' : 'bg-accent';
  return (
    <button
      disabled={!item.canEdit}
      onClick={onOpen}
      className="flex h-full w-full flex-col gap-3 rounded-card border border-line bg-surface p-4 text-left transition-colors enabled:hover:bg-hover"
    >
      <span className="flex w-full items-center gap-3">
        {item.category ? <CategoryIcon name={item.category} /> : <IconTile icon={Gauge} tint={0} />}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-section font-semibold">{item.category ?? EVERYTHING}</span>
          <span className="block text-small text-muted">
            <Amount value={item.spent} /> of <Amount value={item.amount} />
          </span>
        </span>
        <span className={`shrink-0 text-right ${left < 0 ? 'text-loss' : ''}`}>
          <Amount value={left} className="block font-semibold" />
          <span className="block text-small">{left < 0 ? 'over' : 'left'}</span>
        </span>
      </span>
      <span
        role="progressbar"
        aria-label={`Used of ${item.category ?? 'the whole budget'}`}
        aria-valuenow={Math.min(100, Math.round(used))}
        aria-valuemin={0}
        aria-valuemax={100}
        className="block h-2 w-full overflow-hidden rounded-full bg-hover"
      >
        <span
          className={`block h-full rounded-full ${tone}`}
          style={{ width: `${Math.min(100, Math.max(0, used))}%` }}
        />
      </span>
      <span className="text-small text-muted">
        {left > 0 ? (
          <>
            About <Amount value={Math.floor(left / daysLeft / 100) * 100} /> a day for the rest of the month
          </>
        ) : (
          'Nothing left for this month'
        )}
      </span>
    </button>
  );
}

function BudgetForm({ budget, onDone }: { budget?: Budget; onDone: () => void }) {
  const { spaces } = useCurrentUser();
  const chosen = useChosenSpace();
  const save = useSetBudget();
  const remove = useRemoveBudget();
  const editable = spaces.filter(item => item.role !== 'viewer');
  const [spaceId, setSpaceId] = useState(
    budget?.spaceId ?? (editable.some(item => item.id === chosen) ? chosen : (editable[0]?.id ?? ''))
  );
  const [category, setCategory] = useState<string | null>(budget ? budget.category : null);
  const [amountText, setAmountText] = useState(typed(budget?.amount));
  const [problem, setProblem] = useState<string>();
  const categories = useCategories(spaceId);
  const usual = useUsualSpending(spaceId);
  const known =
    category === null
      ? usual.data?.reduce((sum, item) => sum + item.amount, 0)
      : usual.data?.find(item => item.category === category)?.amount;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const amount = parseMoney(amountText);
    if (!amount || amount < 0) return setProblem('Enter an amount above zero, such as 10,000.');
    setProblem(undefined);
    save.mutate({ spaceId, category, amount }, { onSuccess: onDone });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      {!budget && editable.length > 1 && (
        <fieldset>
          <legend className="mb-1.5 font-semibold">Whose budget?</legend>
          <div className="flex flex-wrap gap-2">
            {editable.map(item => (
              <Chip
                key={item.id}
                type="radio"
                name="space"
                checked={spaceId === item.id}
                onChange={() => {
                  setSpaceId(item.id);
                  setCategory(null);
                }}
              >
                <IconTile icon={item.kind === 'private' ? UserRound : House} tint={0} small />
                {item.kind === 'private' ? 'Just me' : item.name}
              </Chip>
            ))}
          </div>
        </fieldset>
      )}
      {!budget && (
        <fieldset>
          <legend className="mb-1.5 font-semibold">For what?</legend>
          <div className="flex flex-wrap gap-2">
            <Chip type="radio" name="category" checked={category === null} onChange={() => setCategory(null)}>
              <IconTile icon={Gauge} tint={0} small />
              {EVERYTHING}
            </Chip>
            {categories.data?.expense.map(name => (
              <Chip
                key={name}
                type="radio"
                name="category"
                checked={category === name}
                onChange={() => setCategory(name)}
              >
                <CategoryIcon name={name} small />
                {name}
              </Chip>
            ))}
          </div>
        </fieldset>
      )}
      <div>
        <BigAmount
          value={amountText}
          onChange={setAmountText}
          label="At most each month, in rupees"
          caption="At most each month"
        />
        {known !== undefined && known > 0 && (
          <p className="text-center text-small text-muted">
            You usually spend <Amount value={known} /> a month.{' '}
            <button type="button" className="font-semibold text-accent" onClick={() => setAmountText(typed(known))}>
              Use this
            </button>
          </p>
        )}
      </div>
      <Problem error={problem ?? categories.error ?? usual.error ?? save.error ?? remove.error} />
      <FormButtons label={budget ? 'Save changes' : 'Set budget'} busy={save.isPending} />
      {budget && (
        <Button
          className="self-start text-loss"
          disabled={remove.isPending}
          onClick={() => remove.mutate(budget.id, { onSuccess: onDone })}
        >
          Remove budget
        </Button>
      )}
    </form>
  );
}
