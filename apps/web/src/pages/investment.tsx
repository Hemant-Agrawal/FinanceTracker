import type { Asset, Bill, Holding, TaxKind } from '@richebutler/contract';
import { ArrowLeft, CalendarClock, Plus } from 'lucide-react';
import { useDeferredValue, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAccounts, useAssets, useBills, useCurrentUser, useHoldingTax, usePeopleOf, usePortfolio } from '@/data/api';
import { addDays, formatFullDay, today } from '@/lib/date';
import { rich, t } from '@/lib/i18n';
import { parseMoney } from '@/lib/money';
import { grow } from '@/lib/projection';
import { slugOf } from '@/lib/slug';
import { useNamed } from '@/lib/use-named';
import { AccountEntries } from '@/pages/account-entries';
import { ASSET_KINDS, AssetActions, AssetValues } from '@/pages/asset-parts';
import { BankDetails } from '@/pages/bank-details';
import { HistoryButton } from '@/pages/history-button';
import { DueText } from '@/pages/bill-parts';
import { BillForm } from '@/pages/bills';
import { BROKERS } from '@/pages/brokers';
import { HoldingHistory, price, UnitCount } from '@/pages/holding-parts';
import { HOLDING_KINDS, namedInvestments } from '@/pages/investments';
import { useWorthChart } from '@/pages/worth-chart';
import { NotFoundPage } from '@/pages/not-found';
import { Fact, FACTS } from '@/pages/wealth-overview';
import { AccountLink } from '@/ui/account-link';
import { Amount, formatRate, Gain, RollingAmount } from '@/ui/amount';
import { AvatarStack } from '@/ui/avatar';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { MoreOptions, TextChips } from '@/ui/entry-parts';
import { Field, Problem } from '@/ui/field';
import { IconTile } from '@/ui/icon-tile';
import { LineChart } from '@/ui/line-chart';
import { Split } from '@/ui/page';
import { Section } from '@/ui/section';

/** One fund, stock, deposit or anything else: what it is worth, what comes next, and what it could mean. */
export function InvestmentPage() {
  const { features } = useCurrentUser();
  const portfolio = usePortfolio('all');
  const assets = useAssets('all');
  const isReady = portfolio.data !== undefined && assets.data !== undefined;
  const id = useNamed(isReady ? namedInvestments(portfolio.data!.holdings, assets.data!) : undefined);
  if (!features.investments) return <NotFoundPage />;
  if (!isReady) {
    const error = portfolio.error ?? assets.error;
    if (error) return <Problem error={error} />;
    return <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-40 rounded-card" />;
  }
  const holding = portfolio.data!.holdings.find(item => item.id === id);
  if (holding) return <HoldingPage key={holding.id} item={holding} />;
  const asset = assets.data!.find(item => item.accountId === id);
  return asset ? <AssetPage key={asset.accountId} item={asset} /> : <NotFoundPage />;
}

const Back = () => (
  <Link to="/investments" className="inline-flex min-h-7 items-center gap-1 self-start text-muted hover:text-ink">
    <ArrowLeft size={14} aria-hidden="true" />
    {t('Investments')}
  </Link>
);

interface HeadProps {
  look: { label: string; icon: Parameters<typeof IconTile>[0]['icon']; tint: number };
  name: string;
  /** Set for one of several things in an account. */
  accountId?: string;
  /** Whose history to show. */
  historyId: string;
  holder?: string | null;
  spaceId: string;
  value: number;
  children: ReactNode;
}

function Head({ look, name, accountId, historyId, holder, spaceId, value, children }: HeadProps) {
  const people = usePeopleOf()(spaceId);
  return (
    <section aria-label={name} className="rounded-card border border-line bg-surface p-5">
      <div className="flex items-center gap-3">
        <IconTile icon={look.icon} tint={look.tint} />
        <div className="min-w-0 flex-1">
          <h1 className="text-title font-bold wrap-anywhere">{name}</h1>
          <p className="text-small text-muted">
            {look.label}
            {holder && `, ${holder}`}
            {accountId && (
              <>
                , <AccountLink id={accountId} />
              </>
            )}
          </p>
        </div>
        <span className="flex shrink-0 items-center gap-1">
          <span title={people.join(', ')} className="flex items-center">
            <AvatarStack names={people} shown={3} />
            <span className="sr-only">{people.join(', ')}</span>
          </span>
          <HistoryButton id={historyId} name={name} />
        </span>
      </div>
      <RollingAmount value={value} className="mt-4 block text-hero font-semibold" />
      {children}
    </section>
  );
}

