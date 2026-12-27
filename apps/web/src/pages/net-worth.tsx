import type { NetWorthGroup } from '@financetracker/contract';
import {
  Banknote,
  Building2,
  Car,
  ChartCandlestick,
  CreditCard,
  Gem,
  HandCoins,
  Landmark,
  PiggyBank,
  Plus,
  Scale,
  Shapes,
  Split,
  TrendingUp,
  TriangleAlert,
  Umbrella,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useCurrentUser, useNetWorth, useNetWorthHistory } from '@/data/api';
import { useChosenSpace } from '@/data/space';
import { lookOf } from '@/lib/account-look';
import { formatFullDay } from '@/lib/date';
import { AddWorth } from '@/pages/add-worth';
import { Amount, RollingAmount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { IconTile } from '@/ui/entry-parts';
import { Problem } from '@/ui/field';
import { LineChart } from '@/ui/line-chart';
import { Message } from '@/ui/message';

const GROUPS: Record<NetWorthGroup['key'], { label: string; icon: LucideIcon; tint: number }> = {
  cash: { label: 'Cash and bank', icon: Banknote, tint: 0 },
  funds: { label: 'Mutual funds', icon: TrendingUp, tint: 1 },
  stocks: { label: 'Stocks', icon: ChartCandlestick, tint: 3 },
  fixed: { label: 'Deposits and bonds', icon: PiggyBank, tint: 2 },
  retirement: { label: 'PPF, EPF and NPS', icon: Umbrella, tint: 5 },
  property: { label: 'Real estate', icon: Building2, tint: 2 },
  gold: { label: 'Gold', icon: Gem, tint: 4 },
  vehicles: { label: 'Vehicles', icon: Car, tint: 5 },
  lent: { label: 'Others owe you', icon: HandCoins, tint: 1 },
  other: { label: 'Everything else', icon: Shapes, tint: 3 },
  loans: { label: 'Loans', icon: Landmark, tint: 4 },
  cards: { label: 'Credit cards', icon: CreditCard, tint: 4 },
  friends: { label: 'You owe friends', icon: Split, tint: 5 },
  overdrawn: { label: 'Overdrawn accounts', icon: TriangleAlert, tint: 2 },
};

export function NetWorthPage() {
  const { spaces, features } = useCurrentUser();
  const space = useChosenSpace();
  const { data, error } = useNetWorth(space);
  const [adding, setAdding] = useState(false);
  const canAdd =
    features.investments && spaces.some(item => item.role !== 'viewer' && (space === 'all' || item.id === space));
  const isEmpty = data && data.owned.length + data.owed.length === 0;

  return (
    <div className="flex max-w-4xl flex-col gap-4 pb-4">
      <h1 className="sr-only">Net worth</h1>
      <Problem error={error} />
      {!data && !error && <div aria-busy="true" aria-label="Loading" className="skeleton h-48 rounded-card" />}
      {data && (
        <section aria-label="Overall" className="rounded-card border border-line bg-surface p-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-muted">Net worth</p>
              <RollingAmount value={data.net} className="mt-2 block text-hero font-semibold" />
            </div>
            {canAdd && (
              <Button look="main" onClick={() => setAdding(true)}>
                <Plus size={16} />
                Add asset or loan
              </Button>
            )}
          </div>
          {!isEmpty && (
            <div className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(min(100%,150px),1fr))] gap-3">
              <div className="rounded-control bg-hover px-3 py-3">
                <p className="text-small text-muted">You own</p>
                <Amount value={data.totalOwned} className="text-section font-semibold text-gain" />
              </div>
              <div className="rounded-control bg-hover px-3 py-3">
                <p className="text-small text-muted">You owe</p>
                <Amount
                  value={data.totalOwed}
                  className={`text-section font-semibold ${data.totalOwed > 0 ? 'text-loss' : ''}`}
                />
              </div>
            </div>
          )}
        </section>
      )}
      {!isEmpty && <History />}
      {isEmpty && (
        <div className="rounded-card border border-line bg-surface">
          <Message icon={Scale} title="Everything you own, less what you owe">
            Add your flat, PPF, gold or home loan. Bank accounts, funds and cards count by themselves.
          </Message>
        </div>
      )}
      {data && data.owned.length > 0 && <Side title="What you own" groups={data.owned} total={data.totalOwned} />}
      {data && data.owed.length > 0 && <Side title="What you owe" groups={data.owed} total={data.totalOwed} />}
      <AddWorth open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}

function History() {
  const space = useChosenSpace();
  const { data } = useNetWorthHistory(space, 24);
  if (!data || data.length < 2) return null;
  const net = data.map(point => ({ label: formatFullDay(point.date), value: point.owned - point.owed }));
  const change = net.at(-1)!.value - net[0]!.value;
  return (
    <section aria-label="Over time" className="rounded-card border border-line bg-surface p-5">
      <h2 className="mb-1 text-section font-semibold">Over time</h2>
      <LineChart title={`Net worth since ${net[0]!.label}`} points={net}>
        <Amount value={Math.abs(change)} className="font-semibold text-ink" /> {change < 0 ? 'less' : 'more'} than on{' '}
        {net[0]!.label}. Investments count at the prices known by then.
      </LineChart>
    </section>
  );
}

function Side({ title, groups, total }: { title: string; groups: NetWorthGroup[]; total: number }) {
  return (
    <section aria-label={title}>
      <h2 className="px-1 pb-1.5 text-section font-semibold">{title}</h2>
      <div className="divide-y divide-line rounded-card border border-line bg-surface">
        {groups.map(group => (
          <Group key={group.key} group={group} total={total} />
        ))}
      </div>
    </section>
  );
}

function Group({ group, total }: { group: NetWorthGroup; total: number }) {
  const look = GROUPS[group.key];
  const share = (group.total / total) * 100;
  return (
    <details>
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-hover">
        <IconTile icon={look.icon} tint={look.tint} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-3">
            <span className="truncate font-semibold">{look.label}</span>
            <Amount value={group.total} className="shrink-0 font-semibold" />
          </span>
          <span className="mt-1.5 flex items-center gap-3">
            <span aria-hidden="true" className={`tint-${look.tint} h-1.5 flex-1 overflow-hidden rounded-full`}>
              <span className="block h-full rounded-full bg-current" style={{ width: `${share}%` }} />
            </span>
            <span className="w-9 shrink-0 text-right text-small text-muted">
              {share < 1 ? '<1' : Math.round(share)}%
            </span>
          </span>
        </span>
      </summary>
      <ul className="border-t border-line bg-page/40 py-1">
        {group.items.map(item => (
          <li key={item.accountId}>
            <Link to={`/accounts/${item.accountId}`} className="flex items-center gap-3 py-2 pr-4 pl-16 hover:bg-hover">
              <span className="min-w-0 flex-1">
                <span className="block truncate">{item.name}</span>
                <span className="block text-small text-muted">
                  {lookOf(item).label}
                  {item.holder && `, ${item.holder}`}
                </span>
              </span>
              <Amount value={item.value} />
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}
