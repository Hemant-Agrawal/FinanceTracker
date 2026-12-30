import { Split } from '@/ui/page';
import { AccountLink } from '@/ui/account-link';
import { MilestoneChip, MilestoneRow, Milestones, Result, Upcoming } from '@/pages/calendar-parts';
import { PillTabs } from '@/ui/pill-tabs';
import type { CalendarDay, CalendarMonth, ExpectedItem, Milestone } from '@richebutler/contract';
import { CalendarClock, ChevronLeft, ChevronRight, CircleCheck, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useCalendar, useCurrentUser, useMilestones } from '@/data/api';
import {
  addDays,
  addMonths,
  daysBetween,
  formatDay,
  formatFullDay,
  formatMonth,
  today,
  WEEKDAYS,
  weekdayOf,
} from '@/lib/date';
import { PHONE, useMedia } from '@/lib/media';
import { PayDialog } from '@/pages/bill-parts';
import { NotFoundPage } from '@/pages/not-found';
import { Amount, RollingAmount } from '@/ui/amount';
import { Button, LINK_BUTTON } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Problem } from '@/ui/field';
import { LineChart } from '@/ui/line-chart';
import { Message } from '@/ui/message';
import { SwitchRow } from '@/ui/switch-row';
import { rich, t } from '@/lib/i18n';
import { SharedMark } from '@/ui/shared-mark';
import { Afford } from '@/pages/afford';

/** What comes, what goes, and whether it is enough: from bills, SIPs, expected income and usual spending. */
export function CalendarPage() {
  const { features } = useCurrentUser();
  const isPhone = useMedia(PHONE);
  const [params, setParams] = useSearchParams();
  const month = /^20\d\d-(0[1-9]|1[0-2])$/.exec(params.get('month') ?? '')?.[0] ?? today().slice(0, 7);
  const [everyday, setEveryday] = useState(true);
  const [opened, setOpened] = useState<string>();
  const [paying, setPaying] = useState<string>();
  const week = params.get('view') === 'week' ? (dayOf(params.get('day')) ?? today()) : undefined;
  const { data, error, isPlaceholderData } = useCalendar('all', month, everyday, week);
  const [first, last] = [data?.days[0]?.date, data?.days.at(-1)?.date];
  const milestones = useMilestones(first, last).data ?? [];
  if (!features.bills) return <NotFoundPage />;
  const step = (count: number) =>
    setParams(
      week ? { view: 'week', day: addDays(week, 7 * count) } : { month: addMonths(`${month}-01`, count).slice(0, 7) }
    );
  /** The other view starts with the days that are on the screen. */
  const changeView = (view: View) => {
    const isNow = first !== undefined && last !== undefined && first <= today() && today() <= last;
    const from = isNow || !first ? today() : first;
    setParams(view === 'week' ? { view, day: from } : { month: from.slice(0, 7) });
  };
  const title = week && first && last ? `${formatDay(first)} – ${formatFullDay(last)}` : formatMonth(month);
  const isNow = week ? first !== undefined && first <= today() && today() <= last! : month === today().slice(0, 7);
  const day = data?.days.find(item => item.date === opened);

  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-title font-bold">{t('Calendar')}</h1>
        <PillTabs label={t('View')} value={week ? 'week' : 'month'} options={VIEWS} onChange={changeView} />
      </div>
      <Problem error={error} />
      {!data && !error && <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-80 rounded-card" />}
      {data && (
        <div aria-busy={isPlaceholderData} className={isPlaceholderData ? 'opacity-60' : ''}>
          <Split
            wide
            side={
              <>
                <Outlook data={data} everyday={everyday} onEveryday={setEveryday} />
                {data.lowest && <Afford />}
              </>
            }
          >
            <section aria-label={title} className="rounded-card border border-line bg-surface">
              <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
                <div className="flex items-center gap-1">
                  <Button small icon aria-label={t('Earlier')} onClick={() => step(-1)}>
                    <ChevronLeft size={16} />
                  </Button>
                  <h2 className="min-w-0 px-1 text-center sm:min-w-36 sm:px-2 text-section font-semibold">{title}</h2>
                  <Button small icon aria-label={t('Later')} onClick={() => step(1)}>
                    <ChevronRight size={16} />
                  </Button>
                </div>
                {!isNow && (
                  <Button small onClick={() => setParams(week ? { view: 'week' } : {})}>
                    {t('Today')}
                  </Button>
                )}
              </div>
              <Result data={data} />
              {isPhone ? (
                <DayList data={data} milestones={milestones} isWeek={week !== undefined} onOpen={setOpened} />
              ) : (
                <Grid data={data} milestones={milestones} isWeek={week !== undefined} onOpen={setOpened} />
              )}
            </section>
            <Milestones items={milestones} />
            <Upcoming items={data.items} onPay={setPaying} />
          </Split>
        </div>
      )}
      <Dialog
        title={day ? formatFullDay(day.date) : ''}
        open={day !== undefined}
        onOpenChange={() => setOpened(undefined)}
      >
        {day && data && (
          <DayDetails
            day={day}
            items={data.items.filter(item => item.date === day.date)}
            milestones={milestones.filter(item => item.date === day.date)}
            onPay={billId => {
              setOpened(undefined);
              setPaying(billId);
            }}
          />
        )}
      </Dialog>
      <PayDialog billId={paying} onClose={() => setPaying(undefined)} />
    </div>
  );
}

