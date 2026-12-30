import { Column, Columns } from '@/ui/page';
import type { NetWorthGroup } from '@richebutler/contract';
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
import { useCurrentUser, useNetWorth } from '@/data/api';
import { useChosenSpace } from '@/data/space';
import { lookOf } from '@/lib/account-look';
import { useWorthChart } from '@/pages/worth-chart';
import { AddWorth } from '@/pages/add-worth';
import { Amount, RollingAmount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { HideAmounts } from '@/ui/hide-amounts';
import { InOwnCurrency } from '@/ui/second-currency';
import { IconTile } from '@/ui/icon-tile';
import { Problem } from '@/ui/field';
import { Message } from '@/ui/message';
import { t } from '@/lib/i18n';
import { SpacePills } from '@/ui/space-pills';

const GROUPS: Record<NetWorthGroup['key'], { label: string; icon: LucideIcon; tint: number }> = {
  cash: { label: t('Cash and bank'), icon: Banknote, tint: 0 },
  funds: { label: t('Mutual funds'), icon: TrendingUp, tint: 1 },
  stocks: { label: t('Stocks'), icon: ChartCandlestick, tint: 3 },
  fixed: { label: t('Deposits and bonds'), icon: PiggyBank, tint: 2 },
  retirement: { label: t('PPF, EPF and NPS'), icon: Umbrella, tint: 5 },
  property: { label: t('Real estate'), icon: Building2, tint: 2 },
  gold: { label: t('Gold'), icon: Gem, tint: 4 },
  vehicles: { label: t('Vehicles'), icon: Car, tint: 5 },
  lent: { label: t('Others owe you'), icon: HandCoins, tint: 1 },
  other: { label: t('Everything else'), icon: Shapes, tint: 3 },
  loans: { label: t('Loans'), icon: Landmark, tint: 4 },
  cards: { label: t('Credit cards'), icon: CreditCard, tint: 4 },
  friends: { label: t('You owe friends'), icon: Split, tint: 5 },
  overdrawn: { label: t('Overdrawn accounts'), icon: TriangleAlert, tint: 2 },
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
    <div className="page-wide flex flex-col gap-4 pb-4">
      <h1 className="text-title font-bold">{t('Net worth')}</h1>
      <SpacePills />
      <Problem error={error} />
      {!data && !error && <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-48 rounded-card" />}
      {data && (
        <Columns>
          <Column>
            <section aria-label={t('Overall')} className="rounded-card border border-line bg-surface p-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="flex items-center gap-1 text-muted">
                    {t('Net worth')}
                    <HideAmounts />
                  </p>
                  <RollingAmount value={data.net} className="mt-1 block text-hero font-semibold" />
                  <InOwnCurrency value={data.net} className="mt-1.5" />
                </div>
                {canAdd && (
                  <Button look="main" onClick={() => setAdding(true)}>
                    <Plus size={16} />
                    {t('Add asset or loan')}
                  </Button>
                )}
              </div>
              {!isEmpty && (
                <div className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(min(100%,150px),1fr))] gap-3">
                  <div className="rounded-control bg-hover px-3 py-3">
                    <p className="text-small text-muted">{t('You own')}</p>
                    <Amount value={data.totalOwned} className="text-section font-semibold text-gain" />
                  </div>
                  <div className="rounded-control bg-hover px-3 py-3">
                    <p className="text-small text-muted">{t('You owe')}</p>
                    <Amount
                      value={data.totalOwed}
                      className={`text-section font-semibold ${data.totalOwed > 0 ? 'text-loss' : ''}`}
                    />
                  </div>
                </div>
              )}
            </section>
            {!isEmpty && <History />}
          </Column>
          {!isEmpty && (
            <Column>
              {data.owned.length > 0 && <Side title={t('What you own')} groups={data.owned} total={data.totalOwned} />}
              {data.owed.length > 0 && <Side title={t('What you owe')} groups={data.owed} total={data.totalOwed} />}
            </Column>
          )}
        </Columns>
      )}
      {isEmpty && (
        <div className="rounded-card border border-line bg-surface">
          <Message icon={Scale} title={t('Everything you own, less what you owe')}>
            {t('Add your flat, PPF, gold or home loan. Bank accounts, funds and cards count by themselves.')}
          </Message>
        </div>
      )}
      <AddWorth open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}

function History() {
  const chart = useWorthChart({ space: useChosenSpace() });
  if (!chart) return null;
  return (
    <section aria-label={t('Over time')} className="rounded-card border border-line bg-surface p-5">
      <h2 className="mb-1 text-section font-semibold">{t('Over time')}</h2>
      {chart}
      <p className="mt-3 text-small text-muted">{t('Investments count at the prices known by then.')}</p>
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
            <Link
              to={item.groupId ? `/splitting/${item.groupId}` : `/accounts/${item.accountId}`}
              className="flex items-center gap-3 py-2 pr-4 pl-16 hover:bg-hover"
            >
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
