import type { CalendarMonth, ExpectedItem, Milestone } from '@richebutler/contract';
import {
  Armchair,
  Banknote,
  Car,
  CreditCard,
  Flag,
  HandCoins,
  House,
  Trophy,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { formatDay, today } from '@/lib/date';
import { rich, t } from '@/lib/i18n';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { IconTile } from '@/ui/icon-tile';

const LOOKS: Record<Milestone['kind'], { icon: LucideIcon; tint: number }> = {
  home: { icon: House, tint: 2 },
  vehicle: { icon: Car, tint: 5 },
  loan: { icon: HandCoins, tint: 1 },
  prepayment: { icon: Banknote, tint: 1 },
  goal: { icon: Flag, tint: 3 },
  worth: { icon: TrendingUp, tint: 1 },
  card_fee: { icon: CreditCard, tint: 0 },
  lounge: { icon: Armchair, tint: 0 },
  card_goal: { icon: Trophy, tint: 4 },
};

/** What was achieved, in a few words. The amount stays hidden when amounts are. */
export function milestoneText({ kind, name, detail, amount }: Milestone): ReactNode {
  const sum = amount !== null && <Amount value={amount} format="short" />;
  switch (kind) {
    case 'home':
      return t('New home: {name}', { name });
    case 'vehicle':
      return t('New vehicle: {name}', { name });
    case 'loan':
      return t('Paid off: {name}', { name });
    case 'prepayment':
      return rich('Prepaid {amount} of {name}', { amount: sum, name });
    case 'goal':
      return t('Goal reached: {name}', { name });
    case 'worth':
      return rich('Net worth passed {amount}', { amount: sum });
    case 'card_fee':
      return t('Yearly fee of {name} waived', { name });
    case 'lounge':
      return detail
        ? t('Unlocked with {name}: {detail}', { name, detail })
        : t('Lounge visit unlocked with {name}', { name });
    case 'card_goal':
      return detail ? t('Unlocked with {name}: {detail}', { name, detail }) : t('Card goal reached: {name}', { name });
  }
}

/** For a day in the month, where a few letters fit: the picture says what happened, and the words to what. */
export function MilestoneChip({ item }: { item: Milestone }) {
  const { icon: Icon } = LOOKS[item.kind];
  const short = item.kind === 'worth' ? <Amount value={item.amount!} format="short" /> : item.detail || item.name;
  return (
    <span className="flex shrink-0 items-center gap-1 truncate rounded-[4px] bg-accent-soft px-1.5 py-0.5 text-small font-semibold text-accent">
      <Icon size={12} aria-hidden="true" className="shrink-0" />
      <span aria-hidden="true" className="truncate">
        {short}
      </span>
      <span className="sr-only">{milestoneText(item)}</span>
    </span>
  );
}

export function MilestoneRow({ item }: { item: Milestone }) {
  return (
    <div className="flex items-center gap-3 px-4 py-2.5">
      <IconTile {...LOOKS[item.kind]} small />
      <span className="min-w-0 flex-1 font-semibold wrap-anywhere">{milestoneText(item)}</span>
      <span className="shrink-0 text-small text-muted">{formatDay(item.date)}</span>
    </div>
  );
}

/** What came, what went, and what is left of it. In a time that still runs, also what is planned. */
export function Result({ data }: { data: CalendarMonth }) {
  const sum = (pick: (day: CalendarMonth['days'][number]) => number) =>
    data.days.reduce((total, day) => total + pick(day), 0);
  const [received, spent] = [sum(day => day.received), sum(day => day.spent)];
  const planned = data.items.filter(item => item.isCounted).reduce((total, item) => total + item.amount, 0);
  const net = received - spent;
  const isAhead = data.days.at(-1)!.date >= today();
  const cell = (label: string, value: number, colour: string, format: 'signed' | 'plain' = 'plain') => (
    <div className="min-w-0 px-4 py-3">
      <dt className="text-small text-muted">{label}</dt>
      <dd>
        <Amount value={value} format={format} className={`text-section font-semibold ${colour}`} />
      </dd>
    </div>
  );
  return (
    <dl className="grid grid-cols-2 border-b border-line sm:grid-cols-4">
      {cell(t('Came in'), received, '')}
      {/* With more refunds than spending, money came back. */}
      {cell(spent < 0 ? t('Came back') : t('Went out'), Math.abs(spent), '')}
      {cell(t('Net result'), net, net < 0 ? 'text-loss' : net > 0 ? 'text-gain' : '', 'signed')}
      {isAhead && cell(t('Still planned'), planned, '', 'signed')}
    </dl>
  );
}

interface UpcomingProps {
  items: ExpectedItem[];
  onPay: (billId: string) => void;
}

/** Bills, SIPs and income that are still to come in the time that is shown. */
export function Upcoming({ items, onPay }: UpcomingProps) {
  const out = items.filter(item => item.isCounted && item.amount < 0).reduce((sum, item) => sum - item.amount, 0);
  if (items.length === 0) return null;
  return (
    <section aria-label={t('Coming up')} className="rounded-card border border-line bg-surface">
      <div className="flex min-h-11 items-center justify-between gap-3 border-b border-line px-4">
        <h2 className="text-section font-semibold">{t('Coming up')}</h2>
        {out > 0 && (
          <span className="text-muted">
            {rich('{amount} to pay', { amount: <Amount value={out} className="font-semibold text-ink" /> })}
          </span>
        )}
      </div>
      <ul className="divide-y divide-line">
        {items.map((item, index) => (
          <li key={`${item.billId}${item.date}${index}`} className="flex items-center gap-3 px-4 py-2.5">
            <span className="w-14 shrink-0 text-small text-muted">{formatDay(item.date)}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{item.name}</span>
              {(item.isLate || item.account) && (
                <span className="block truncate text-small text-muted">
                  {item.isLate && <span className="text-loss">{t('Late.')} </span>}
                  {item.account}
                </span>
              )}
            </span>
            <Amount
              value={item.amount}
              format="signed"
              className={`shrink-0 font-semibold ${item.amount > 0 ? 'text-gain' : ''}`}
            />
            {item.billId && item.date <= today() && (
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
    </section>
  );
}

export function Milestones({ items }: { items: Milestone[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-label={t('Milestones')} className="rounded-card border border-line bg-surface">
      <h2 className="flex min-h-11 items-center border-b border-line px-4 text-section font-semibold">
        {t('Milestones')}
      </h2>
      <div className="divide-y divide-line">
        {items.map((item, index) => (
          <MilestoneRow key={`${item.kind}${item.name}${item.date}${index}`} item={item} />
        ))}
      </div>
    </section>
  );
}
