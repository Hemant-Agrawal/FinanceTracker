import type { Budget } from '@richebutler/contract';
import { Gauge, House, Plus, UserRound } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useBudgets, useCategories, useCurrentUser, useRemoveBudget, useSetBudget, useUsualSpending } from '@/data/api';
import { daysBetween, endOfMonth, formatMonth, today } from '@/lib/date';
import { parseMoney } from '@/lib/money';
import { NotFoundPage } from '@/pages/not-found';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { CategoryIcon } from '@/ui/category-icon';
import { Chip } from '@/ui/chip';
import { Dialog } from '@/ui/dialog';
import { BigAmount, FormButtons, typed } from '@/ui/entry-parts';
import { IconTile } from '@/ui/icon-tile';
import { Problem } from '@/ui/field';
import { Message } from '@/ui/message';
import { SwitchRow } from '@/ui/switch-row';
import { lower, rich, t } from '@/lib/i18n';
import { spaceTitle, categoryTitle } from '@/lib/wording';

const EVERYTHING = t('Everything');

export function BudgetsPage() {
  const { features, spaces } = useCurrentUser();
  const { data, error } = useBudgets('all');
  const [form, setForm] = useState<{ budget?: Budget }>();
  if (!features.budgets) return <NotFoundPage />;
  const canAdd = spaces.some(item => item.role !== 'viewer');
  const groups = Map.groupBy(data ?? [], item => item.spaceId);
  // Today counts too, because it can still be spent on.
  const daysLeft = daysBetween(today(), endOfMonth(today())) + 1;

  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-title font-bold">{t('Budgets')}</h1>
          <p className="text-muted">
            {rich('{slice}, {daysLeft} {word} to go', {
              slice: formatMonth(today().slice(0, 7)),
              daysLeft,
              word: daysLeft === 1 ? t('day') : t('days'),
            })}
          </p>
        </div>
        {canAdd && (
          <Button look="main" onClick={() => setForm({})}>
            <Plus size={16} />
            {t('Add budget')}
          </Button>
        )}
      </div>
      <Problem error={error} />
      {!data && !error && <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-40 rounded-card" />}
      {data?.length === 0 && (
        <div className="rounded-card border border-line bg-surface">
          <Message icon={Gauge} title={t('Decide where your money goes')}>
            {canAdd
              ? t(
                  'Set what you want to spend at most, for one category or for everything. In a family space it counts what all of you spend.'
                )
              : t('An owner or editor can set budgets for this space.')}
          </Message>
        </div>
      )}
      {[...groups].map(([id, items]) => (
        <section key={id} aria-label={spaceTitle(items[0]!.spaceName)}>
          <h2 className="px-1 pb-1.5 text-small font-semibold text-muted">
            {items[0]!.isShared ? t('{spaceName}, together', { spaceName: items[0]!.spaceName }) : t('Just you')}
          </h2>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {items.map(item => (
              <li key={item.id}>
                <BudgetCard item={item} daysLeft={daysLeft} onOpen={() => setForm({ budget: item })} />
              </li>
            ))}
          </ul>
        </section>
      ))}
      <Dialog
        title={
          form?.budget
            ? t('Budget for {category}', { category: titleOf(form.budget) ?? lower(EVERYTHING) })
            : t('Add budget')
        }
        open={form !== undefined}
        onOpenChange={next => !next && setForm(undefined)}
      >
        {form && <BudgetForm budget={form.budget} onDone={() => setForm(undefined)} />}
      </Dialog>
    </div>
  );
}

const titleOf = ({ category }: Budget) => category && categoryTitle(category);

