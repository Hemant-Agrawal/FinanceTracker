import type { Asset, AssetKind, Holding, HoldingKind } from '@richebutler/contract';
import { ChartCandlestick, FileUp, Plus, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useAssets, useCurrentUser, usePortfolio } from '@/data/api';
import { useChosenSpace } from '@/data/space';
import { formatFullDay } from '@/lib/date';
import { t } from '@/lib/i18n';
import { slugOf } from '@/lib/slug';
import { AddWorth, ImportWorth } from '@/pages/add-worth';
import { ASSET_KINDS, isLoan } from '@/pages/asset-parts';
import { UnitCount } from '@/pages/holding-parts';
import { useWorthChart } from '@/pages/worth-chart';
import { NotFoundPage } from '@/pages/not-found';
import { GroupTile } from '@/pages/split-with';
import { PricesForm } from '@/pages/stock-forms';
import { Fact, FACTS, WealthOverview } from '@/pages/wealth-overview';
import { WealthTable, type WealthRow } from '@/pages/wealth-table';
import { Amount, formatRate, Gain, RollingAmount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Donut } from '@/ui/donut';
import { IconTile } from '@/ui/icon-tile';
import { Problem } from '@/ui/field';
import { Message } from '@/ui/message';

export const HOLDING_KINDS = {
  fund: { label: t('Mutual fund'), icon: TrendingUp, tint: 1 },
  stock: { label: t('Stock or ETF'), icon: ChartCandlestick, tint: 3 },
};

/** The category that a link asks for, such as the one from Accounts. */
const labelOf = (kind: string | null): string | undefined =>
  (HOLDING_KINDS[kind as HoldingKind] ?? ASSET_KINDS[kind as AssetKind])?.label;

/** Funds, stocks and everything typed in by hand, under one kind of name for the address. */
export const namedInvestments = (holdings: Holding[], assets: Asset[]) => [
  ...holdings.map(({ id, name }) => ({ id, name })),
  ...assets.filter(item => !isLoan(item.kind)).map(({ accountId, name }) => ({ id: accountId, name })),
];