function HoldingPage({ item }: { item: Holding }) {
  const chart = useWorthChart({ holding: item.id });
  const isStock = item.kind === 'stock';
  const isHeld = item.units > 0;
  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <Back />
      <Split
        side={
          <>
            <Head {...item} historyId={item.id} look={HOLDING_KINDS[item.kind]}>
              <p className="mt-2">
                <Gain gain={item.gain} invested={item.invested} />
              </p>
              <dl className={`mt-4 border-t border-line pt-3 ${FACTS}`}>
                <Fact label={t('Put in')}>
                  {item.invested === null ? t('Not known') : <Amount value={item.invested} />}
                </Fact>
                <Fact label={t('A year (XIRR)')}>
                  {item.yearlyReturn === null ? t('Not known') : formatRate(item.yearlyReturn)}
                </Fact>
                <Fact label={isStock ? t('Shares held') : t('Units held')}>
                  <UnitCount value={item.units} whole={isStock} />
                </Fact>
                <Fact label={t('Price, {date}', { date: formatFullDay(item.priceDate) })}>
                  ₹{price.format(item.price / 10_000)}
                </Fact>
                {item.provider && <Fact label={t('Provider')}>{item.provider}</Fact>}
                {item.broker && <Fact label={t('Broker')}>{BROKERS[item.broker].name}</Fact>}
                {item.isin && <Fact label="ISIN">{item.isin}</Fact>}
                {item.folio && <Fact label={t('Folio')}>•••• {item.folio}</Fact>}
              </dl>
            </Head>
            <Upcoming accountId={item.accountId} spaceId={item.spaceId} canAdd={item.canEdit} />
            {isHeld && item.invested !== null && <Tax item={item} />}
            {isHeld && <Projection value={item.value} rate={null} />}
          </>
        }
      >
        {chart && (
          <Section title={t('Value over time')}>
            <div className="p-4">{chart}</div>
          </Section>
        )}
        <Section title={t('Transactions')}>
          <div className="max-h-[70dvh] overflow-y-auto px-4 py-3">
            <HoldingHistory item={item} />
          </div>
        </Section>
      </Split>
    </div>
  );
}

function AssetPage({ item }: { item: Asset }) {
  const navigate = useNavigate();
  const accounts = useAccounts('all').data;
  const account = accounts?.find(row => row.id === item.accountId);
  const chart = useWorthChart({ account: item.accountId });
  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <Back />
      <Split
        side={
          <>
            <Head {...item} accountId={undefined} historyId={item.accountId} look={ASSET_KINDS[item.kind]}>
              {item.gain !== null && !item.closedOn && (
                <p className="mt-2">
                  <Gain gain={item.gain} invested={item.invested} />
                </p>
              )}
              <dl className={`mt-4 border-t border-line pt-3 ${FACTS}`}>
                {item.invested !== null && (
                  <Fact label={t('Put in')}>
                    <Amount value={item.invested} />
                  </Fact>
                )}
                {item.yearlyReturn !== null && <Fact label={t('A year (XIRR)')}>{formatRate(item.yearlyReturn)}</Fact>}
                {item.rate !== null && <Fact label={t('Interest a year')}>{item.rate / 100}%</Fact>}
                {item.provider && <Fact label={t('With')}>{item.provider}</Fact>}
                {item.maturesOn && <Fact label={t('Matures on')}>{formatFullDay(item.maturesOn)}</Fact>}
                {item.maturityValue !== null && (
                  <Fact label={t('Pays out')}>
                    <Amount value={item.maturityValue} />
                  </Fact>
                )}
                {item.closedOn && <Fact label={t('Closed on')}>{formatFullDay(item.closedOn)}</Fact>}
                <Fact label={t('Value of')}>{formatFullDay(item.valueDate)}</Fact>
              </dl>
              <AssetActions item={item} onGone={() => void navigate('/investments')} />
            </Head>
            {!item.closedOn && (
              <>
                <Upcoming
                  accountId={item.accountId}
                  spaceId={item.spaceId}
                  canAdd={item.canEdit}
                  monthly={item.monthly}
                  maturesOn={item.maturesOn}
                  maturityValue={item.maturityValue}
                />
                <Projection
                  value={item.value}
                  rate={item.rate === null ? null : item.rate / 100}
                  monthly={item.monthly}
                />
              </>
            )}
            {account && <BankDetails account={account} />}
          </>
        }
      >
        <Section title={t('Value over time')}>
          <div className="flex flex-col gap-4 p-4">
            {chart}
            <div>
              <AssetValues item={item} />
            </div>
          </div>
        </Section>
        {account && <AccountEntries account={account} slug={slugOf(account, accounts!)} />}
      </Split>
    </div>
  );
}