type View = 'month' | 'week';
const VIEWS: { value: View; label: string }[] = [
  { value: 'month', label: t('Month') },
  { value: 'week', label: t('Week') },
];
const dayOf = (text: string | null) => (/^20\d\d-\d\d-\d\d$/.test(text ?? '') ? text! : undefined);

interface OutlookProps {
  data: CalendarMonth;
  everyday: boolean;
  onEveryday: (on: boolean) => void;
}

/** The answer first: is there enough? */
function Outlook({ data, everyday, onEveryday }: OutlookProps) {
  const { lowest, short, ahead } = data;
  if (!lowest) {
    return (
      <section className="rounded-card border border-line bg-surface">
        <Message
          icon={CalendarClock}
          title={t('See what is coming')}
          action={
            <Link to="/accounts" className={LINK_BUTTON}>
              {t('Go to Accounts')}
            </Link>
          }
        >
          {t('Add a bank account or cash first. Then this shows what it holds on each of the next days.')}
        </Message>
      </section>
    );
  }
  const days = daysBetween(ahead[0]!.date, ahead.at(-1)!.date);
  return (
    <section aria-label={t('Ahead')} className="rounded-card border border-line bg-surface">
      <div className="p-5">
        <p className="text-muted">{rich('Lowest in the next {days} days, in bank and cash', { days })}</p>
        <RollingAmount
          value={lowest.balance}
          className={`mt-2 block text-hero font-semibold ${lowest.balance < 0 ? 'text-loss' : ''}`}
        />
        <p className="mt-2 text-small text-muted">{rich('On {date}', { date: formatFullDay(lowest.date) })}</p>
        <ul className="mt-3 flex flex-col gap-1.5">
          {short.map(item => (
            <li key={item.accountId} className="flex items-start gap-2">
              <TriangleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-due" />
              <span>
                {rich(
                  item.because
                    ? '{strong} would be {amount} short on {date}, when {because} is due.'
                    : '{strong} would be {amount} short on {date}.',
                  {
                    strong: (
                      <AccountLink id={item.accountId} className="font-bold">
                        {item.name}
                      </AccountLink>
                    ),
                    amount: <Amount value={item.by} className="font-semibold" />,
                    date: formatDay(item.date),
                    because: item.because,
                  }
                )}
              </span>
            </li>
          ))}
          {short.length === 0 && (
            <li className="flex items-start gap-2">
              <CircleCheck size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-gain" />
              {t('Every account has enough for what is planned.')}
            </li>
          )}
        </ul>
        <div className="mt-4">
          <LineChart
            title={t('Expected balance until {date}', { date: formatFullDay(ahead.at(-1)!.date) })}
            points={ahead.map(point => ({ label: formatDay(point.date), value: point.balance }))}
          >
            {rich('{date} to {date2}. An estimate, not a promise.', {
              date: formatDay(ahead[0]!.date),
              date2: formatDay(ahead.at(-1)!.date),
            })}
          </LineChart>
        </div>
      </div>
      <div className="border-t border-line">
        <SwitchRow
          label={t('Count everyday spending too')}
          description={
            data.everyday > 0 ? (
              <>
                {rich('About {amount} a day, from your last three months, without bills.', {
                  amount: <Amount value={data.everyday} />,
                })}
              </>
            ) : (
              t('Food, fuel and such, as in your last three months. Nothing is counted now.')
            )
          }
          checked={everyday}
          onChange={onEveryday}
        />
      </div>
    </section>
  );
}

interface DaysProps {
  data: CalendarMonth;
  milestones: Milestone[];
  /** With room for everything on each day. */
  isWeek: boolean;
  onOpen: (date: string) => void;
}

