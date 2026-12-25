import type { Holding, HoldingEntryType, Paise, Units } from '@financetracker/contract';
import { FileUp, Plus, Trash2, TrendingUp } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useCurrentUser, useHoldingEntries, usePortfolio, useRemoveHandEntry } from '@/data/api';
import { useChosenSpace } from '@/data/space';
import { formatFullDay } from '@/lib/date';
import { usePreferences } from '@/lib/preferences';
import { NotFoundPage } from '@/pages/not-found';
import { HandEntryForm, PricesForm } from '@/pages/stock-forms';
import { Amount, RollingAmount } from '@/ui/amount';
import { Button, LINK_BUTTON } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Problem } from '@/ui/field';
import { Message } from '@/ui/message';
import { Section } from '@/ui/section';

const units = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 3, maximumFractionDigits: 4 });
const shares = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 4 });
const price = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 4 });

const TYPES: Record<HoldingEntryType, string> = {
  opening: 'Earlier units',
  buy: 'Bought',
  sip: 'SIP',
  switch_in: 'Switched in',
  reinvest: 'Reinvested',
  bonus: 'Bonus',
  split: 'Split',
  sell: 'Sold',
  switch_out: 'Switched out',
  reversal: 'Reversed',
  payout: 'Payout',
  charge: 'Charge',
};

export function InvestmentsPage() {
  const { features, spaces } = useCurrentUser();
  const space = useChosenSpace();
  const { data, error } = usePortfolio(space);
  const [openedId, setOpenedId] = useState<string>();
  const [pricing, setPricing] = useState(false);
  // Looked up again after each change, so the dialog never shows old numbers.
  const opened = data?.holdings.find(item => item.id === openedId);
  if (!features.investments) return <NotFoundPage />;

  const canAdd = spaces.some(item => item.role !== 'viewer' && (space === 'all' || item.id === space));
  const held = data?.holdings.filter(item => item.units > 0) ?? [];
  const funds = held.filter(item => item.kind === 'fund');
  const stocks = held.filter(item => item.kind === 'stock');
  const sold = data?.holdings.filter(item => item.units <= 0) ?? [];
  const rows = (holdings: Holding[]) =>
    holdings.map(item => <HoldingRow key={item.id} item={item} onOpen={() => setOpenedId(item.id)} />);

  return (
    <div className="max-w-6xl pb-4">
      <div className="flex min-h-(--control-h) flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h1 className="text-title font-bold">Investments</h1>
        {canAdd && (
          <div className="flex gap-2">
            <Link to="/investments/statement" className={LINK_BUTTON}>
              <FileUp size={16} aria-hidden="true" />
              Import CAS
            </Link>
            <Link to="/investments/trades" className={LINK_BUTTON}>
              <FileUp size={16} aria-hidden="true" />
              Import trades
            </Link>
          </div>
        )}
      </div>
      <div className="mt-3 flex flex-col gap-3">
        <Problem error={error} />
        {!data && !error && <div aria-busy="true" aria-label="Loading" className="skeleton h-40 rounded-card" />}
        {data?.holdings.length === 0 && (
          <div className="rounded-card border border-line bg-surface">
            <Message icon={TrendingUp} title="Nothing here yet">
              {canAdd
                ? 'Import a CAS from CAMS or KFintech for mutual funds, or the trades file of your broker for stocks and ETFs.'
                : 'An owner or editor can add investments to this space.'}
            </Message>
          </div>
        )}
        {data && data.holdings.length > 0 && (
          <>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-card border border-line bg-surface p-4 md:grid-cols-4">
              <Figure label="Value now">
                <RollingAmount value={data.value} className="text-title font-bold" />
              </Figure>
              <Figure label="Cost of what you hold">
                {data.invested === null ? 'Not known' : <Amount value={data.invested} />}
              </Figure>
              <Figure label="Gain">
                <Gain gain={data.gain} invested={data.invested} />
              </Figure>
              <Figure label="Yearly return (XIRR)">
                <Rate value={data.yearlyReturn} />
              </Figure>
            </dl>
            {data.yearlyReturn === null && (
              <p className="max-w-prose text-small text-muted">
                A yearly return needs 90 days and the full history of everything you hold.
              </p>
            )}
            {funds.length > 0 && <Section title="Mutual funds">{rows(funds)}</Section>}
            {stocks.length > 0 && (
              <Section
                title="Stocks and ETFs"
                action={
                  stocks.some(item => item.canEdit) && (
                    <Button small onClick={() => setPricing(true)}>
                      Update prices
                    </Button>
                  )
                }
              >
                {rows(stocks)}
              </Section>
            )}
            {sold.length > 0 && <Section title="Fully sold">{rows(sold)}</Section>}
            <p className="max-w-prose text-small text-muted">
              {(funds.length > 0 || stocks.length === 0) &&
                (data.dailyPrices
                  ? 'Fund prices are updated once a day from AMFI. '
                  : 'Fund prices come from your last statement. A server admin can turn on daily updates. ')}
              {stocks.length > 0 && 'Stock prices are the ones you enter, or your last trade. '}
              The gain leaves out payouts and tax. The yearly return counts payouts.
            </p>
          </>
        )}
      </div>
      <Dialog
        title={opened?.name ?? ''}
        open={opened !== undefined}
        onOpenChange={open => !open && setOpenedId(undefined)}
      >
        {opened && <History item={opened} />}
      </Dialog>
      <Dialog title="Update prices" open={pricing} onOpenChange={setPricing}>
        <PricesForm stocks={stocks.filter(item => item.canEdit)} onDone={() => setPricing(false)} />
      </Dialog>
    </div>
  );
}

