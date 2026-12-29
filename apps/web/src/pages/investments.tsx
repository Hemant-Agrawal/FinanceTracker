import type { AssetKind, Holding, HoldingEntryType, Units } from '@richebutler/contract';
import { Plus, Trash2, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { useAssets, useCurrentUser, useHoldingEntries, usePortfolio, useRemoveHandEntry } from '@/data/api';
import { useChosenSpace } from '@/data/space';
import { formatFullDay } from '@/lib/date';
import { usePreferences } from '@/lib/preferences';
import { AddWorth } from '@/pages/add-worth';
import { ASSET_KINDS, AssetDetail, AssetRow, isLoan } from '@/pages/asset-parts';
import { NotFoundPage } from '@/pages/not-found';
import { GroupTile } from '@/pages/split-with';
import { HandEntryForm, PricesForm } from '@/pages/stock-forms';
import { Amount, formatRate, Gain, RollingAmount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { IconTile } from '@/ui/entry-parts';
import { Problem } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';
import { rich, t } from '@/lib/i18n';
import { SpacePills } from '@/ui/space-pills';

const units = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 3, maximumFractionDigits: 4 });
const shares = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 4 });
const price = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 4 });

const TYPES: Record<HoldingEntryType, string> = {
  opening: t('Earlier units'),
  buy: t('Bought'),
  sip: 'SIP',
  switch_in: t('Switched in'),
  reinvest: t('Reinvested'),
  bonus: t('Bonus'),
  split: t('Split|shares'),
  sell: t('Sold'),
  switch_out: t('Switched out'),
  reversal: t('Reversed'),
  payout: t('Payout'),
  charge: t('Charge'),
};

