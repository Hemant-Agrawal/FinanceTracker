import type { RewardCard, RewardCycle, RewardKind, RewardOffer, RewardPlan, RewardRate } from '@richebutler/contract';
import { AccountLink } from '@/ui/account-link';
import { BadgePercent, Settings2, Star, Trash2, Trophy } from 'lucide-react';
import { useDeferredValue, useState, type FormEvent } from 'react';
import {
  useAddRewardEntry,
  useBestCards,
  useCategories,
  useCurrentUser,
  useRemoveRewardEntry,
  useRewardCycles,
  useRewardEntries,
} from '@/data/api';
import { formatDay, formatFullDay, today } from '@/lib/date';
import { parseMoney, typedMoney } from '@/lib/money';
import { RewardForm } from '@/pages/reward-form';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { FormButtons } from '@/ui/entry-parts';
import { DayField } from '@/ui/day-field';
import { IconTile } from '@/ui/icon-tile';
import { Field, Problem, SelectField } from '@/ui/field';
import { Reward } from '@/ui/reward';
import { Section } from '@/ui/section';
import { rich, t, translated } from '@/lib/i18n';
import { categoryTitle, categoryTitles } from '@/lib/wording';

type View = 'rates' | 'received' | 'used' | 'history';
const TITLES: Record<View, string> = {
  rates: t('Rates of'),
  received: t('What the bank gave for'),
  used: t('Use points of'),
  history: t('Rewards of'),
};

/** What one card gives back, on the page of that card. Its rates are entered here too. */
export function RewardsSection({ card, statementDay }: { card: RewardCard; statementDay: number | null }) {
  const [view, setView] = useState<View>();
  const close = () => setView(undefined);
  return (
    <Section
      title={t('Rewards')}
      action={
        card.canEdit &&
        card.plan && (
          <Button small onClick={() => setView('rates')}>
            <Settings2 size={14} aria-hidden="true" />
            {t('Change rates')}
          </Button>
        )
      }
    >
      {card.plan ? <CardRewards card={card} onOpen={setView} /> : <Start card={card} onOpen={() => setView('rates')} />}
      <Dialog title={view ? `${TITLES[view]} ${card.account}` : ''} open={view !== undefined} onOpenChange={close}>
        {view === 'rates' && <RewardForm card={card} statementDay={statementDay} onDone={close} />}
        {view === 'received' && <ReceivedForm card={card} onDone={close} />}
        {view === 'used' && <UsedForm card={card} onDone={close} />}
        {view === 'history' && <History card={card} />}
      </Dialog>
    </Section>
  );
}

const STEPS = [
  {
    title: t('Enter the rates once'),
    text: t(
      'Choose Add rates on a card, and copy from the page of your bank: such as 1% on everything, 5% on eating out.'
    ),
  },
  {
    title: t('Pay as usual'),
    text: t('Add or import your payments. Each one gets the rate of its category or shop by itself.'),
  },
  {
    title: t('See what you earn'),
    text: t('Each payment shows its cashback or points, and the card what a whole bill gives.'),
  },
];

/** For a card without rates: what they are good for, and the way to enter them. */
function Start({ card, onOpen }: { card: RewardCard; onOpen: () => void }) {
  return (
    <div className="flex flex-col items-start gap-4 p-4">
      <ol className="flex flex-col gap-3">
        {STEPS.map(({ title, text }, index) => (
          <li key={title} className="flex gap-3">
            <span
              aria-hidden="true"
              className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-soft font-semibold text-accent"
            >
              {index + 1}
            </span>
            <span>
              <span className="block font-semibold">{title}</span>
              <span className="block text-muted">{text}</span>
            </span>
          </li>
        ))}
      </ol>
      {card.canEdit && (
        <Button look="main" onClick={onOpen}>
          <BadgePercent size={16} aria-hidden="true" />
          {t('Add rates')}
        </Button>
      )}
    </div>
  );
}

const USUAL_AMOUNT = '1000';