export function InvestmentsPage() {
  const { features, spaces } = useCurrentUser();
  const space = useChosenSpace();
  const portfolio = usePortfolio(space);
  const assets = useAssets(space);
  const chart = useWorthChart({ space, of: 'investments' });
  // Names are told apart over all spaces, also while only one is shown.
  const [everyHolding, everyAsset] = [usePortfolio('all').data?.holdings, useAssets('all').data];
  const [params] = useSearchParams();
  const [pricing, setPricing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);
  if (!features.investments) return <NotFoundPage />;

  const error = portfolio.error ?? assets.error;
  // Shown together, so the total never appears without its parts.
  const data = assets.data && everyHolding && everyAsset && portfolio.data;
  const canAdd = spaces.some(item => item.role !== 'viewer');
  const owned = assets.data?.filter(item => !isLoan(item.kind)) ?? [];
  const named = namedInvestments(everyHolding ?? [], everyAsset ?? []);
  const linkTo = (id: string, name: string) => `/investments/${slugOf({ id, name }, named)}`;
  const isEmpty = data !== undefined && space === 'all' && named.length === 0;
  const rows = data && [
    ...data.holdings.map((item): WealthRow => {
      const category = HOLDING_KINDS[item.kind];
      return {
        id: item.id,
        to: linkTo(item.id, item.name),
        name: item.name,
        tile:
          item.kind === 'stock' ? (
            <GroupTile name={item.name} />
          ) : (
            <IconTile icon={category.icon} tint={category.tint} />
          ),
        detail: [item.account, item.holder, item.folio && t('folio ending {folio}', { folio: item.folio })]
          .filter(Boolean)
          .join(', '),
        category,
        spaceId: item.spaceId,
        start: item.invested,
        startNote: item.units > 0 && (
          <>
            <UnitCount value={item.units} whole={item.kind === 'stock'} />{' '}
            {item.kind === 'stock' ? t('shares') : t('units')}
          </>
        ),
        rate: item.yearlyReturn === null ? null : { value: item.yearlyReturn, label: 'XIRR', isGain: true },
        value: item.value,
        valueNote: item.gain !== null && item.units > 0 && <Gain gain={item.gain} invested={item.invested} />,
        isClosed: item.units <= 0,
      };
    }),
    ...owned.map((item): WealthRow => {
      const category = ASSET_KINDS[item.kind];
      return {
        id: item.accountId,
        to: linkTo(item.accountId, item.name),
        name: item.name,
        tile: <IconTile icon={category.icon} tint={category.tint} />,
        detail: [
          item.provider,
          item.holder,
          item.closedOn
            ? t('closed on {closedOn}', { closedOn: formatFullDay(item.closedOn) })
            : item.maturesOn
              ? t('matures on {maturesOn}', { maturesOn: formatFullDay(item.maturesOn) })
              : t('valued on {valueDate}', { valueDate: formatFullDay(item.valueDate) }),
        ]
          .filter(Boolean)
          .join(', '),
        category,
        spaceId: item.spaceId,
        start: item.invested,
        rate: item.rate === null ? null : { value: item.rate / 100, label: t('interest') },
        value: item.value,
        valueNote: item.gain !== null && !item.closedOn && <Gain gain={item.gain} invested={item.invested} />,
        isClosed: item.closedOn !== null,
      };
    }),
  ];
  const parts = Map.groupBy(rows?.filter(row => !row.isClosed) ?? [], row => row.category.label);
  const stocks = data?.holdings.filter(item => item.kind === 'stock' && item.units > 0 && item.canEdit) ?? [];

  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <div className="flex min-h-(--control-h) flex-wrap items-center justify-between gap-2">
        <h1 className="text-title font-bold">{t('Investments')}</h1>
        <div className="flex gap-2">
          {stocks.length > 0 && <Button onClick={() => setPricing(true)}>{t('Update prices')}</Button>}
          {canAdd && (
            <>
              <Button onClick={() => setImporting(true)}>
                <FileUp size={16} />
                {t('Import')}
              </Button>
              <Button look="main" onClick={() => setAdding(true)}>
                <Plus size={16} />
                {t('Add')}
              </Button>
            </>
          )}
        </div>
      </div>
      <Problem error={error} />
      {!data && !error && <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-52 rounded-card" />}
      {isEmpty && (
        <div className="rounded-card border border-line bg-surface">
          <Message icon={TrendingUp} title={t('See everything you own in one place')}>
            {canAdd
              ? t(
                  'Mutual funds and stocks come from one file each. Deposits, PPF, property, gold and more take a few seconds by hand.'
                )
              : t('An owner or editor can add investments to this space.')}
          </Message>
        </div>
      )}
      {data && !isEmpty && (
        <>
          <WealthOverview label={t('Overall')}>
            <div>
              <p className="text-muted">{t('Everything you invested is worth')}</p>
              <RollingAmount value={data.value} className="mt-2 block text-hero font-semibold" />
              <p className="mt-2">
                <Gain gain={data.gain} invested={data.invested} />
              </p>
              <dl className={`mt-4 ${FACTS}`}>
                <Fact label={t('Put in')}>
                  {data.invested === null ? t('Not known') : <Amount value={data.invested} />}
                </Fact>
                {data.holdings.length > 0 && (
                  <Fact label={t('Funds and stocks, a year')}>
                    {data.yearlyReturn === null ? (
                      <span className="text-muted">{t('Not known')}</span>
                    ) : (
                      <span className={data.yearlyReturn < 0 ? 'text-loss' : 'text-gain'}>
                        {formatRate(data.yearlyReturn)}
                      </span>
                    )}
                  </Fact>
                )}
              </dl>
            </div>
            <Donut
              title={t('What it is made of')}
              parts={[...parts].map(([label, items]) => ({
                label,
                value: items.reduce((sum, item) => sum + item.value, 0),
              }))}
            >
              <span className="text-muted">{t('In all')}</span>
              <Amount value={data.value} format="short" className="font-semibold" />
            </Donut>
            {chart && (
              <div className="lg:col-span-2 xl:col-span-1">
                <h2 className="mb-1 font-semibold">{t('Over time')}</h2>
                {chart}
              </div>
            )}
          </WealthOverview>
          <WealthTable
            label={t('Investments')}
            rows={rows}
            startLabel={t('Put in')}
            rateLabel={t('A year')}
            valueLabel={t('Worth now')}
            closedLabel={t('Sold or closed')}
            placeholder={t('Search investments')}
            startWith={labelOf(params.get('kind'))}
          />
          <p className="max-w-prose px-1 text-small text-muted">
            {data.holdings.some(item => item.kind === 'fund') &&
              (data.dailyPrices
                ? t('Fund prices are updated once a day from AMFI. ')
                : t('Fund prices come from your last statement. A server admin can turn on daily updates. '))}
            {stocks.length > 0 && t('Stock prices are the ones you enter, or your last trade. ')}
            {t('The gain leaves out payouts and tax. The yearly return counts payouts.')}
          </p>
        </>
      )}
      <AddWorth only="investments" open={adding} onClose={() => setAdding(false)} />
      <ImportWorth open={importing} onClose={() => setImporting(false)} />
      <Dialog title={t('Update prices')} open={pricing} onOpenChange={setPricing}>
        <PricesForm stocks={stocks} onDone={() => setPricing(false)} />
      </Dialog>
    </div>
  );
}