interface UpcomingProps {
  accountId: string;
  spaceId: string;
  canAdd: boolean;
  monthly?: number | null;
  maturesOn?: string | null;
  maturityValue?: number | null;
}

/** SIPs and other payments into the account, and the day it pays out. */
function Upcoming({ accountId, spaceId, canAdd, monthly, maturesOn, maturityValue }: UpcomingProps) {
  const { features } = useCurrentUser();
  const { data } = useBills('all');
  const [adding, setAdding] = useState(false);
  const bills = features.bills
    ? (data ?? []).filter(
        (bill): bill is Bill & { nextDue: string } => bill.targetId === accountId && bill.nextDue !== null
      )
    : [];
  const matures = maturesOn && maturesOn >= today() ? maturesOn : null;
  if (!features.bills && !matures) return null;
  return (
    <Section
      title={t('Coming up')}
      action={
        features.bills &&
        canAdd && (
          <Button small onClick={() => setAdding(true)}>
            <Plus size={14} aria-hidden="true" />
            {t('Add SIP')}
          </Button>
        )
      }
    >
      {bills
        .toSorted((a, b) => a.nextDue.localeCompare(b.nextDue))
        .map(bill => (
          <Link key={bill.id} to="/bills" className="flex items-center gap-3 px-4 py-2.5 hover:bg-hover">
            <CalendarClock size={18} aria-hidden="true" className="shrink-0 text-muted" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{bill.name}</span>
              <span className="block text-small text-muted">
                <DueText dueDate={bill.nextDue} />, {formatFullDay(bill.nextDue)}
              </span>
            </span>
            <Amount value={bill.amount} className="font-semibold" />
          </Link>
        ))}
      {matures && (
        <div className="flex items-center gap-3 px-4 py-2.5">
          <CalendarClock size={18} aria-hidden="true" className="shrink-0 text-muted" />
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{t('Matures')}</span>
            <span className="block text-small text-muted">{formatFullDay(matures)}</span>
          </span>
          {maturityValue != null && <Amount value={maturityValue} className="font-semibold" />}
        </div>
      )}
      {bills.length === 0 && !matures && (
        <p className="px-4 py-3 text-muted">{t('No SIP goes into this account yet. Add one to be reminded.')}</p>
      )}
      <Dialog title={t('Add SIP')} open={adding} onOpenChange={setAdding}>
        <BillForm
          start={{ kind: 'sip', spaceId, targetId: accountId, amount: monthly ?? undefined }}
          onDone={() => setAdding(false)}
        />
      </Dialog>
    </Section>
  );
}

const TAX_KINDS: { value: TaxKind; label: string }[] = [
  { value: 'equity', label: t('Shares or equity fund') },
  { value: 'debt', label: t('Debt fund') },
];
const percentOf = (text: string) => Number(text.replace(/[%\s]/g, '').replace(',', '.'));
const typedPaise = (text: string) => Math.max(0, parseMoney(text) ?? 0);