/** The question behind it: which card to use now. */
export function CardPicker({ cards }: { cards: RewardCard[] }) {
  const { spaces } = useCurrentUser();
  const own = spaces.find(item => item.kind === 'private');
  const categories = useCategories(own?.id ?? '');
  const [category, setCategory] = useState('');
  const [text, setText] = useState('');
  const [amountText, setAmountText] = useState(USUAL_AMOUNT);
  // Typing stays quick while the list catches up.
  const amount = Math.max(0, parseMoney(useDeferredValue(amountText)) ?? 0);
  const { data, error } = useBestCards({ space: 'all', category, text: useDeferredValue(text), amount });
  return (
    <Section title={t('Which card should I use?')}>
      <div className="grid gap-3 px-4 py-4 sm:grid-cols-3 lg:grid-cols-1">
        <SelectField label={t('For')} value={category} onChange={event => setCategory(event.target.value)}>
          <option value="">{t('Anything')}</option>
          {categories.data?.expense.map(name => (
            <option key={name} value={name}>
              {categoryTitle(name)}
            </option>
          ))}
        </SelectField>
        <Field
          label={t('At (optional)')}
          autoComplete="off"
          maxLength={100}
          placeholder={t('Swiggy')}
          value={text}
          onChange={event => setText(event.target.value)}
        />
        <Field
          label={t('Amount, in ₹')}
          money
          autoComplete="off"
          value={amountText}
          onChange={event => setAmountText(event.target.value)}
        />
      </div>
      <Problem error={error} />
      {amount > 0 && data && (
        <ol aria-label={t('Best first')} className="divide-y divide-line border-t border-line">
          {data.map((offer, index) => (
            <Offer key={offer.accountId} offer={offer} amount={amount} isBest={index === 0 && offer.worth > 0} />
          ))}
        </ol>
      )}
      {cards.length === 1 && (
        <p className="border-t border-line px-4 py-3 text-small text-muted">
          {t('Enter the rates of your other cards too, to compare them.')}
        </p>
      )}
    </Section>
  );
}

function Offer({ offer, amount, isBest }: { offer: RewardOffer; amount: number; isBest: boolean }) {
  const percent = (offer.worth / amount) * 100;
  return (
    <li className={`flex items-center gap-3 px-4 py-2.5 ${isBest ? 'bg-accent-soft' : ''}`}>
      <IconTile icon={isBest ? Trophy : offer.kind === 'points' ? Star : BadgePercent} tint={isBest ? 3 : 0} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">
          <AccountLink id={offer.accountId}>{offer.account}</AccountLink>
          {isBest && <span className="ml-2 text-small text-accent">{t('Best')}</span>}
        </p>
        <p className="text-small text-muted">
          {categoryTitles(translated(offer.label))}
          {offer.left !== null && (
            <>{rich(', {reward} left until the limit', { reward: <Reward kind={offer.kind} value={offer.left} /> })}</>
          )}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <Amount value={offer.worth} className="block font-semibold" />
        <span className="block text-small text-muted">
          {offer.kind === 'points' ? <Reward kind="points" value={offer.earned} /> : `${percent.toFixed(1)}%`}
        </span>
      </div>
    </li>
  );
}

