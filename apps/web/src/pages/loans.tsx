import type { LoanItem, LoanStep, Paise } from '@richebutler/contract';
import { HandCoins, Plus } from 'lucide-react';
import { useState } from 'react';
import { useAssets, useCurrentUser, useLoans, useLoanSteps, useVault } from '@/data/api';
import { useChosenSpace } from '@/data/space';
import { formatFullDay, formatMonth } from '@/lib/date';
import { rich, t } from '@/lib/i18n';
import { slugOf } from '@/lib/slug';
import { AddWorth } from '@/pages/add-worth';
import { ASSET_KINDS, isLoan } from '@/pages/asset-parts';
import { whole } from '@/pages/loan-extra';
import { NotFoundPage } from '@/pages/not-found';
import { Fact, FACTS, WealthOverview } from '@/pages/wealth-overview';
import { WealthTable, type WealthRow } from '@/pages/wealth-table';
import { Amount, RollingAmount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Donut } from '@/ui/donut';
import { IconTile } from '@/ui/icon-tile';
import { Problem } from '@/ui/field';
import { LineChart } from '@/ui/line-chart';
import { Message } from '@/ui/message';

const POINTS = 60;

/** What is still owed after each month, over all of these loans together. */
function pointsOf(owed: Paise, steps: LoanStep[][]) {
  const months = Math.max(0, ...steps.map(list => list.length));
  const longest = steps.find(list => list.length === months) ?? [];
  const every = Math.max(1, Math.ceil(months / POINTS));
  const points = [{ label: t('Today'), value: owed }];
  for (let month = every; month < months + every; month += every) {
    const at = Math.min(month, months) - 1;
    points.push({
      label: formatMonth(longest[at]!.date.slice(0, 7)),
      value: steps.reduce((sum, list) => sum + (list[at]?.left ?? 0), 0),
    });
  }
  return points;
}