export function InvestmentsPage() {
  const { features, spaces } = useCurrentUser();
  const space = useChosenSpace();
  const portfolio = usePortfolio(space);
  const assets = useAssets(space);
  const error = portfolio.error ?? assets.error;
  // Shown together, so the total never appears without its parts.
  const data = assets.data && portfolio.data;
  const [openedId, setOpenedId] = useState<string>();
  const [openedAssetId, setOpenedAssetId] = useState<string>();
  const [pricing, setPricing] = useState(false);
  const [adding, setAdding] = useState(false);
  // Looked up again after each change, so the dialog never shows old numbers.
  const opened = data?.holdings.find(item => item.id === openedId);
  const openedAsset = assets.data?.find(item => item.accountId === openedAssetId);
  if (!features.investments) return <NotFoundPage />;

  const canAdd = spaces.some(item => item.role !== 'viewer' && (space === 'all' || item.id === space));
  const held = data?.holdings.filter(item => item.units > 0) ?? [];
  const funds = held.filter(item => item.kind === 'fund');
  const stocks = held.filter(item => item.kind === 'stock');
  const sold = data?.holdings.filter(item => item.units <= 0) ?? [];
  // Loans are under net worth. They are nothing you invested in.
  const owned = assets.data?.filter(item => !isLoan(item.kind)) ?? [];
  const open = owned.filter(item => !item.closedOn);
  const closed = owned.filter(item => item.closedOn);
  const isEmpty = data?.holdings.length === 0 && owned.length === 0;
  const assetRows = (items: typeof open) =>
    items.map(item => <AssetRow key={item.accountId} item={item} onOpen={() => setOpenedAssetId(item.accountId)} />);
  const rows = (holdings: Holding[]) =>
    holdings.map(item => <HoldingRow key={item.id} item={item} onOpen={() => setOpenedId(item.id)} />);
  const sum = (items: { value: number }[]) => items.reduce((total, item) => total + item.value, 0);
  const parts = [
    { label: t('Mutual funds'), value: sum(funds), tint: 1 },
    { label: t('Stocks and ETFs'), value: sum(stocks), tint: 3 },
    ...(Object.keys(ASSET_KINDS) as AssetKind[]).map(kind => ({
      label: ASSET_KINDS[kind].label,
      value: sum(open.filter(item => item.kind === kind)),
      tint: ASSET_KINDS[kind].tint,
    })),
  ].filter(part => part.value > 0);

  return (
    <div className="flex max-w-4xl flex-col gap-4 pb-4">
      <h1 className="sr-only">{t('Investments')}</h1>
      <SpacePills />
      <Problem error={error} />
      {!data && !error && <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-40 rounded-card" />}
      {data && (
        <section aria-label={t('Overall')} className="rounded-card border border-line bg-surface p-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-muted">{t('Everything you invested is worth')}</p>
              <RollingAmount value={data.value} className="mt-2 block text-hero font-semibold" />
              {!isEmpty && (
                <p className="mt-2">
                  <Gain gain={data.gain} invested={data.invested} />
                  {data.invested !== null && (
                    <span className="text-muted">
                      {' '}
                      {rich('on {amount} put in', { amount: <Amount value={data.invested} /> })}
                    </span>
                  )}
                </p>
              )}
            </div>
            {canAdd && (
              <Button look="main" onClick={() => setAdding(true)}>
                <Plus size={16} />
                {t('Add investment')}
              </Button>
            )}
          </div>
          {parts.length > 1 && <Mix parts={parts} total={data.value} />}
          {data.holdings.length > 0 && (
            <p className="mt-4 border-t border-line pt-3 text-small text-muted">
              {data.yearlyReturn === null ? (
                t('Your yearly return shows up once your funds and stocks have 90 days and their full history.')
              ) : (
                <>
                  {rich('Your funds and stocks grew by {rate} a year (XIRR).', {
                    rate: <Rate value={data.yearlyReturn} />,
                  })}
                </>
              )}
            </p>
          )}
        </section>
      )}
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
          {funds.length > 0 && <Section title={t('Mutual funds')}>{rows(funds)}</Section>}
          {stocks.length > 0 && (
            <Section
              title={t('Stocks and ETFs')}
              action={
                stocks.some(item => item.canEdit) && (
                  <Button small onClick={() => setPricing(true)}>
                    {t('Update prices')}
                  </Button>
                )
              }
            >
              {rows(stocks)}
            </Section>
          )}
          {open.length > 0 && <Section title={t('Everything else you own')}>{assetRows(open)}</Section>}
          {sold.length + closed.length > 0 && (
            <Section title={t('Sold or closed')}>
              {rows(sold)}
              {assetRows(closed)}
            </Section>
          )}
          <p className="max-w-prose px-1 text-small text-muted">
            {funds.length > 0 &&
              (data.dailyPrices
                ? t('Fund prices are updated once a day from AMFI. ')
                : t('Fund prices come from your last statement. A server admin can turn on daily updates. '))}
            {stocks.length > 0 && t('Stock prices are the ones you enter, or your last trade. ')}
            {open.length > 0 && t('Everything else is worth what you last entered, plus money moved in since. ')}
            {open.some(item => item.invested === null) &&
              t('The total gain is not known until you enter what was put into each of them. ')}
            {t('The gain leaves out payouts and tax. The yearly return counts payouts.')}
          </p>
        </>
      )}
      <Dialog
        title={opened?.name ?? ''}
        open={opened !== undefined}
        onOpenChange={open => !open && setOpenedId(undefined)}
      >
        {opened && <History item={opened} />}
      </Dialog>
      <Dialog
        title={openedAsset?.name ?? ''}
        open={openedAsset !== undefined}
        onOpenChange={next => !next && setOpenedAssetId(undefined)}
      >
        {openedAsset && <AssetDetail item={openedAsset} onGone={() => setOpenedAssetId(undefined)} />}
      </Dialog>
      <AddWorth open={adding} onClose={() => setAdding(false)} />
      <Dialog title={t('Update prices')} open={pricing} onOpenChange={setPricing}>
        <PricesForm stocks={stocks.filter(item => item.canEdit)} onDone={() => setPricing(false)} />
      </Dialog>
    </div>
  );
}