function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col">
      <dt className="text-small text-muted">{label}</dt>
      <dd className="flex flex-1 items-center text-section font-semibold">{children}</dd>
    </div>
  );
}

function HoldingRow({ item, onOpen }: { item: Holding; onOpen: () => void }) {
  return (
    <button onClick={onOpen} className="flex w-full items-center gap-4 px-4 py-2 text-left hover:bg-hover">
      <span className="min-w-0 flex-1">
        <span className="block font-semibold md:truncate">{item.name}</span>
        <span className="block text-small text-muted">
          {item.account}
          {item.holder && `, ${item.holder}`}
          {item.folio && `, folio ending ${item.folio}`}
        </span>
        {item.units > 0 && (
          <span className="block text-small text-muted">
            <UnitCount value={item.units} whole={item.kind === 'stock'} /> {item.kind === 'stock' ? 'shares' : 'units'}{' '}
            at ₹{price.format(item.price / 10_000)} on {formatFullDay(item.priceDate)}
          </span>
        )}
      </span>
      <span className="shrink-0 text-right">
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
            <Rate value={item.yearlyReturn} /> a year
          </span>
        )}
      </span>
    </button>
  );
}

function Gain({ gain, invested }: { gain: Paise | null; invested: Paise | null }) {
  if (gain === null) return <span className="text-muted">Not known</span>;
  const share = invested ? (gain / invested) * 100 : null;
  return (
    <span className={gain < 0 ? 'text-loss' : 'text-gain'}>
      <Amount value={gain} format="signed" />
      {share !== null && ` (${formatRate(share)})`}
    </span>
  );
}

const formatRate = (value: number) => `${value < 0 ? '−' : '+'}${Math.abs(value).toFixed(1)}%`;

function Rate({ value }: { value: number | null }) {
  if (value === null) return <span className="text-muted">Not known</span>;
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
        {item.isin && `ISIN ${item.isin}. `}
        {isStock ? 'Last trade' : 'Known up to'} {formatFullDay(item.statementTo)}.
      </p>
      {isStock && item.canEdit && (
        <Button className="mb-2" onClick={() => setAdding(true)}>
          <Plus size={16} />
          Add trade, split or dividend
        </Button>
      )}
      <Problem error={error ?? remove.error} />
      {!data && !error && <div aria-busy="true" aria-label="Loading" className="skeleton h-40 rounded-card" />}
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
                  <UnitCount value={Math.abs(entry.units)} whole={isStock} /> {isStock ? 'shares' : 'units'}
                </span>
              )}
            </span>
            {entry.byHand && item.canEdit && (
              <Button
                small
                icon
                look="quiet"
                aria-label={`Remove ${TYPES[entry.type]} of ${formatFullDay(entry.date)}`}
                disabled={remove.isPending}
                onClick={() => {
                  if (window.confirm('Remove this entry?')) remove.mutate(entry.id);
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
