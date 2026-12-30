import { Column, Columns } from '@/ui/page';
import type { Day, Paise, ReportPeriod, SpendingReport } from '@richebutler/contract';
import { ChartPie, ChevronLeft, ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useCurrentUser, useReport } from '@/data/api';
import { useChosenSpace, useSpaceParam } from '@/data/space';
import { useAdd } from '@/layout/add';
import { addMonths, formatDay, formatFullDay, formatMonth, formatShortMonth, today } from '@/lib/date';
import { NotFoundPage } from '@/pages/not-found';
import { Amount, RollingAmount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { CategoryIcon } from '@/ui/category-icon';
import { Problem } from '@/ui/field';
import { Message } from '@/ui/message';
import { PillTabs } from '@/ui/pill-tabs';
import { Section } from '@/ui/section';
import { rich, t } from '@/lib/i18n';
import { categoryTitle } from '@/lib/wording';
import { SpacePills } from '@/ui/space-pills';

const PERIODS: { value: ReportPeriod; label: string }[] = [
  { value: 'month', label: t('Month') },
  { value: 'fy', label: t('Financial year') },
  { value: 'year', label: t('Calendar year') },
];

/** What a period is called. A financial year has two years in its name. */
function nameOf(period: ReportPeriod, from: Day): string {
  if (period === 'month') return formatMonth(from.slice(0, 7));
  const year = Number(from.slice(0, 4));
  return period === 'year' ? String(year) : t('April {year} to March {year2}', { year, year2: year + 1 });
}

function startOf(period: ReportPeriod, day: Day): Day {
  if (period === 'month') return `${day.slice(0, 7)}-01`;
  const year = Number(day.slice(0, 4));
  if (period === 'year') return `${year}-01-01`;
  return `${Number(day.slice(5, 7)) < 4 ? year - 1 : year}-04-01`;
}

/** The address holds the period, so Back works after looking at the transactions behind a number. */
export function ReportsPage() {
  const { features } = useCurrentUser();
  const space = useChosenSpace();
  const inSpace = useSpaceParam();
  const add = useAdd();
  const [params, setParams] = useSearchParams();
  const period = PERIODS.find(item => item.value === params.get('period'))?.value ?? 'month';
  const day = /^\d{4}-(0[1-9]|1[0-2])-01$/.exec(params.get('from') ?? '')?.[0] ?? today();
  const from = startOf(period, day);
  const { data, error, isPlaceholderData } = useReport(space, period, from);
  if (!features.reports) return <NotFoundPage />;

  const show = (next: ReportPeriod, start: Day) => setParams({ ...inSpace(space), period: next, from: start });
  const step = (direction: 1 | -1) => show(period, addMonths(from, direction * (period === 'month' ? 1 : 12)));
  const isLatest = from === startOf(period, today());
  const isEmpty = data && data.spent === 0 && data.received === 0;
  const months = data && (
    <Months data={data} current={period === 'month' ? from.slice(0, 7) : undefined} onOpen={show} />
  );
  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-title font-bold">{t('Reports')}</h1>
        <SpacePills />
        <PillTabs
          label={t('Period')}
          value={period}
          options={PERIODS}
          // From a year back to a month, the month of today is more useful than the first one.
          onChange={next => show(next, startOf(next, isLatest ? today() : from))}
        />
      </div>
      <Problem error={error} />
      {!data && !error && <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-80 rounded-card" />}
      {data && (
        <div aria-busy={isPlaceholderData} className={`flex flex-col gap-4 ${isPlaceholderData ? 'opacity-60' : ''}`}>
          <section aria-label={t('Overall')} className="rounded-card border border-line bg-surface p-5">
            <div className="flex items-center gap-1">
              <Button small icon aria-label={t('Earlier')} onClick={() => step(-1)}>
                <ChevronLeft size={16} />
              </Button>
              <p className="min-w-36 px-2 text-center font-semibold">{nameOf(period, from)}</p>
              <Button small icon aria-label={t('Later')} disabled={isLatest} onClick={() => step(1)}>
                <ChevronRight size={16} />
              </Button>
            </div>
            <div className="mt-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
              <div>
                <p className="text-muted">{t('Spent')}</p>
                <RollingAmount value={data.spent} className="mt-2 block text-hero font-semibold" />
                <Comparison data={data} />
              </div>
              <dl className="flex gap-8">
                <Figure label={t('Received')} value={data.received} />
                <Figure
                  label={data.received < data.spent ? t('Short') : t('Kept')}
                  value={data.received - data.spent}
                />
              </dl>
            </div>
          </section>
          {isEmpty ? (
            <div className="rounded-card border border-line bg-surface">
              <Message
                icon={ChartPie}
                title={t('Nothing spent or received here')}
                action={isLatest && <Button onClick={() => add({ type: 'expense' })}>{t('Add an expense')}</Button>}
              >
                {t(
                  'Money that was only moved between accounts is not counted. Try an earlier period or another space.'
                )}
              </Message>
            </div>
          ) : (
            <Columns>
              {data.spending.length > 0 && (
                <Column>
                  <Spending data={data} />
                </Column>
              )}
              <Column>
                {months}
                <Income data={data} />
                <Payees data={data} />
              </Column>
            </Columns>
          )}
          {isEmpty && months}
        </div>
      )}
    </div>
  );
}

function Comparison({ data }: { data: SpendingReport }) {
  const { from, to, spent } = data.before;
  const difference = data.spent - spent;
  // Only a month is close enough to go without the year.
  const format = from.slice(0, 7) === to.slice(0, 7) ? formatDay : formatFullDay;
  const when = t('{from} to {to}', { from: format(from), to: format(to) });
  if (spent === 0) return <p className="mt-2 text-small text-muted">{t('Nothing to compare with before this.')}</p>;
  return (
    <p className="mt-2 text-small text-muted">
      {difference === 0 ? (
        t('The same as {when}', { when })
      ) : (
        <>
          {rich('{amount} {word} than {when}', {
            amount: <Amount value={Math.abs(difference)} />,
            word: difference > 0 ? t('more') : t('less'),
            when,
          })}
        </>
      )}
    </p>
  );
}

function Figure({ label, value }: { label: string; value: Paise }) {
  return (
    <div>
      <dt className="text-muted">{label}</dt>
      <dd className="text-section font-semibold">
        <Amount value={value} format="total" />
      </dd>
    </div>
  );
}

/** Where the transactions behind a number are listed. */
const listOf = (data: SpendingReport, inSpace: Record<string, string>, filter: Record<string, string>) =>
  `/transactions?${new URLSearchParams({ ...inSpace, ...filter, from: data.from, to: data.to })}`;

function Row({ to, icon, name, detail, value, share }: RowProps) {
  return (
    <Link to={to} className="flex items-center gap-3 px-4 py-2.5 hover:bg-hover">
      {icon}
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="truncate font-semibold">{name}</span>
          <Amount value={value} className="shrink-0 font-semibold" />
        </span>
        {share !== undefined && (
          <span aria-hidden="true" className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-hover">
            <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.max(1, share * 100)}%` }} />
          </span>
        )}
        {detail && <span className="mt-1 block text-small text-muted">{detail}</span>}
      </span>
    </Link>
  );
}

interface RowProps {
  to: string;
  icon?: ReactNode;
  name: string;
  detail?: ReactNode;
  value: Paise;
  /** Part of the whole, 0 to 1. */
  share?: number;
}

const percent = (share: number) => (share < 0.01 ? t('Under 1%') : `${Math.round(share * 100)}%`);

function Spending({ data }: { data: SpendingReport }) {
  const space = useChosenSpace();
  const inSpace = useSpaceParam();
  if (data.spending.length === 0) return null;
  return (
    <Section title={t('Where it went')}>
      {data.spending.map(item => {
        const share = item.amount / data.spent;
        const difference = item.amount - item.before;
        return (
          <Row
            key={item.name}
            to={listOf(data, inSpace(space), { type: 'expense', category: item.name })}
            icon={<CategoryIcon name={item.name} />}
            name={categoryTitle(item.name)}
            value={item.amount}
            share={share}
            detail={
              <>
                {rich('{percent} of what was spent', { percent: percent(share) })}
                {item.before > 0 && difference !== 0 && (
                  <>
                    {rich(', {amount} {word} than before', {
                      amount: <Amount value={Math.abs(difference)} />,
                      word: difference > 0 ? t('more') : t('less'),
                    })}
                  </>
                )}
              </>
            }
          />
        );
      })}
    </Section>
  );
}

function Payees({ data }: { data: SpendingReport }) {
  const space = useChosenSpace();
  const inSpace = useSpaceParam();
  if (data.payees.length === 0) return null;
  return (
    <Section title={t('Most spent on')}>
      {data.payees.map(item => (
        <Row
          key={item.name}
          to={listOf(data, inSpace(space), { type: 'expense', q: item.name })}
          name={item.name}
          value={item.amount}
          detail={item.count === 1 ? t('Once') : t('{count} times', { count: item.count })}
        />
      ))}
    </Section>
  );
}

function Income({ data }: { data: SpendingReport }) {
  const space = useChosenSpace();
  const inSpace = useSpaceParam();
  if (data.income.length === 0) return null;
  return (
    <Section title={t('Where it came from')}>
      {data.income.map(item => (
        <Row
          key={item.name}
          to={listOf(data, inSpace(space), { type: 'income', category: item.name })}
          icon={<CategoryIcon name={item.name} />}
          name={categoryTitle(item.name)}
          value={item.amount}
          detail={t('{percent} of what came in', { percent: percent(item.amount / data.received) })}
        />
      ))}
    </Section>
  );
}

interface MonthsProps {
  data: SpendingReport;
  /** The month the page is about. */
  current: string | undefined;
  onOpen: (period: ReportPeriod, from: Day) => void;
}

/** Keeps what floats over the first and last months inside the page. */
function sideOf(index: number, count: number): string {
  if (index < count / 4) return 'left-0';
  return index >= (count * 3) / 4 ? 'right-0' : 'left-1/2 -translate-x-1/2';
}

/** Two bars a month on one scale. Tapping a month opens its report. */
function Months({ data, current, onOpen }: MonthsProps) {
  const highest = Math.max(...data.months.flatMap(item => [item.spent, item.received]));
  if (highest === 0) return null;
  const height = (value: Paise) => ({ height: value === 0 ? 0 : `max(2px, ${(value / highest) * 100}%)` });
  const thisMonth = today().slice(0, 7);
  return (
    <Section
      title={t('Month by month')}
      action={
        <span className="flex gap-4 text-small text-muted">
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 rounded-[3px] bg-accent" />
            {t('Spent')}
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 rounded-[3px] bg-field-line" />
            {t('Received')}
          </span>
        </span>
      }
    >
      <ul className="flex gap-1 px-3 pt-4 pb-2">
        {data.months.map((item, index) => (
          <li key={item.month} className="min-w-0 flex-1">
            <button
              disabled={item.month > thisMonth}
              onClick={() => onOpen('month', `${item.month}-01`)}
              className="group relative flex w-full flex-col items-center gap-1.5 rounded-control pt-2 pb-1 enabled:hover:bg-hover"
            >
              <span aria-hidden="true" className="flex h-36 w-full items-end justify-center gap-0.5">
                <span className="w-2/5 max-w-6 rounded-t-[4px] bg-accent" style={height(item.spent)} />
                <span className="w-2/5 max-w-6 rounded-t-[4px] bg-field-line" style={height(item.received)} />
              </span>
              <span
                aria-hidden="true"
                className={`text-small ${item.month === current ? 'font-semibold text-ink' : 'text-muted'}`}
              >
                {/* Twelve names do not fit on a narrow phone, their first letters do. */}
                {data.months.length > 6 && <span className="sm:hidden">{formatShortMonth(item.month)[0]}</span>}
                <span className={data.months.length > 6 ? 'max-sm:hidden' : ''}>{formatShortMonth(item.month)}</span>
              </span>
              <span className="sr-only">{formatMonth(item.month)}: </span>
              <span
                className={`pointer-events-none absolute bottom-full z-10 rounded-control border border-line bg-surface px-3 py-2 text-left text-small whitespace-nowrap opacity-0 shadow-float group-hover:opacity-100 group-focus-visible:opacity-100 ${sideOf(index, data.months.length)}`}
              >
                <span className="block">
                  {rich('Spent {amount}', { amount: <Amount value={item.spent} className="font-semibold" /> })}
                </span>{' '}
                <span className="block">
                  {rich('Received {amount}', { amount: <Amount value={item.received} className="font-semibold" /> })}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Section>
  );
}