function CardRewards({ card, onOpen }: { card: RewardCard; onOpen: (view: View) => void }) {
  const { plan, now, last, points } = card;
  if (!plan || !now) return null;
  const { kind } = plan;
  const isUnchecked = last !== null && last.earned > 0 && last.received === null;
  return (
    <>
      <div className="p-4">
        <p className="text-small text-muted">{t('Earned in this statement')}</p>
        <Reward kind={kind} value={now.earned} className="block text-title font-semibold text-gain" />
        <p className="text-small text-muted">
          {rich('{from} to {to}, {amount} spent', {
            from: formatDay(now.from),
            to: formatDay(now.to),
            amount: <Amount value={now.spent} />,
          })}
          {kind === 'points' && <>{rich(', worth about {amount}', { amount: <Amount value={now.worth} /> })}</>}
        </p>
        <Parts cycle={now} plan={plan} />
        {now.lost > 0 && (
          <p className="mt-2 text-small text-due">
            {rich('{reward} lost to limits. Another card may give more now.', {
              reward: <Reward kind={kind} value={now.lost} />,
            })}
          </p>
        )}
      </div>
      {last && (last.earned > 0 || last.received !== null) && (
        <div className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3">
          <div className="min-w-0 flex-1 basis-40">
            <p>
              {rich('Statement of {to}: {reward} expected', {
                to: formatDay(last.to),
                reward: <Reward kind={kind} value={last.earned} className="font-semibold" />,
              })}
            </p>
            <Received cycle={last} kind={kind} />
          </div>
          {card.canEdit && isUnchecked && (
            <Button small onClick={() => onOpen('received')}>
              {t('Enter what came')}
            </Button>
          )}
        </div>
      )}
      {points && (
        <div className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3">
          <div className="min-w-0 flex-1 basis-40">
            <p>
              {rich('{reward} to use, worth {amount}', {
                reward: <Reward kind="points" value={points.balance} className="font-semibold" />,
                amount: <Amount value={points.worth} />,
              })}
            </p>
            {points.next && (
              <p className="text-small text-muted">
                {rich('{reward} expire on {on}', {
                  reward: <Reward kind="points" value={points.next.amount} />,
                  on: formatFullDay(points.next.on),
                })}
              </p>
            )}
          </div>
          {card.canEdit && points.balance > 0 && (
            <Button small onClick={() => onOpen('used')}>
              {t('I used some')}
            </Button>
          )}
        </div>
      )}
      <div className="flex flex-wrap gap-2 border-t border-line px-4 py-3">
        <Button small onClick={() => onOpen('history')}>
          {t('Past statements')}
        </Button>
        {card.canEdit && !isUnchecked && kind === 'points' && (
          <Button small onClick={() => onOpen('received')}>
            {t('Add points')}
          </Button>
        )}
      </div>
    </>
  );
}

/** Such as "5%" or "4 points for every ₹150". */
function RateText({ rate, kind }: { rate: RewardRate; kind: RewardKind }) {
  if (kind === 'cashback') return `${Number(((rate.earn / rate.per) * 100).toFixed(2))}%`;
  return rich('{points} for every {amount}', {
    points: <Reward kind="points" value={rate.earn} />,
    amount: <Amount value={rate.per} />,
  });
}