/** What the whole is made of. The names below say the same, so the bar itself is only a picture. */
function Mix({ parts, total }: { parts: { label: string; value: number; tint: number }[]; total: number }) {
  return (
    <div className="mt-5">
      <div aria-hidden="true" className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
        {parts.map(part => (
          <span key={part.label} className={`tint-${part.tint}`} style={{ width: `${(part.value / total) * 100}%` }}>
            <span className="block h-full bg-current" />
          </span>
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5">
        {parts.map(part => (
          <li key={part.label} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={`tint-${part.tint} size-2 overflow-hidden rounded-full`}>
              <span className="block h-full bg-current" />
            </span>
            {part.label} <span className="text-muted">{Math.round((part.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function HoldingRow({ item, onOpen }: { item: Holding; onOpen: () => void }) {
  return (
    <button
      onClick={onOpen}
      className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-left hover:bg-hover"
    >
      {item.kind === 'stock' ? <GroupTile name={item.name} /> : <IconTile icon={TrendingUp} tint={1} />}
      <span className="min-w-0 flex-1 basis-40">
        <span className="block font-semibold md:truncate">{item.name}</span>
        <span className="block text-small text-muted">
          {item.account}
          {item.holder && `, ${item.holder}`}
          {item.folio && t(', folio ending {folio}', { folio: item.folio })}
        </span>
        {item.units > 0 && (
          <span className="block text-small text-muted">
            {rich('{unitcount} {word} at ₹{format} on {priceDate}', {
              unitcount: <UnitCount value={item.units} whole={item.kind === 'stock'} />,
              word: item.kind === 'stock' ? t('shares') : t('units'),
              format: price.format(item.price / 10_000),
              priceDate: formatFullDay(item.priceDate),
            })}
          </span>
        )}
      </span>
      {/* Under the name on phones, where a fund’s long name needs the width. */}
      <span className="shrink-0 text-right max-sm:w-full max-sm:pl-12 max-sm:text-left">
        {item.units > 0 && (
          <>
            <Amount value={item.value} className="block font-semibold" />
            <span className="block text-small">
              <Gain gain={item.gain} invested={item.invested} />
            </span>
          </>
        )}
        {item.yearlyReturn !== null && (
          <span className="block text-small text-muted">
            {rich('{rate} a year', { rate: <Rate value={item.yearlyReturn} /> })}
          </span>
        )}
      </span>
    </button>
  );
}

function Rate({ value }: { value: number | null }) {
  if (value === null) return <span className="text-muted">{t('Not known')}</span>;
  return <span className={value < 0 ? 'text-loss' : 'text-gain'}>{formatRate(value)}</span>;
}

function UnitCount({ value, whole }: { value: Units; whole?: boolean }) {
  const { amountsHidden } = usePreferences();
  return amountsHidden ? '••••' : (whole ? shares : units).format(value / 10_000);
}

function History({ item }: { item: Holding }) {
  const { data, error } = useHoldingEntries(item.id);
  const remove = useRemoveHandEntry(item.id);
  const [adding, setAdding] = useState(false);
  const isStock = item.kind === 'stock';
  if (adding) return <HandEntryForm target={{ holdingId: item.id }} onDone={() => setAdding(false)} />;
  return (
    <>
      <p className="mb-2 text-small text-muted">
        {item.isin && t('ISIN {isin}. ', { isin: item.isin })}
        {isStock ? t('Last trade') : t('Known up to')} {formatFullDay(item.statementTo)}.
      </p>
      {isStock && item.canEdit && (
        <Button className="mb-2" onClick={() => setAdding(true)}>
          <Plus size={16} />
          {t('Add trade, split or dividend')}
        </Button>
      )}
      <Problem error={error ?? remove.error} />
      {!data && !error && <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-40 rounded-card" />}
      <ul className="divide-y divide-line">
        {data?.map(entry => (
          <li key={entry.id} className="flex items-center gap-3 py-2">
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{TYPES[entry.type]}</span>
              <span className="block text-small text-muted">
                {formatFullDay(entry.date)}
                {entry.text !== TYPES[entry.type] && `, ${entry.text}`}
              </span>
            </span>
            <span className="shrink-0 text-right">
              {entry.amount !== null && <Amount value={Math.abs(entry.amount)} className="block" />}
              {entry.units !== null && (
                <span className="block text-small text-muted">
                  {entry.units < 0 ? '−' : '+'}
                  <UnitCount value={Math.abs(entry.units)} whole={isStock} /> {isStock ? t('shares') : t('units')}
                </span>
              )}
            </span>
            {entry.byHand && item.canEdit && (
              <Button
                small
                icon
                look="quiet"
                aria-label={t('Remove {value} of {date}', {
                  value: TYPES[entry.type],
                  date: formatFullDay(entry.date),
                })}
                disabled={remove.isPending}
                onClick={() => {
                  if (window.confirm(t('Remove this entry?'))) remove.mutate(entry.id);
                }}
              >
                <Trash2 size={14} />
              </Button>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