/** What would stay after selling today. The rules live on the server. */
function Tax({ item }: { item: Holding }) {
  const [kind, setKind] = useState<TaxKind>('equity');
  const [amountText, setAmountText] = useState('');
  const [usedText, setUsedText] = useState('');
  const [rateText, setRateText] = useState('30');
  const rate = Math.round(percentOf(rateText) * 100);
  const amount = typedPaise(amountText);
  const query = useDeferredValue({
    kind,
    incomeRate: Number.isFinite(rate) ? Math.min(5000, Math.max(0, rate)) : 3000,
    used: typedPaise(usedText),
    amount: amount > 0 && amount < item.value ? amount : undefined,
  });
  const { data, error } = useHoldingTax(item.id, query);
  const line = (label: string, gain: number, note: string) => (
    <div className="flex items-baseline justify-between gap-3">
      <dt>
        {label} <span className="text-small text-muted">{note}</span>
      </dt>
      <dd>
        <Amount value={gain} format="signed" />
      </dd>
    </div>
  );
  return (
    <Section title={t('Tax if you sell')}>
      <div className="flex flex-col gap-4 p-4">
        {item.kind === 'fund' && (
          <TextChips legend={t('What kind of fund is it?')} options={TAX_KINDS} value={kind} onChange={setKind} />
        )}
        <Field
          label={t('Sell for, in ₹')}
          money
          autoComplete="off"
          placeholder={t('Everything')}
          value={amountText}
          onChange={event => setAmountText(event.target.value)}
        />
        {kind === 'debt' ? (
          <Field
            label={t('Your income tax rate, in %')}
            inputMode="decimal"
            autoComplete="off"
            value={rateText}
            onChange={event => setRateText(event.target.value)}
          />
        ) : (
          <MoreOptions summary={t('Already sold this year')}>
            <Field
              label={t('Long-term gains already taken this financial year, in ₹')}
              money
              autoComplete="off"
              placeholder="0"
              value={usedText}
              onChange={event => setUsedText(event.target.value)}
              hint={t('₹1,25,000 a year is free, over everything you sell.')}
            />
          </MoreOptions>
        )}
        <Problem error={error} />
        {data && (
          <div aria-live="polite" className="flex flex-col gap-3">
            <div>
              <p className="text-muted">{t('Tax of about')}</p>
              <Amount value={data.tax} className="block text-title font-semibold" />
              <p className="text-muted">
                {rich('{amount} would stay', {
                  amount: <Amount value={data.left} className="font-semibold text-ink" />,
                })}
              </p>
            </div>
            <dl className="flex flex-col gap-1 border-t border-line pt-3">
              {line(
                kind === 'equity' ? t('Held up to a year') : t('Bought since April 2023'),
                data.short.gain,
                `${data.shortRate / 100}%`
              )}
              {line(
                kind === 'equity' ? t('Held for longer') : t('Bought before'),
                data.long.gain,
                `${data.longRate / 100}%`
              )}
              {data.exempt > 0 && line(t('Free of tax'), -data.exempt, '')}
            </dl>
            {data.next && data.next.saves > 0 && (
              <p className="rounded-control bg-hover px-3 py-2">
                {rich('Units from {bought} turn long term on {date}. Waiting for that saves about {saves}.', {
                  bought: formatFullDay(addDays(data.next.date, -366)),
                  date: formatFullDay(data.next.date),
                  saves: <Amount value={data.next.saves} className="font-semibold" />,
                })}
              </p>
            )}
            <p className="text-small text-muted">
              {t(
                'An estimate by the Indian rules for 2026-27, with cess and without surcharge. The oldest units are sold first. Units from before February 2018 can cost less. Ask a tax adviser before you decide.'
              )}
            </p>
          </div>
        )}
      </div>
    </Section>
  );
}

const USUAL_RATE = 10;
const YEARS = ['5', '10', '15', '20', '30'].map(value => ({ value, label: value }));

/**
 * What it could come to with a yearly growth that someone picks. It starts with the interest, if there is any. What a fund
 * did so far is no start, because a few good months say little about many years.
 */
function Projection({ value, rate, monthly }: { value: number; rate: number | null; monthly?: number | null }) {
  const [monthlyText, setMonthlyText] = useState(monthly ? String(monthly / 100) : '');
  const [rateText, setRateText] = useState(String(rate ?? USUAL_RATE));
  const [years, setYears] = useState('10');
  const more = typedPaise(monthlyText);
  const percent = percentOf(rateText);
  const isValid = Number.isFinite(percent) && percent > -100 && percent <= 100;
  const values = grow(value, more, isValid ? percent : 0, Number(years));
  const putIn = value + more * 12 * Number(years);
  const now = Number(today().slice(0, 4));
  return (
    <Section title={t('What could it become?')}>
      <div className="flex flex-col gap-4 p-4">
        <div className="grid grid-cols-2 gap-3">
          <Field
            label={t('Add each month, in ₹')}
            money
            autoComplete="off"
            placeholder="0"
            value={monthlyText}
            onChange={event => setMonthlyText(event.target.value)}
          />
          <Field
            label={t('Growth a year, in %')}
            inputMode="decimal"
            autoComplete="off"
            value={rateText}
            onChange={event => setRateText(event.target.value)}
          />
        </div>
        <TextChips legend={t('In how many years?')} options={YEARS} value={years} onChange={setYears} />
        {isValid && (
          <div aria-live="polite">
            <Amount value={Math.round(values.at(-1)! / 100) * 100} className="block text-title font-semibold" />
            <p className="mb-3 text-muted">
              {rich('of which {putIn} is what you have now and add', { putIn: <Amount value={putIn} /> })}
            </p>
            <LineChart
              title={t('What it could become, year by year')}
              points={values.map((worth, index) => ({ label: String(now + index), value: worth }))}
            >
              {t('Point at the line to see each year.')}
            </LineChart>
          </div>
        )}
        <p className="text-small text-muted">
          {t('Only a calculation. Real returns go up and down, and nobody can promise them.')}
        </p>
      </div>
    </Section>
  );
}