/** How it was worked out: what was spent, at which rate, and what that gave. */
function Parts({ cycle, plan }: { cycle: RewardCycle; plan: RewardPlan }) {
  const { kind } = plan;
  if (cycle.parts.length === 0) {
    return (
      <p className="mt-3 rounded-control bg-hover px-3 py-2 text-muted">
        {t('No payment with this card in this statement yet.')}
      </p>
    );
  }
  return (
    <table className="mt-3 w-full">
      <caption className="sr-only">{t('How it was worked out')}</caption>
      <thead>
        <tr className="text-small text-muted">
          <th scope="col" className="pb-1 text-left font-medium">
            {t('Paid for')}
          </th>
          <th scope="col" className="pb-1 pl-3 text-right font-medium">
            {t('Spent')}
          </th>
          <th scope="col" className="pb-1 pl-3 text-right font-medium">
            {t('Earned')}
          </th>
        </tr>
      </thead>
      <tbody>
        {cycle.parts.map(part => {
          const label = categoryTitles(translated(part.label));
          const used = part.cap === null ? 0 : Math.min(100, Math.max(0, (part.earned / part.cap) * 100));
          return (
            <tr key={part.label} className="border-t border-line align-top">
              <td className="py-2">
                <span className="block font-medium wrap-anywhere">{label}</span>
                <span className="block text-small text-muted">
                  <RateText rate={plan.rules.find(rule => rule.label === part.label) ?? plan} kind={kind} />
                  {part.cap !== null && (
                    <>{rich(', at most {reward}', { reward: <Reward kind={kind} value={part.cap} /> })}</>
                  )}
                </span>
                {part.cap !== null && (
                  <span
                    role="progressbar"
                    aria-label={t('Limit of {label}', { label })}
                    aria-valuenow={Math.round(used)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="mt-1.5 block h-1.5 w-full max-w-48 overflow-hidden rounded-full bg-hover"
                  >
                    <span
                      className={`block h-full rounded-full ${used >= 100 ? 'bg-due-mark' : 'bg-accent'}`}
                      style={{ width: `${used}%` }}
                    />
                  </span>
                )}
              </td>
              <td className="py-2 pl-3 text-right whitespace-nowrap">
                <Amount value={part.spent} />
              </td>
              <td className="py-2 pl-3 text-right font-semibold whitespace-nowrap">
                <Reward kind={kind} value={part.earned} />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** Compares what the bank gave with what was expected. */
function Received({ cycle, kind }: { cycle: RewardCycle; kind: RewardKind }) {
  if (cycle.received === null) return <p className="text-small text-muted">{t('Not compared with the bank yet')}</p>;
  const missing = cycle.earned - cycle.received;
  return (
    <p className={`text-small ${missing > 0 ? 'text-due' : 'text-muted'}`}>
      {rich('The bank gave {reward}', { reward: <Reward kind={kind} value={cycle.received} /> })}
      {missing > 0 && <>{rich(', {reward} less', { reward: <Reward kind={kind} value={missing} /> })}</>}
      {missing < 0 && <>{rich(', {reward} more', { reward: <Reward kind={kind} value={-missing} /> })}</>}
    </p>
  );
}

interface FormProps {
  card: RewardCard;
  onDone: () => void;
}

const readReward = (kind: RewardKind, text: string) => {
  if (kind === 'cashback') return parseMoney(text);
  const clean = text.replace(/,/g, '').trim();
  return /^\d{1,9}$/.test(clean) ? Number(clean) : null;
};

/** For the statement before, or any points such as a welcome gift. */
function ReceivedForm({ card, onDone }: FormProps) {
  const { kind } = card.plan!;
  const add = useAddRewardEntry(card.accountId);
  const cycle = card.last && card.last.received === null && card.last.earned > 0 ? card.last : null;
  const [forCycle, setForCycle] = useState(cycle !== null);
  const [day, setDay] = useState(today());
  const [problem, setProblem] = useState<string>();
  const start = cycle ? (kind === 'cashback' ? typedMoney(cycle.earned) : String(cycle.earned)) : '';
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const amount = readReward(kind, String(form.get('amount')));
    if (amount === null || amount < 0) return setProblem(t('Enter a number, or 0 if nothing came.'));
    setProblem(undefined);
    add.mutate(
      {
        date: day,
        kind: 'received',
        amount,
        cycle: forCycle ? cycle!.to : null,
        expiresOn: String(form.get('expiresOn') ?? '') || null,
      },
      { onSuccess: onDone }
    );
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      {cycle && (
        <p>
          {rich('Expected for the statement of {to}: {reward}', {
            to: formatFullDay(cycle.to),
            reward: <Reward kind={kind} value={cycle.earned} className="font-semibold" />,
          })}
        </p>
      )}
      <Field
        label={kind === 'cashback' ? t('The bank gave, in ₹') : t('Points you got')}
        name="amount"
        inputMode="decimal"
        money={kind === 'cashback'}
        autoComplete="off"
        required
        defaultValue={start}
      />
      {cycle && kind === 'points' && (
        <label className="flex min-h-6 cursor-pointer items-center gap-2.5">
          <input
            type="checkbox"
            checked={forCycle}
            onChange={event => setForCycle(event.target.checked)}
            className="size-4 shrink-0 accent-(--accent)"
          />
          {t('They are for that statement')}
        </label>
      )}
      <DayField label={t('When did they come?')} value={day} onChange={setDay} max={today()} />
      {kind === 'points' && (
        <DayField
          look="field"
          label={t('They expire on (optional)')}
          name="expiresOn"
          optional
          quick={[]}
          min={day}
          hint={
            card.plan!.validMonths
              ? t('Without a day, {validMonths} months after they came.', { validMonths: card.plan!.validMonths })
              : t('You are told a month before.')
          }
        />
      )}
      <p className="text-small text-muted">
        {t(
          'This only compares. It adds no transaction: cashback appears when you import the statement, or add it as income.'
        )}
      </p>
      <Problem error={problem ?? add.error} />
      <FormButtons label={t('Save')} busy={add.isPending} />
    </form>
  );
}

function UsedForm({ card, onDone }: FormProps) {
  const add = useAddRewardEntry(card.accountId);
  const [day, setDay] = useState(today());
  const [problem, setProblem] = useState<string>();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const amount = readReward('points', String(new FormData(event.currentTarget).get('amount')));
    if (!amount) return setProblem(t('Enter how many points you used.'));
    setProblem(undefined);
    add.mutate({ date: day, kind: 'used', amount, cycle: null, expiresOn: null }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <Field
        label={t('Points you used')}
        name="amount"
        inputMode="numeric"
        autoComplete="off"
        required
        hint={t('Those that expire first are taken first.')}
      />
      <DayField value={day} onChange={setDay} max={today()} />
      <Problem error={problem ?? add.error} />
      <FormButtons label={t('Save')} busy={add.isPending} />
    </form>
  );
}

function History({ card }: { card: RewardCard }) {
  const { kind } = card.plan!;
  const cycles = useRewardCycles(card.accountId);
  const entries = useRewardEntries(card.accountId);
  const remove = useRemoveRewardEntry();
  return (
    <div className="flex flex-col gap-5">
      <Problem error={cycles.error ?? entries.error ?? remove.error} />
      {!cycles.data && !cycles.error && <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-40" />}
      <ul className="divide-y divide-line">
        {cycles.data?.map(cycle => (
          <li key={cycle.to} className="flex items-start justify-between gap-3 py-2.5">
            <div className="min-w-0">
              <p className="font-semibold">
                {rich('{from} to {to}', { from: formatDay(cycle.from), to: formatDay(cycle.to) })}
              </p>
              <p className="text-small text-muted">
                {rich('{amount} spent', { amount: <Amount value={cycle.spent} /> })}
              </p>
              {cycle.received !== null && <Received cycle={cycle} kind={kind} />}
            </div>
            <div className="shrink-0 text-right">
              <Reward kind={kind} value={cycle.earned} className="block font-semibold" />
              {kind === 'points' && (
                <span className="block text-small text-muted">
                  <Amount value={cycle.worth} />
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
      <p className="text-small text-muted">{t('Past statements are worked out with the rates of today.')}</p>
      {entries.data && entries.data.length > 0 && (
        <section aria-label={t('What you entered')}>
          <h3 className="mb-1 font-semibold">{t('What you entered')}</h3>
          <ul className="divide-y divide-line">
            {entries.data.map(entry => (
              <li key={entry.id} className="flex items-center gap-3 py-2">
                <div className="min-w-0 flex-1">
                  <p>{entry.kind === 'received' ? t('Received') : t('Used')}</p>
                  <p className="text-small text-muted">
                    {formatFullDay(entry.date)}
                    {entry.expiresOn && t(', valid until {expiresOn}', { expiresOn: formatFullDay(entry.expiresOn) })}
                  </p>
                </div>
                <Reward kind={kind} value={entry.amount} className="shrink-0 font-semibold" />
                {card.canEdit && (
                  <Button
                    small
                    icon
                    look="quiet"
                    aria-label={t('Remove entry of {date}', { date: formatFullDay(entry.date) })}
                    disabled={remove.isPending}
                    onClick={() => window.confirm(t('Remove this entry?')) && remove.mutate(entry.id)}
                  >
                    <Trash2 size={14} />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
