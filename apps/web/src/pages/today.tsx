import type { DueItem, Paise, TodaySummary, Transaction } from '@richebutler/contract';
import { entrySlug } from '@/lib/slug';
import { AccountLink } from '@/ui/account-link';
import { CalendarClock, Coins, Landmark, ShoppingBag, Split, TriangleAlert, Upload, WalletCards } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useAiRequests, useBackups, useCurrentUser, useToday } from '@/data/api';
import { endOfMonth, formatDay, formatToday, today } from '@/lib/date';
import { useAdd } from '@/layout/add';
import { Invitations } from '@/pages/people';
import { accountOf, categoryOf } from '@/lib/wording';
import { DueText, PayDialog, ShortWarning } from '@/pages/bill-parts';
import { RequestCard } from '@/pages/request-card';
import { Amount, RollingAmount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { HideAmounts } from '@/ui/hide-amounts';
import { InOwnCurrency } from '@/ui/second-currency';
import { EntryIcon } from '@/ui/entry-icon';
import { Problem } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';
import { rich, t, translated } from '@/lib/i18n';
import { SharedMark } from '@/ui/shared-mark';
import { ToCheck } from '@/ui/to-check';
import { HandoverRequests } from '@/pages/handover-parts';

const LINK = 'font-semibold text-accent underline-offset-4 hover:underline';

export function TodayPage() {
  const { data, error } = useToday('all');
  const { features, name } = useCurrentUser();
  const waiting = useAiRequests().data?.filter(item => item.canDecide) ?? [];

  return (
    <div className="page-wide pb-4">
      <h1 className="text-title font-bold">
        {greeting()}, {name.split(' ')[0]}
      </h1>
      <p className="flex min-h-7 items-center text-muted">{formatToday()}</p>
      <QuickActions />
      <Invitations />
      <HandoverRequests />
      <Problem error={error} />
      <BackupWarning />
      <div className="mt-2 empty:hidden">
        <ToCheck />
      </div>
      {data ? (
        <div className="mt-2 grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <MonthLine summary={data} />
          {waiting.length > 0 && (
            <Section
              title={t('Waiting for your approval')}
              wide
              action={
                <Link to="/assistants" className={`-mr-2 flex h-(--control-h) items-center px-2 ${LINK}`}>
                  {waiting.length > 3 ? t('See all {count}', { count: waiting.length }) : t('See all')}
                </Link>
              }
            >
              {waiting.slice(0, 3).map(item => (
                <RequestCard key={item.id} request={item} />
              ))}
            </Section>
          )}
          {features.bills && (
            <Section title={t('Due in the next 7 days')}>
              <Dues items={data.dues} />
            </Section>
          )}
          <Section
            title={t('Latest transactions')}
            wide={!features.bills}
            action={
              data.recent.length > 0 && (
                <Link to="/transactions" className={`-mr-2 flex h-(--control-h) items-center px-2 ${LINK}`}>
                  {t('See all')}
                </Link>
              )
            }
          >
            {data.recent.length > 0 && data.recent.map(item => <RecentRow key={item.id} item={item} />)}
            {data.recent.length === 0 &&
              (data.accountCount === 0 ? (
                <Message
                  icon={Landmark}
                  title={t('Start with an account')}
                  action={
                    <Link to="/accounts" className={LINK}>
                      {t('Go to Accounts')}
                    </Link>
                  }
                >
                  {t('Add a bank account, card or cash with what is in it today.')}
                </Message>
              ) : (
                <Message
                  icon={WalletCards}
                  title={t('No transactions yet')}
                  action={
                    <Link to="/transactions" className={LINK}>
                      {t('Go to Transactions')}
                    </Link>
                  }
                >
                  {t('What you spend, receive and move appears here.')}
                </Message>
              ))}
          </Section>
        </div>
      ) : (
        !error && <TodaySkeleton />
      )}
    </div>
  );
}

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return t('Good morning');
  return hour < 17 ? t('Good afternoon') : t('Good evening');
}