/** Every loan in one list, with what it still costs and when it ends. */
export function LoansPage() {
  const { features, spaces } = useCurrentUser();
  const space = useChosenSpace();
  const { data, error } = useLoans(space);
  const assets = useAssets('all');
  const vault = useVault();
  const [adding, setAdding] = useState(false);
  const loans = data?.loans ?? [];
  const known = loans.filter(loan => loan.plan);
  const steps = useLoanSteps(known.map(loan => loan.accountId));
  if (!features.investments) return <NotFoundPage />;

  const canAdd = spaces.some(item => item.role !== 'viewer');
  const every = assets.data?.filter(item => isLoan(item.kind)).map(({ accountId, name }) => ({ id: accountId, name }));
  const sum = (items: LoanItem[], pick: (loan: LoanItem) => number) =>
    items.reduce((total, loan) => total + pick(loan), 0);
  const isReady = data !== undefined && every !== undefined;
  const isEmpty = isReady && every.length === 0;
  const open: WealthRow[] = loans.map(loan => {
    const category = ASSET_KINDS[loan.kind];
    const ending = vault.data?.find(item => item.accountId === loan.accountId)?.ending;
    return {
      id: loan.accountId,
      to: `/loans/${slugOf({ id: loan.accountId, name: loan.name }, every ?? [])}`,
      name: loan.name,
      tile: <IconTile icon={category.icon} tint={category.tint} />,
      detail: [
        loan.provider,
        ending && `•••• ${ending}`,
        loan.endsOn && t('ends {month}', { month: formatMonth(loan.endsOn.slice(0, 7)) }),
      ]
        .filter(Boolean)
        .join(', '),
      category,
      spaceId: loan.spaceId,
      start: loan.start.amount,
      startNote: formatFullDay(loan.start.date),
      rate: loan.rate === null ? null : { value: loan.rate / 100, label: t('interest') },
      value: loan.owed,
      valueNote: loan.emi !== null && rich('{amount} a month', { amount: <Amount value={loan.emi} /> }),
      isClosed: false,
    };
  });
  const closed = (assets.data ?? [])
    .filter(item => isLoan(item.kind) && item.closedOn && (space === 'all' || item.spaceId === space))
    .map((item): WealthRow => {
      const category = ASSET_KINDS[item.kind];
      return {
        id: item.accountId,
        to: `/loans/${slugOf({ id: item.accountId, name: item.name }, every ?? [])}`,
        name: item.name,
        tile: <IconTile icon={category.icon} tint={category.tint} />,
        detail: [item.provider, t('closed on {closedOn}', { closedOn: formatFullDay(item.closedOn!) })]
          .filter(Boolean)
          .join(', '),
        category,
        spaceId: item.spaceId,
        start: null,
        rate: item.rate === null ? null : { value: item.rate / 100, label: t('interest') },
        value: 0,
        isClosed: true,
      };
    });
  const ready = steps.every(list => list !== undefined) ? steps.map(list => list!) : [];
  const owedKnown = sum(known, loan => loan.owed);
  const lastEnd = known
    .map(loan => loan.endsOn!)
    .sort()
    .at(-1);

  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <div className="flex min-h-(--control-h) flex-wrap items-center justify-between gap-2">
        <h1 className="text-title font-bold">{t('Loans')}</h1>
        {canAdd && (
          <Button look="main" onClick={() => setAdding(true)}>
            <Plus size={16} />
            {t('Add loan')}
          </Button>
        )}
      </div>
      <Problem error={error ?? assets.error} />
      {!isReady && !error && <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-60 rounded-card" />}
      {isEmpty && (
        <div className="rounded-card border border-line bg-surface">
          <Message icon={HandCoins} title={t('No loans here')}>
            {t('Add a loan with its rate and EMI. Then you see what it still costs, and what paying extra saves.')}
          </Message>
        </div>
      )}
      {isReady && !isEmpty && (
        <>
          {loans.length > 0 && (
            <WealthOverview label={t('Overall')}>
              <div>
                <p className="text-muted">{t('You still owe')}</p>
                <RollingAmount value={sum(loans, loan => loan.owed)} className="mt-2 block text-hero font-semibold" />
                {known.length > 0 && (
                  <p className="mt-2 text-muted">
                    {rich('and {amount} of interest on top, if nothing changes', {
                      amount: (
                        <Amount
                          value={whole(sum(known, loan => loan.plan!.interest))}
                          className="font-semibold text-ink"
                        />
                      ),
                    })}
                  </p>
                )}
                <dl className={`mt-4 ${FACTS}`}>
                  <Fact label={t('EMIs a month')}>
                    <Amount value={sum(loans, loan => loan.emi ?? 0)} />
                  </Fact>
                  {lastEnd && <Fact label={t('Free of debt in')}>{formatMonth(lastEnd.slice(0, 7))}</Fact>}
                </dl>
              </div>
              {loans.length > 1 ? (
                <Donut
                  title={t('What you owe, by loan')}
                  parts={loans.map(loan => ({ label: loan.name, value: loan.owed }))}
                />
              ) : (
                known.length > 0 && (
                  <Donut
                    title={t('What you will still pay')}
                    parts={[
                      { label: t('Loan'), value: owedKnown },
                      { label: t('Interest'), value: whole(sum(known, loan => loan.plan!.interest)) },
                    ]}
                  />
                )
              )}
              {ready.length > 0 && known.length > 0 && (
                <div className="lg:col-span-2 xl:col-span-1">
                  <h2 className="mb-1 font-semibold">{t('How it goes down')}</h2>
                  <LineChart title={t('What is still owed, month by month')} points={pointsOf(owedKnown, ready)}>
                    {t('With the EMIs of today')}
                  </LineChart>
                </div>
              )}
            </WealthOverview>
          )}
          <WealthTable
            label={t('Loans')}
            rows={[...open, ...closed]}
            startLabel={t('Started with')}
            rateLabel={t('Rate')}
            valueLabel={t('Still owed')}
            closedLabel={t('Paid off')}
            placeholder={t('Search loans')}
          />
        </>
      )}
      <AddWorth only="loans" open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}