function BudgetCard({ item, daysLeft, onOpen }: { item: Budget; daysLeft: number; onOpen: () => void }) {
  // What came over from last month can be spent too, or is missing now.
  const room = item.amount + item.carried;
  const left = room - item.spent;
  const used = room > 0 ? (item.spent / room) * 100 : 100;
  const tone = left < 0 ? 'bg-loss' : used >= 80 ? 'bg-due-mark' : 'bg-accent';
  return (
    <button
      disabled={!item.canEdit}
      onClick={onOpen}
      className="flex h-full w-full flex-col gap-3 rounded-card border border-line bg-surface p-4 text-left transition-colors enabled:hover:bg-hover"
    >
      <span className="flex w-full items-center gap-3">
        {item.category ? (
          <CategoryIcon name={item.category} spaceId={item.spaceId} />
        ) : (
          <IconTile icon={Gauge} tint={0} />
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-section font-semibold">{titleOf(item) ?? EVERYTHING}</span>
          <span className="block text-small text-muted">
            {rich('{amount} of {amount2}', {
              amount: <Amount value={item.spent} />,
              amount2: <Amount value={room} format="total" />,
            })}
          </span>
        </span>
        <span className={`shrink-0 text-right ${left < 0 ? 'text-loss' : ''}`}>
          <Amount value={left} className="block font-semibold" />
          <span className="block text-small">{left < 0 ? t('over') : t('left')}</span>
        </span>
      </span>
      <span
        role="progressbar"
        aria-label={t('Used of {category}', { category: titleOf(item) ?? t('the whole budget') })}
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
            {rich('About {amount} a day for the rest of the month', {
              amount: <Amount value={Math.floor(left / daysLeft / 100) * 100} />,
            })}
          </>
        ) : (
          t('Nothing left for this month')
        )}
        {item.carried !== 0 && (
          <span className="block">
            <Amount value={Math.abs(item.carried)} />{' '}
            {item.carried > 0 ? t('came over from before') : t('less, because too much was spent before')}
          </span>
        )}
      </span>
    </button>
  );
}

function BudgetForm({ budget, onDone }: { budget?: Budget; onDone: () => void }) {
  const { spaces } = useCurrentUser();
  const save = useSetBudget();
  const remove = useRemoveBudget();
  const editable = spaces.filter(item => item.role !== 'viewer');
  const [spaceId, setSpaceId] = useState(budget?.spaceId ?? editable[0]?.id ?? '');
  const [category, setCategory] = useState<string | null>(budget ? budget.category : null);
  const [amountText, setAmountText] = useState(typed(budget?.amount));
  const [carry, setCarry] = useState(budget?.carry ?? false);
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
    if (!amount || amount < 0) return setProblem(t('Enter an amount above zero, such as 10,000.'));
    setProblem(undefined);
    save.mutate({ spaceId, category, amount, carry }, { onSuccess: onDone });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      {!budget && editable.length > 1 && (
        <fieldset>
          <legend className="mb-1.5 font-semibold">{t('Whose budget?')}</legend>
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
                {item.kind === 'private' ? t('Just me') : item.name}
              </Chip>
            ))}
          </div>
        </fieldset>
      )}
      {!budget && (
        <fieldset>
          <legend className="mb-1.5 font-semibold">{t('For what?')}</legend>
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
                {categoryTitle(name)}
              </Chip>
            ))}
          </div>
        </fieldset>
      )}
      <div>
        <BigAmount
          value={amountText}
          onChange={setAmountText}
          label={t('At most each month, in rupees')}
          caption={t('At most each month')}
        />
        {known !== undefined && known > 0 && (
          <p className="text-center text-small text-muted">
            {rich('You usually spend {amount} a month. {button}', {
              amount: <Amount value={known} />,
              button: (
                <button type="button" className="font-semibold text-accent" onClick={() => setAmountText(typed(known))}>
                  {t('Use this')}
                </button>
              ),
            })}
          </p>
        )}
      </div>
      <div className="-mx-4">
        <SwitchRow
          label={t('Carry over to the next month')}
          description={t(
            'What is left adds to next month, and what was too much is taken off. It starts with this month.'
          )}
          checked={carry}
          onChange={setCarry}
        />
      </div>
      <Problem error={problem ?? categories.error ?? usual.error ?? save.error ?? remove.error} />
      <FormButtons label={budget ? t('Save changes') : t('Set budget')} busy={save.isPending} />
      {budget && (
        <Button
          className="self-start text-loss"
          disabled={remove.isPending}
          onClick={() => remove.mutate(budget.id, { onSuccess: onDone })}
        >
          {t('Remove budget')}
        </Button>
      )}
    </form>
  );
}