/** What people do most, one tap away. */
function QuickActions() {
  const add = useAdd();
  const { features, spaces } = useCurrentUser();
  if (spaces.every(item => item.role === 'viewer')) return null;
  const look =
    'flex flex-1 basis-32 items-center justify-center gap-2 rounded-card border border-line bg-surface px-3 py-3 font-semibold whitespace-nowrap transition-colors hover:bg-hover';
  return (
    <div className="my-3 flex flex-wrap gap-2">
      <button className={look} onClick={() => add({ type: 'expense' })}>
        <ShoppingBag size={18} aria-hidden="true" className="text-accent" />
        {t('I spent')}
      </button>
      <button className={look} onClick={() => add({ type: 'income' })}>
        <Coins size={18} aria-hidden="true" className="text-accent" />
        {t('I received')}
      </button>
      {features.splitting && (
        <button className={look} onClick={() => add({ split: {} })}>
          <Split size={18} aria-hidden="true" className="text-accent" />
          {t('Split')}
        </button>
      )}
      <Link to="/import" className={look}>
        <Upload size={18} aria-hidden="true" className="text-accent" />
        {t('Import')}
      </Link>
    </div>
  );
}

/** Only server admins get an answer here, so nobody else sees it. */
function BackupWarning() {
  const { data } = useBackups();
  if (!data?.warning) return null;
  return (
    <p role="status" className="mt-2 flex items-start gap-2 rounded-card border border-line bg-surface px-4 py-3">
      <TriangleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-due" />
      <span>
        {translated(data.warning.message)}{' '}
        <Link to="/admin/backups" className={LINK}>
          {t('Backup settings')}
        </Link>
      </span>
    </p>
  );
}

function Dues({ items }: { items: DueItem[] }) {
  const [paying, setPaying] = useState<string>();
  if (items.length === 0) {
    return (
      <Message
        icon={CalendarClock}
        title={t('Nothing due this week')}
        action={
          <Link to="/bills" className={LINK}>
            {t('Go to Bills and SIPs')}
          </Link>
        }
      >
        {t('Late payments and those of the next 7 days show up here.')}
      </Message>
    );
  }
  return (
    <>
      {items.map(item => (
        <div key={`${item.billId}${item.dueDate}`} className="flex items-center gap-3 px-4 py-2">
          <Details title={item.name}>
            {rich('{duetext}, from {account}', {
              duetext: <DueText dueDate={item.dueDate} />,
              account: <AccountLink name={item.account} spaceId={item.spaceId} />,
            })}
            <SharedMark spaceId={item.spaceId} />
            <ShortWarning shortBy={item.shortBy} />
          </Details>
          <Amount value={item.amount} className="font-semibold" />
          {item.canEdit && item.isNext && (
            <Button
              small
              aria-label={t('Mark {name} as paid', { name: item.name })}
              onClick={() => setPaying(item.billId)}
            >
              {t('Mark paid')}
            </Button>
          )}
        </div>
      ))}
      <PayDialog billId={paying} onClose={() => setPaying(undefined)} />
    </>
  );
}

