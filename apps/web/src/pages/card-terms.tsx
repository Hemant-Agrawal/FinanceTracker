import type { Account, CardGoal, CardGoalKind, CardOverview, CardSpent, CardTerms } from '@richebutler/contract';
import {
  Armchair,
  BadgeIndianRupee,
  CircleCheck,
  Gift,
  Plus,
  Settings2,
  Sparkles,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { useSaveCardTerms } from '@/data/api';
import { addDays, daysBetween, formatDay, formatFullDay, today } from '@/lib/date';
import { rich, t } from '@/lib/i18n';
import { parseMoney, typedMoney } from '@/lib/money';
import { CardDue, useCardDues } from '@/pages/card-due';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { DayField } from '@/ui/day-field';
import { Dialog } from '@/ui/dialog';
import { FormButtons } from '@/ui/entry-parts';
import { Field, Problem, SelectField } from '@/ui/field';
import { IconTile } from '@/ui/icon-tile';
import { Section } from '@/ui/section';

const KINDS: Record<CardGoalKind, { label: string; icon: LucideIcon; tint: number; hint: string }> = {
  fee: { label: t('Yearly fee waived'), icon: BadgeIndianRupee, tint: 2, hint: '' },
  lounge: { label: t('Lounge visits'), icon: Armchair, tint: 5, hint: t('2 domestic visits') },
  bonus: { label: t('Bonus points or money'), icon: Sparkles, tint: 3, hint: t('5,000 bonus points') },
  other: { label: t('Something else'), icon: Gift, tint: 4, hint: t('Movie voucher') },
};
const PERIODS: Record<CardGoal['period'], string> = {
  month: t('In a month'),
  quarter: t('In a quarter'),
  year: t('In a year of the card'),
};

/** When the bill is made and due, what is on it, and what is on the one that is running. */
export function CardBill({ account, overview }: { account: Account; overview: CardOverview | undefined }) {
  const bill = useCardDues().get(account.id);
  return (
    <div className="mt-4 flex flex-col gap-3 border-t border-line pt-3">
      {overview && (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          <Fact
            label={t('Last bill, {on}', { on: formatDay(overview.billed.on) })}
            value={overview.billed.amount}
            note={
              overview.billed.amount === 0
                ? undefined
                : overview.billed.open === 0
                  ? t('Paid')
                  : rich('{amount} not paid yet', { amount: <Amount value={overview.billed.open} /> })
            }
            isDue={overview.billed.open > 0}
          />
          <Fact
            label={t('Next bill, {on}', { on: formatDay(overview.statement.to) })}
            value={overview.statement.spent}
            note={t('spent so far')}
          />
        </dl>
      )}
      <CardDue card={account} bill={bill} />
    </div>
  );
}

function Fact({ label, value, note, isDue }: { label: string; value: number; note?: ReactNode; isDue?: boolean }) {
  return (
    <div>
      <dt className="text-small text-muted">{label}</dt>
      <dd>
        <Amount value={value} className="block text-section font-semibold" />
        {note && <span className={`block text-small ${isDue ? 'text-due' : 'text-muted'}`}>{note}</span>}
      </dd>
    </div>
  );
}

/** How much went over the card, how far the goals of the bank are, and whether the card pays for itself. */
export function CardGoals({ account, overview }: { account: Account; overview: CardOverview }) {
  const [changing, setChanging] = useState(false);
  const { terms, goals, value } = overview;
  const spent: [string, CardSpent][] = [
    [t('This month'), overview.month],
    [t('This quarter'), overview.quarter],
    ...(terms.feeDate ? [[t('This year of the card'), overview.year] as [string, CardSpent]] : []),
    [t('This financial year'), overview.financialYear],
  ];
  const hasValue = value.fee > 0 || value.goals > 0 || (value.earned ?? 0) !== 0;
  return (
    <Section
      title={t('Spending, fee and goals')}
      action={
        account.canEdit && (
          <Button small onClick={() => setChanging(true)}>
            <Settings2 size={14} aria-hidden="true" />
            {t('Set up')}
          </Button>
        )
      }
    >
      <dl className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-[repeat(auto-fit,minmax(130px,1fr))]">
        {spent.map(([label, time]) => (
          <div key={label} title={`${formatFullDay(time.from)} – ${formatFullDay(time.to)}`}>
            <dt className="text-small text-muted">{label}</dt>
            <dd>
              <Amount value={time.spent} format="total" className="text-section font-semibold" />
            </dd>
          </div>
        ))}
      </dl>
      {goals.length > 0 ? (
        <ul className="divide-y divide-line">
          {goals.map((goal, index) => (
            <Goal key={index} goal={goal} fee={terms.annualFee} feeOn={addDays(overview.year.to, 1)} />
          ))}
        </ul>
      ) : (
        <p className="px-4 py-3 text-muted">
          {t(
            'Does the bank waive the yearly fee, or give lounge visits or bonus points, once you spent enough? Enter it under Set up, and see how much is missing.'
          )}
        </p>
      )}
      {hasValue && (
        <div className="px-4 py-3">
          <p className="font-semibold">
            {value.net >= 0 ? t('The card pays for itself') : t('The card costs more than it gives')}
          </p>
          <dl className="mt-1.5 flex flex-col gap-1">
            {value.earned !== null && <Line label={t('Cashback and points since then')} value={value.earned} />}
            {value.goals > 0 && <Line label={t('Goals you reached')} value={value.goals} />}
            {value.fee > 0 && (
              <Line
                label={value.isFeeWaived ? t('Yearly fee, waived') : t('Yearly fee')}
                value={value.isFeeWaived ? 0 : -value.fee}
              />
            )}
            <div className="flex justify-between gap-3 border-t border-line pt-1 font-semibold">
              <dt>{t('Since {from}', { from: formatFullDay(overview.year.from) })}</dt>
              <dd className={value.net < 0 ? 'text-loss' : 'text-gain'}>
                <Amount value={value.net} format="signed" />
              </dd>
            </div>
          </dl>
        </div>
      )}
      <Dialog
        title={t('Bill, fee and goals of {name}', { name: account.name })}
        open={changing}
        onOpenChange={setChanging}
      >
        <TermsForm accountId={account.id} terms={terms} onDone={() => setChanging(false)} />
      </Dialog>
    </Section>
  );
}

function Line({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between gap-3 text-muted">
      <dt>{label}</dt>
      <dd>
        <Amount value={value} format="signed" />
      </dd>
    </div>
  );
}

interface GoalProps {
  goal: CardOverview['goals'][number];
  fee: number;
  /** When the next yearly fee is charged. */
  feeOn: string;
}

function Goal({ goal, fee, feeOn }: GoalProps) {
  const { icon, tint, label } = KINDS[goal.kind];
  const share = Math.min(100, Math.max(0, (goal.spent / goal.spend) * 100));
  const days = daysBetween(today(), goal.to) + 1;
  const worth = goal.kind === 'fee' ? fee : goal.worth;
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <IconTile icon={goal.isReached ? CircleCheck : icon} tint={goal.isReached ? 1 : tint} />
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline justify-between gap-3">
          <span className="min-w-0 font-semibold wrap-anywhere">{goal.label || label}</span>
          <span className="shrink-0 text-small text-muted">
            {rich('{spent} of {spend}', {
              spent: <Amount value={goal.spent} format="total" />,
              spend: <Amount value={goal.spend} />,
            })}
          </span>
        </p>
        <span
          role="progressbar"
          aria-label={goal.label || label}
          aria-valuenow={Math.floor(share)}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-1.5 block h-2 w-full overflow-hidden rounded-full bg-hover"
        >
          <span
            className={`block h-full rounded-full ${goal.isReached ? 'bg-gain' : 'bg-accent'}`}
            style={{ width: `${share}%` }}
          />
        </span>
        <p className="mt-1.5 text-small text-muted">
          {goal.isReached ? (
            <span className="font-medium text-gain">
              {goal.kind === 'fee'
                ? t('Reached. The fee on {on} should not be charged.', { on: formatFullDay(feeOn) })
                : t('Reached, until {to}.', { to: formatFullDay(goal.to) })}
            </span>
          ) : (
            rich(days > 1 ? '{left} more until {to}, about {daily} a day.' : '{left} more, today is the last day.', {
              left: <Amount value={goal.left} className="font-semibold text-ink" />,
              to: formatFullDay(goal.to),
              daily: <Amount value={Math.ceil(goal.left / days / 100) * 100} />,
            })
          )}
          {worth ? (
            <> {rich(goal.kind === 'fee' ? 'Saves {worth}.' : 'Worth {worth}.', { worth: <Amount value={worth} /> })}</>
          ) : null}
        </p>
      </div>
    </li>
  );
}