function Grid({ data, milestones, isWeek, onOpen }: DaysProps) {
  const blanks = weekdayOf(data.days[0]!.date);
  const after = 6 - weekdayOf(data.days.at(-1)!.date);
  return (
    <div className="p-3">
      <div aria-hidden="true" className="grid grid-cols-7 pb-1 text-center text-small text-muted">
        {WEEKDAYS.map(name => (
          <span key={name}>{name}</span>
        ))}
      </div>
      <ul className="grid grid-cols-7 gap-px overflow-hidden rounded-control border border-line bg-line">
        {Array.from({ length: blanks }, (_, index) => (
          <li key={index} aria-hidden="true" className="bg-surface" />
        ))}
        {data.days.map(day => (
          <li key={day.date} className="bg-surface">
            <Cell
              day={day}
              items={data.items.filter(item => item.date === day.date)}
              milestones={milestones.filter(item => item.date === day.date)}
              isWeek={isWeek}
              onOpen={onOpen}
            />
          </li>
        ))}
        {Array.from({ length: after }, (_, index) => (
          <li key={index} aria-hidden="true" className="bg-surface" />
        ))}
      </ul>
    </div>
  );
}

/** With more refunds than spending on a day, money came back. */
const spentText = (spent: number) =>
  spent < 0
    ? rich('{amount} came back', { amount: <Amount value={-spent} /> })
    : rich('{amount} spent', { amount: <Amount value={spent} /> });

const SHOWN = 2;

interface CellProps extends Pick<DaysProps, 'milestones' | 'isWeek' | 'onOpen'> {
  day: CalendarDay;
  items: ExpectedItem[];
}

function Cell({ day, items, milestones, isWeek, onOpen }: CellProps) {
  const shown = isWeek ? items : items.slice(0, SHOWN);
  const net = day.received - day.spent;
  const isToday = day.date === today();
  return (
    <button
      onClick={() => onOpen(day.date)}
      className={`flex h-full w-full flex-col gap-1 p-1.5 text-left transition-colors hover:bg-hover focus-visible:-outline-offset-2 ${isWeek ? 'min-h-56' : 'min-h-28'}`}
    >
      <span className="flex items-center justify-between gap-1 text-small">
        <span
          className={
            isToday
              ? 'flex size-5 items-center justify-center rounded-full bg-accent font-semibold text-on-accent'
              : 'text-muted'
          }
        >
          {Number(day.date.slice(8))}
        </span>
        <span className="sr-only">{formatFullDay(day.date)}</span>
        {day.balance !== null && (
          <Amount
            value={day.balance}
            format="short"
            className={`truncate ${day.balance < 0 ? 'font-semibold text-loss' : 'text-muted'}`}
          />
        )}
      </span>
      {milestones.map((item, index) => (
        <MilestoneChip key={index} item={item} />
      ))}
      {shown.map((item, index) => (
        <span
          key={index}
          className={`shrink-0 truncate rounded-[4px] px-1.5 py-0.5 text-small ${item.amount > 0 ? 'tint-1' : item.isLate ? 'tint-4' : 'tint-0'}`}
        >
          <span className="block truncate">{item.name}</span>
          {isWeek && <Amount value={item.amount} format="signed" className="block truncate font-semibold" />}
        </span>
      ))}
      {items.length > shown.length && (
        <span className="px-1.5 text-small text-muted">
          {rich('{count} more', { count: items.length - shown.length })}
        </span>
      )}
      {(day.spent !== 0 || day.received !== 0) && (
        <span className="mt-auto flex flex-col text-small text-muted">
          {isWeek && day.received !== 0 && (
            <span className="truncate">{rich('{amount} received', { amount: <Amount value={day.received} /> })}</span>
          )}
          {isWeek && day.spent !== 0 && <span className="truncate">{spentText(day.spent)}</span>}
          <span title={t('Net result')}>
            <span className="sr-only">{t('Net result')}: </span>
            <Amount
              value={net}
              format="signed"
              className={`block truncate font-semibold ${net < 0 ? 'text-loss' : 'text-gain'}`}
            />
          </span>
        </span>
      )}
    </button>
  );
}