/** The month as one sum: what came in, less spent, saved and still due, is what is left. */
function MonthLine({ summary }: { summary: TodaySummary }) {
  const { income, spent, saved, stillDue, left, netWorth } = summary;
  const whole = Math.max(income, spent + saved + stillDue, 1);
  const share = (amount: Paise) => `${(Math.max(0, amount) / whole) * 100}%`;
  return (
    <section aria-label={t('This month')} className="rounded-card border border-line bg-surface p-4 lg:col-span-2">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <p className="text-muted">
            {left < 0
              ? t('Short this month')
              : t('Left to spend until {endOfMonth}', { endOfMonth: formatDay(endOfMonth(today())) })}
          </p>
          <RollingAmount value={left} className={`mt-2 block text-hero font-semibold ${left < 0 ? 'text-loss' : ''}`} />
        </div>
        <div className="md:text-right">
          <p className="flex items-center gap-1 text-muted md:justify-end">
            {t('Net worth')}
            <HideAmounts />
          </p>
          <RollingAmount value={netWorth} format="short" className="mt-2 block text-title font-semibold" />
          <InOwnCurrency value={netWorth} className="mt-1" />
        </div>
      </div>
      <div aria-hidden="true" className="mt-5 flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-hover">
        <span className="bg-ink transition-[width] duration-300" style={{ width: share(spent) }} />
        <span className="bg-muted transition-[width] duration-300" style={{ width: share(saved) }} />
        <span className="bg-due-mark transition-[width] duration-300" style={{ width: share(stillDue) }} />
        <span className="bg-accent transition-[width] duration-300" style={{ width: share(left) }} />
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 md:flex md:gap-x-10">
        <SumPart label={t('Came in')} value={income} />
        <SumPart label={t('Spent')} value={-spent} mark="bg-ink" />
        <SumPart label={t('Saved|money')} value={-saved} mark="bg-muted" />
        {stillDue > 0 && <SumPart label={t('Still due')} value={-stillDue} mark="bg-due-mark" />}
        <SumPart label={t('Left|money')} value={left} mark="bg-accent" />
      </dl>
    </section>
  );
}

function SumPart({ label, value, mark }: { label: string; value: Paise; mark?: string }) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-muted">
        {mark && <span aria-hidden="true" className={`size-2 rounded-full ${mark}`} />}
        {label}
      </dt>
      <dd className="text-section font-semibold">
        <Amount value={value} format="signed" />
      </dd>
    </div>
  );
}

function RecentRow({ item }: { item: Transaction }) {
  return (
    <div className="flex items-center gap-3 px-4 py-2">
      <EntryIcon row={item} />
      <Details
        title={
          <Link to={`/transactions?open=${encodeURIComponent(entrySlug(item))}`} className="hover:underline">
            {item.description}
          </Link>
        }
      >
        {item.type === 'transfer' ? (
          <>
            <AccountLink id={item.accountId}>{accountOf(item)}</AccountLink> →{' '}
            <AccountLink id={item.targetId}>{categoryOf(item)}</AccountLink>
          </>
        ) : (
          <>
            {categoryOf(item)}, <AccountLink id={item.accountId}>{accountOf(item)}</AccountLink>
          </>
        )}
        <SharedMark spaceId={item.spaceId} />
      </Details>
      <span className="text-right">
        <Amount
          value={item.amount}
          foreign={item.foreign}
          format={item.type === 'transfer' ? 'plain' : 'signed'}
          className="block font-semibold"
        />
        <span className="text-small text-muted">{formatDay(item.date)}</span>
      </span>
    </div>
  );
}

function Details({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div className="min-w-0 flex-1">
      <p className="truncate font-semibold">{title}</p>
      <div className="text-small text-muted">{children}</div>
    </div>
  );
}

/** Same cards as the page itself, so nothing jumps when the numbers arrive. */
function TodaySkeleton() {
  const { features } = useCurrentUser();
  const cards = [...(features.bills ? ['bills'] : []), 'latest'];
  return (
    <div aria-busy="true" className="mt-2 grid grid-cols-1 gap-3 lg:grid-cols-2">
      <span className="sr-only">{t('Loading')}</span>
      <div className="h-[186px] rounded-card border border-line bg-surface p-4 max-md:h-[294px] lg:col-span-2">
        <div className="skeleton h-4 w-44" />
        <div className="skeleton mt-3 h-10 w-52" />
        <div className="skeleton mt-6 h-2.5 w-full" />
      </div>
      {cards.map(card => (
        <div
          key={card}
          className={`h-[152px] rounded-card border border-line bg-surface p-4 ${cards.length === 1 ? 'lg:col-span-2' : ''}`}
        >
          <div className="skeleton h-4 w-40" />
          <div className="skeleton mt-8 h-4 w-full" />
          <div className="skeleton mt-6 h-4 w-full" />
        </div>
      ))}
    </div>
  );
}