interface GoalText extends Pick<CardGoal, 'kind' | 'label' | 'period'> {
  key: number;
  spend: string;
  worth: string;
}
let lastKey = 0;

function TermsForm({ accountId, terms, onDone }: { accountId: string; terms: CardTerms; onDone: () => void }) {
  const save = useSaveCardTerms(accountId);
  const [fee, setFee] = useState(terms.annualFee ? typedMoney(terms.annualFee) : '');
  const [feeDate, setFeeDate] = useState(terms.feeDate ?? '');
  const [skips, setSkips] = useState(terms.skipsUnrewarded);
  const [goals, setGoals] = useState<GoalText[]>(() =>
    terms.goals.map(goal => ({
      ...goal,
      key: ++lastKey,
      spend: typedMoney(goal.spend),
      worth: goal.worth === null ? '' : typedMoney(goal.worth),
    }))
  );
  const [problem, setProblem] = useState<string>();
  const change = (key: number, next: Partial<GoalText>) =>
    setGoals(goals.map(goal => (goal.key === key ? { ...goal, ...next } : goal)));
  const add = (kind: CardGoalKind) =>
    setGoals([
      ...goals,
      { key: ++lastKey, kind, label: '', period: kind === 'lounge' ? 'quarter' : 'year', spend: '', worth: '' },
    ]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const day = String(new FormData(event.currentTarget).get('statementDay'));
    const annualFee = parseMoney(fee || '0');
    if (annualFee === null || annualFee < 0)
      return setProblem(t('Enter the yearly fee as a number, or leave it empty.'));
    const read: CardGoal[] = [];
    for (const { kind, label, period, spend, worth } of goals) {
      const name = label || KINDS[kind].label;
      const amount = parseMoney(spend);
      const value = worth.trim() && kind !== 'fee' ? parseMoney(worth) : null;
      if (!amount || amount < 0) return setProblem(t('Enter how much to spend for {name}.', { name }));
      if (value !== null && value < 0) return setProblem(t('Enter what {name} is worth, or leave it empty.', { name }));
      if (worth.trim() && kind !== 'fee' && value === null)
        return setProblem(t('Enter what {name} is worth, or leave it empty.', { name }));
      read.push({ kind, label: label.trim(), spend: amount, period, worth: value });
    }
    setProblem(undefined);
    save.mutate(
      {
        statementDay: day ? Number(day) : null,
        annualFee,
        feeDate: feeDate || null,
        skipsUnrewarded: skips,
        goals: read,
      },
      { onSuccess: onDone }
    );
  };

  return (
    <form data-wide onSubmit={submit} className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <SelectField
          label={t('Bill is made on')}
          name="statementDay"
          defaultValue={terms.statementDay ?? ''}
          hint={t('Limits of rewards start again after it.')}
        >
          <option value="">{t('Last day of the month')}</option>
          {Array.from({ length: 31 }, (_, index) => (
            <option key={index} value={index + 1}>
              {t('Day {day}', { day: index + 1 })}
            </option>
          ))}
        </SelectField>
        <Field
          label={t('Yearly fee, in ₹')}
          money
          autoComplete="off"
          placeholder={t('None')}
          value={fee}
          onChange={event => setFee(event.target.value)}
          hint={t('With tax, as it is charged.')}
        />
        <DayField
          look="field"
          optional
          quick={[]}
          label={t('Fee was charged on')}
          value={feeDate}
          onChange={setFeeDate}
          hint={t('A year of the card starts then.')}
        />
      </div>
      <section aria-label={t('Goals')} className="flex flex-col gap-3">
        <div>
          <h3 className="font-semibold">{t('Goals')}</h3>
          <p className="text-small text-muted">{t('What the bank gives once you spent enough with the card.')}</p>
        </div>
        {goals.map(goal => {
          const { icon, tint, label, hint } = KINDS[goal.kind];
          return (
            <fieldset key={goal.key} className="flex flex-col gap-3 rounded-card border border-line p-3">
              <div className="flex items-center gap-2.5">
                <IconTile icon={icon} tint={tint} small />
                <legend className="contents">
                  <span className="min-w-0 flex-1 font-semibold">{label}</span>
                </legend>
                <Button
                  look="quiet"
                  icon
                  aria-label={t('Remove {name}', { name: goal.label || label })}
                  onClick={() => setGoals(goals.filter(item => item.key !== goal.key))}
                >
                  <Trash2 size={16} />
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field
                  label={t('Spend, in ₹')}
                  money
                  autoComplete="off"
                  placeholder="1,00,000"
                  value={goal.spend}
                  onChange={event => change(goal.key, { spend: event.target.value })}
                />
                <SelectField
                  label={t('In which time?')}
                  value={goal.period}
                  onChange={event => change(goal.key, { period: event.target.value as CardGoal['period'] })}
                >
                  {Object.entries(PERIODS).map(([value, name]) => (
                    <option key={value} value={value}>
                      {name}
                    </option>
                  ))}
                </SelectField>
                {goal.kind !== 'fee' && (
                  <>
                    <Field
                      label={t('What you get')}
                      maxLength={80}
                      autoComplete="off"
                      placeholder={hint}
                      value={goal.label}
                      onChange={event => change(goal.key, { label: event.target.value })}
                    />
                    <Field
                      label={t('Worth, in ₹ (optional)')}
                      money
                      autoComplete="off"
                      value={goal.worth}
                      onChange={event => change(goal.key, { worth: event.target.value })}
                    />
                  </>
                )}
              </div>
            </fieldset>
          );
        })}
        <div className="flex flex-wrap gap-2">
          {(Object.keys(KINDS) as CardGoalKind[])
            .filter(kind => kind !== 'fee' || !goals.some(goal => goal.kind === 'fee'))
            .map(kind => (
              <Button key={kind} small onClick={() => add(kind)}>
                <Plus size={14} aria-hidden="true" />
                {KINDS[kind].label}
              </Button>
            ))}
        </div>
      </section>
      {goals.length > 0 && (
        <label className="flex min-h-6 cursor-pointer items-start gap-2.5">
          <input
            type="checkbox"
            checked={skips}
            onChange={event => setSkips(event.target.checked)}
            className="mt-0.5 size-4 shrink-0 accent-(--accent)"
          />
          <span>
            {t('Leave out payments that earn nothing')}
            <span className="block text-small text-muted">
              {t('Most banks do not count fuel, rent and wallets. Give those a special rate of 0 under Rewards.')}
            </span>
          </span>
        </label>
      )}
      <Problem error={problem ?? save.error} />
      <FormButtons label={t('Save')} busy={save.isPending} />
    </form>
  );
}