/** Phones only list the days on which something happens. */
function DayList({ data, milestones, isWeek, onOpen }: DaysProps) {
  const [showPast, setShowPast] = useState(false);
  const active = data.days.filter(
    day =>
      day.spent !== 0 ||
      day.received !== 0 ||
      day.date === today() ||
      data.items.some(item => item.date === day.date) ||
      milestones.some(item => item.date === day.date)
  );
  // In the running month, what is still to come is the question. The rest is one tap away.
  const isRunning = data.days.some(day => day.date === today());
  const days = isRunning && !isWeek && !showPast ? active.filter(day => day.date >= today()) : active;
  if (days.length === 0)
    return (
      <p className="px-4 py-3 text-muted">
        {isWeek ? t('Nothing in this week.') : t('Nothing planned in this month.')}
      </p>
    );
  return (
    <ul className="divide-y divide-line">
      {days.length < active.length && (
        <li>
          <button onClick={() => setShowPast(true)} className="h-11 w-full px-4 text-left font-semibold text-accent">
            {t('Show earlier in this month')}
          </button>
        </li>
      )}
      {days.map(day => {
        const items = data.items.filter(item => item.date === day.date);
        return (
          <li key={day.date}>
            <button onClick={() => onOpen(day.date)} className="flex w-full items-start gap-3 px-4 py-2.5 text-left">
              <span
                className={`flex size-9 shrink-0 flex-col items-center justify-center rounded-control ${day.date === today() ? 'bg-accent text-on-accent' : 'bg-hover'}`}
              >
                <span className="text-section leading-5 font-semibold">{Number(day.date.slice(8))}</span>
                <span className="text-[10px] leading-3">{WEEKDAYS[weekdayOf(day.date)]}</span>
              </span>
              <span className="min-w-0 flex-1">
                {milestones
                  .filter(item => item.date === day.date)
                  .map((item, index) => (
                    <span key={`m${index}`} className="mb-0.5 flex">
                      <MilestoneChip item={item} />
                    </span>
                  ))}
                {items.map((item, index) => (
                  <span key={index} className="flex justify-between gap-3">
                    <span className="truncate font-semibold">{item.name}</span>
                    <Amount value={item.amount} format="signed" className="shrink-0" />
                  </span>
                ))}
                {(day.spent !== 0 || day.received !== 0) && (
                  <span className="block text-small text-muted">
                    {day.spent !== 0 && spentText(day.spent)}
                    {day.spent !== 0 && day.received !== 0 && ', '}
                    {day.received !== 0 && (
                      <>{rich('{amount} received', { amount: <Amount value={day.received} /> })}</>
                    )}
                  </span>
                )}
                {day.balance !== null && (
                  <span className={`block text-small ${day.balance < 0 ? 'font-semibold text-loss' : 'text-muted'}`}>
                    {rich('{amount} left that evening', { amount: <Amount value={day.balance} format="total" /> })}
                  </span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

interface DayDetailsProps {
  day: CalendarDay;
  items: ExpectedItem[];
  milestones: Milestone[];
  onPay: (billId: string) => void;
}

function DayDetails({ day, items, milestones, onPay }: DayDetailsProps) {
  const isPast = day.date <= today();
  return (
    <div className="flex flex-col gap-4">
      {milestones.length > 0 && (
        <div className="-mx-4 divide-y divide-line">
          {milestones.map((item, index) => (
            <MilestoneRow key={index} item={item} />
          ))}
        </div>
      )}
      {day.balance !== null && (
        <p>
          <span className="block text-muted">{t('Expected that evening')}</span>
          <Amount
            value={day.balance}
            format="total"
            className={`text-title font-semibold ${day.balance < 0 ? 'text-loss' : ''}`}
          />
        </p>
      )}
      {items.length > 0 && (
        <ul className="divide-y divide-line">
          {items.map((item, index) => (
            <li key={index} className="flex items-center gap-3 py-2.5">
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{item.name}</span>
                <span className="block text-small text-muted">
                  {item.isLate && <span className="text-loss">{t('Late.')} </span>}
                  {item.isCounted ? (
                    <>
                      {item.amount > 0 ? t('Into') : t('From')}{' '}
                      <AccountLink name={item.account ?? ''} spaceId={item.spaceId} />
                    </>
                  ) : (
                    t('Matures. Not counted, because it is not known where the money goes')
                  )}
                  <SharedMark spaceId={item.spaceId} />
                </span>
              </span>
              <Amount value={item.amount} format="signed" className="shrink-0 font-semibold" />
              {item.billId && isPast && (
                <Button
                  small
                  aria-label={t('Mark {name} as done', { name: item.name })}
                  onClick={() => onPay(item.billId!)}
                >
                  {item.amount > 0 ? t('Received') : t('Paid')}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {isPast && (day.spent !== 0 || day.received !== 0) && (
        <Link
          to={`/transactions?${new URLSearchParams({ from: day.date, to: day.date })}`}
          className="font-semibold text-accent underline underline-offset-4"
        >
          {t('See what was spent and received')}
        </Link>
      )}
      {items.length === 0 && milestones.length === 0 && day.spent === 0 && day.received === 0 && (
        <p className="text-muted">{t('Nothing planned and nothing written down.')}</p>
      )}
    </div>
  );
}
