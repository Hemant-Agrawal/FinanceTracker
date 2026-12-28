import type { RewardCard, RewardCycle, RewardKind, RewardOffer } from '@financetracker/contract';
import { BadgePercent, Gift, Star, Trash2, Trophy } from 'lucide-react';
import { useDeferredValue, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import {
  useAddRewardEntry,
  useBestCards,
  useCategories,
  useCurrentUser,
  useRemoveRewardEntry,
  useRewardCycles,
  useRewardEntries,
  useRewards,
} from '@/data/api';
import { useChosenSpace } from '@/data/space';
import { formatDay, formatFullDay, today } from '@/lib/date';
import { parseMoney, typedMoney } from '@/lib/money';
import { usePreferences } from '@/lib/preferences';
import { NotFoundPage } from '@/pages/not-found';
import { RewardForm } from '@/pages/reward-form';
import { Amount } from '@/ui/amount';
import { Button, LINK_BUTTON } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { DayChips, FormButtons, IconTile } from '@/ui/entry-parts';
import { Field, Problem, SelectField } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';

const number = new Intl.NumberFormat('en-IN');

/** Cashback is money. Points are counted, and hidden together with the amounts. */
function Reward({ kind, value, className }: { kind: RewardKind; value: number; className?: string }) {
  const { amountsHidden } = usePreferences();
  if (kind === 'cashback') return <Amount value={value} className={className} />;
  return (
    <span className={className}>
      {amountsHidden ? '••••' : number.format(value)} {value === 1 ? 'point' : 'points'}
    </span>
  );
}

type Open = { card: RewardCard; view: 'rates' | 'received' | 'used' | 'history' };
const TITLES: Record<Open['view'], string> = {
  rates: 'Rates of',
  received: 'What the bank gave for',
  used: 'Use points of',
  history: 'Rewards of',
};

/** What credit cards give back, and which one to use. */
export function RewardsPage() {
  const { features } = useCurrentUser();
  const space = useChosenSpace();
  const { data, error } = useRewards(space);
  const [open, setOpen] = useState<Open>();
  if (!features.rewards) return <NotFoundPage />;
  const withRates = data?.filter(card => card.plan) ?? [];
  const without = data?.filter(card => !card.plan) ?? [];
  const close = () => setOpen(undefined);
  return (
    <div className="flex max-w-4xl flex-col gap-4 pb-4">
      <h1 className="text-title font-bold">Card rewards</h1>
      <Problem error={error} />
      {!data && !error && <div aria-busy="true" aria-label="Loading" className="skeleton h-60 rounded-card" />}
      {data?.length === 0 && (
        <div className="rounded-card border border-line bg-surface">
          <Message
            icon={Gift}
            title="Add a credit card first"
            action={
              <Link to="/accounts" className={LINK_BUTTON}>
                Go to Accounts
              </Link>
            }
          >
            Add it as an account of the kind card. Then enter what it gives back, and see what you earn with each
            payment.
          </Message>
        </div>
      )}
      {withRates.length > 0 && <Picker cards={withRates} />}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {withRates.map(card => (
          <CardRewards key={card.accountId} card={card} onOpen={view => setOpen({ card, view })} />
        ))}
      </div>
      {without.length > 0 && (
        <Section title={withRates.length > 0 ? 'Cards without rates' : 'Which of your cards gives something back?'}>
          {without.map(card => (
            <div key={card.accountId} className="flex items-center gap-3 px-4 py-2.5">
              <IconTile icon={BadgePercent} tint={0} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{card.account}</p>
                <p className="text-small text-muted">{card.spaceName}</p>
              </div>
              {card.canEdit && (
                <Button aria-label={`Add rates for ${card.account}`} onClick={() => setOpen({ card, view: 'rates' })}>
                  Add rates
                </Button>
              )}
            </div>
          ))}
        </Section>
      )}
      <Dialog
        title={open ? `${TITLES[open.view]} ${open.card.account}` : ''}
        open={open !== undefined}
        onOpenChange={close}
      >
        {open?.view === 'rates' && <RewardForm card={open.card} onDone={close} />}
        {open?.view === 'received' && <ReceivedForm card={open.card} onDone={close} />}
        {open?.view === 'used' && <UsedForm card={open.card} onDone={close} />}
        {open?.view === 'history' && <History card={open.card} />}
      </Dialog>
    </div>
  );
}

const USUAL_AMOUNT = '1000';

function Picker({ cards }: { cards: RewardCard[] }) {
  const { spaces } = useCurrentUser();
  const space = useChosenSpace();
  const own = spaces.find(item => (space === 'all' ? item.kind === 'private' : item.id === space));
  const categories = useCategories(own?.id ?? '');
  const [category, setCategory] = useState('');
  const [text, setText] = useState('');
  const [amountText, setAmountText] = useState(USUAL_AMOUNT);
  // Typing stays quick while the list catches up.
  const amount = Math.max(0, parseMoney(useDeferredValue(amountText)) ?? 0);
  const { data, error } = useBestCards({ space, category, text: useDeferredValue(text), amount });
  return (
    <Section title="Which card should I use?">
      <div className="grid gap-3 px-4 py-4 sm:grid-cols-3">
        <SelectField label="For" value={category} onChange={event => setCategory(event.target.value)}>
          <option value="">Anything</option>
          {categories.data?.expense.map(name => (
            <option key={name}>{name}</option>
          ))}
        </SelectField>
        <Field
          label="At (optional)"
          autoComplete="off"
          maxLength={100}
          placeholder="Swiggy"
          value={text}
          onChange={event => setText(event.target.value)}
        />
        <Field
          label="Amount, in ₹"
          inputMode="decimal"
          autoComplete="off"
          value={amountText}
          onChange={event => setAmountText(event.target.value)}
        />
      </div>
      <Problem error={error} />
      {amount > 0 && data && (
        <ol aria-label="Best first" className="divide-y divide-line border-t border-line">
          {data.map((offer, index) => (
            <Offer key={offer.accountId} offer={offer} amount={amount} isBest={index === 0 && offer.worth > 0} />
          ))}
        </ol>
      )}
      {cards.length === 1 && (
        <p className="border-t border-line px-4 py-3 text-small text-muted">
          Enter the rates of your other cards too, to compare them.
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
          {offer.account}
          {isBest && <span className="ml-2 text-small text-accent">Best</span>}
        </p>
        <p className="text-small text-muted">
          {offer.label}
          {offer.left !== null && (
            <>
              , <Reward kind={offer.kind} value={offer.left} /> left until the limit
            </>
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

function CardRewards({ card, onOpen }: { card: RewardCard; onOpen: (view: Open['view']) => void }) {
  const { plan, now, last, points } = card;
  if (!plan || !now) return null;
  const { kind } = plan;
  const isUnchecked = last !== null && last.earned > 0 && last.received === null;
  return (
    <section aria-label={card.account} className="rounded-card border border-line bg-surface">
      <div className="p-4">
        <h2 className="truncate text-section font-semibold">{card.account}</h2>
        <p className="text-small text-muted">
          Since {formatDay(now.from)}, <Amount value={now.spent} /> spent
        </p>
        <Reward kind={kind} value={now.earned} className="mt-2 block text-title font-semibold" />
        <p className="text-small text-muted">
          earned in this statement
          {kind === 'points' && (
            <>
              , worth about <Amount value={now.worth} />
            </>
          )}
        </p>
        <Parts cycle={now} kind={kind} />
        {now.lost > 0 && (
          <p className="mt-2 text-small text-due">
            <Reward kind={kind} value={now.lost} /> lost to limits. Another card may give more now.
          </p>
        )}
      </div>
      {last && (last.earned > 0 || last.received !== null) && (
        <div className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3">
          <div className="min-w-0 flex-1 basis-40">
            <p>
              Statement of {formatDay(last.to)}: <Reward kind={kind} value={last.earned} className="font-semibold" />{' '}
              expected
            </p>
            <Received cycle={last} kind={kind} />
          </div>
          {card.canEdit && isUnchecked && (
            <Button small onClick={() => onOpen('received')}>
              Enter what came
            </Button>
          )}
        </div>
      )}
      {points && (
        <div className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3">
          <div className="min-w-0 flex-1 basis-40">
            <p>
              <Reward kind="points" value={points.balance} className="font-semibold" /> to use, worth{' '}
              <Amount value={points.worth} />
            </p>
            {points.next && (
              <p className="text-small text-muted">
                <Reward kind="points" value={points.next.amount} /> expire on {formatFullDay(points.next.on)}
              </p>
            )}
          </div>
          {card.canEdit && points.balance > 0 && (
            <Button small onClick={() => onOpen('used')}>
              I used some
            </Button>
          )}
        </div>
      )}
      <div className="flex flex-wrap gap-2 border-t border-line px-4 py-3">
        <Button small onClick={() => onOpen('history')}>
          Past statements
        </Button>
        {card.canEdit && (
          <Button small onClick={() => onOpen('rates')}>
            Change rates
          </Button>
        )}
        {card.canEdit && !isUnchecked && kind === 'points' && (
          <Button small onClick={() => onOpen('received')}>
            Add points
          </Button>
        )}
      </div>
    </section>
  );
}

function Parts({ cycle, kind }: { cycle: RewardCycle; kind: RewardKind }) {
  return (
    <ul className="mt-3 flex flex-col gap-2.5">
      {cycle.parts.map(part => {
        const used = part.cap === null ? 0 : Math.min(100, Math.max(0, (part.earned / part.cap) * 100));
        return (
          <li key={part.label}>
            <div className="flex justify-between gap-3">
              <span className="min-w-0 truncate">{part.label}</span>
              <span className="shrink-0">
                <Reward kind={kind} value={part.earned} />
                {part.cap !== null && (
                  <span className="text-muted">
                    {' '}
                    of <Reward kind={kind} value={part.cap} />
                  </span>
                )}
              </span>
            </div>
            {part.cap !== null && (
              <span
                role="progressbar"
                aria-label={`Limit of ${part.label}`}
                aria-valuenow={Math.round(used)}
                aria-valuemin={0}
                aria-valuemax={100}
                className="mt-1 block h-1.5 w-full overflow-hidden rounded-full bg-hover"
              >
                <span
                  className={`block h-full rounded-full ${used >= 100 ? 'bg-due-mark' : 'bg-accent'}`}
                  style={{ width: `${used}%` }}
                />
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Compares what the bank gave with what was expected. */
function Received({ cycle, kind }: { cycle: RewardCycle; kind: RewardKind }) {
  if (cycle.received === null) return <p className="text-small text-muted">Not compared with the bank yet</p>;
  const missing = cycle.earned - cycle.received;
  return (
    <p className={`text-small ${missing > 0 ? 'text-due' : 'text-muted'}`}>
      The bank gave <Reward kind={kind} value={cycle.received} />
      {missing > 0 && (
        <>
          , <Reward kind={kind} value={missing} /> less
        </>
      )}
      {missing < 0 && (
        <>
          , <Reward kind={kind} value={-missing} /> more
        </>
      )}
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
    if (amount === null || amount < 0) return setProblem('Enter a number, or 0 if nothing came.');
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
          Expected for the statement of {formatFullDay(cycle.to)}:{' '}
          <Reward kind={kind} value={cycle.earned} className="font-semibold" />
        </p>
      )}
      <Field
        label={kind === 'cashback' ? 'The bank gave, in ₹' : 'Points you got'}
        name="amount"
        inputMode="decimal"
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
          They are for that statement
        </label>
      )}
      <DayChips legend="When did they come?" value={day} onChange={setDay} max={today()} />
      {kind === 'points' && (
        <Field
          label="They expire on (optional)"
          name="expiresOn"
          type="date"
          min={day}
          hint={
            card.plan!.validMonths
              ? `Without a day, ${card.plan!.validMonths} months after they came.`
              : 'You are told a month before.'
          }
        />
      )}
      <p className="text-small text-muted">
        This only compares. It adds no transaction: cashback appears when you import the statement, or add it as income.
      </p>
      <Problem error={problem ?? add.error} />
      <FormButtons label="Save" busy={add.isPending} />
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
    if (!amount) return setProblem('Enter how many points you used.');
    setProblem(undefined);
    add.mutate({ date: day, kind: 'used', amount, cycle: null, expiresOn: null }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <Field
        label="Points you used"
        name="amount"
        inputMode="numeric"
        autoComplete="off"
        required
        hint="Those that expire first are taken first."
      />
      <DayChips value={day} onChange={setDay} max={today()} />
      <Problem error={problem ?? add.error} />
      <FormButtons label="Save" busy={add.isPending} />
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
      {!cycles.data && !cycles.error && <div aria-busy="true" aria-label="Loading" className="skeleton h-40" />}
      <ul className="divide-y divide-line">
        {cycles.data?.map(cycle => (
          <li key={cycle.to} className="flex items-start justify-between gap-3 py-2.5">
            <div className="min-w-0">
              <p className="font-semibold">
                {formatDay(cycle.from)} to {formatDay(cycle.to)}
              </p>
              <p className="text-small text-muted">
                <Amount value={cycle.spent} /> spent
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
      <p className="text-small text-muted">Past statements are worked out with the rates of today.</p>
      {entries.data && entries.data.length > 0 && (
        <section aria-label="What you entered">
          <h3 className="mb-1 font-semibold">What you entered</h3>
          <ul className="divide-y divide-line">
            {entries.data.map(entry => (
              <li key={entry.id} className="flex items-center gap-3 py-2">
                <div className="min-w-0 flex-1">
                  <p>{entry.kind === 'received' ? 'Received' : 'Used'}</p>
                  <p className="text-small text-muted">
                    {formatFullDay(entry.date)}
                    {entry.expiresOn && `, valid until ${formatFullDay(entry.expiresOn)}`}
                  </p>
                </div>
                <Reward kind={kind} value={entry.amount} className="shrink-0 font-semibold" />
                {card.canEdit && (
                  <Button
                    small
                    icon
                    look="quiet"
                    aria-label={`Remove entry of ${formatFullDay(entry.date)}`}
                    disabled={remove.isPending}
                    onClick={() => window.confirm('Remove this entry?') && remove.mutate(entry.id)}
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
