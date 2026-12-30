import type { Asset, LoanItem, LoansPage, LoanStep } from '@richebutler/contract';
import { ArrowLeft, BellPlus } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAccounts, useAssets, useBills, useCurrentUser, useLoans, useLoanSteps, usePeopleOf } from '@/data/api';
import { formatFullDay, formatMonth } from '@/lib/date';
import { rich, t } from '@/lib/i18n';
import { slugOf } from '@/lib/slug';
import { useNamed } from '@/lib/use-named';
import { AccountEntries } from '@/pages/account-entries';
import { ASSET_KINDS, AssetActions, describeMonths, isLoan } from '@/pages/asset-parts';
import { DueText } from '@/pages/bill-parts';
import { BillForm } from '@/pages/bills';
import { BankDetails } from '@/pages/bank-details';
import { HistoryButton } from '@/pages/history-button';
import { Extra, rateText, whole } from '@/pages/loan-extra';
import { PaidFacts, RecordPrepayment } from '@/pages/loan-payments';
import { NotFoundPage } from '@/pages/not-found';
import { Fact, FACTS } from '@/pages/wealth-overview';
import { Amount, RollingAmount } from '@/ui/amount';
import { AvatarStack } from '@/ui/avatar';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Problem } from '@/ui/field';
import { IconTile } from '@/ui/icon-tile';
import { Split } from '@/ui/page';
import { Section } from '@/ui/section';

/** One loan: what is left, the EMIs to come, and what paying extra would save. */
export function LoanPage() {
  const { features } = useCurrentUser();
  const assets = useAssets('all');
  const loans = useLoans();
  const every = assets.data?.filter(item => isLoan(item.kind));
  const id = useNamed(every?.map(({ accountId, name }) => ({ id: accountId, name })));
  if (!features.investments) return <NotFoundPage />;
  if (!every || !loans.data) {
    const error = assets.error ?? loans.error;
    if (error) return <Problem error={error} />;
    return <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-40 rounded-card" />;
  }
  const item = every.find(row => row.accountId === id);
  if (!item) return <NotFoundPage />;
  const loan = loans.data.loans.find(row => row.accountId === id);
  return <OneLoan key={item.accountId} item={item} loan={loan} spare={loans.data.spare} />;
}

interface OneLoanProps {
  item: Asset;
  /** Not there once it is paid off. */
  loan: LoanItem | undefined;
  spare: LoansPage['spare'];
}

function OneLoan({ item, loan, spare }: OneLoanProps) {
  const navigate = useNavigate();
  const accounts = useAccounts('all').data;
  const account = accounts?.find(row => row.id === item.accountId);
  const people = usePeopleOf()(item.spaceId);
  const steps = useLoanSteps(loan?.plan ? [loan.accountId] : [])[0];
  const look = ASSET_KINDS[item.kind];
  const owed = loan?.owed ?? 0;
  const paid = loan ? Math.max(0, loan.start.amount - loan.owed) : 0;
  const share = loan && loan.start.amount > 0 ? Math.round((paid / loan.start.amount) * 100) : 100;
  return (
    <div className="page-wide flex flex-col gap-4 pb-4">
      <Link to="/loans" className="inline-flex min-h-7 items-center gap-1 self-start text-muted hover:text-ink">
        <ArrowLeft size={14} aria-hidden="true" />
        {t('Loans')}
      </Link>
      <Split
        side={
          <>
            <section aria-label={item.name} className="rounded-card border border-line bg-surface p-5">
              <div className="flex items-center gap-3">
                <IconTile icon={look.icon} tint={look.tint} />
                <div className="min-w-0 flex-1">
                  <h1 className="text-title font-bold wrap-anywhere">{item.name}</h1>
                  <p className="text-small text-muted">
                    {[look.label, item.provider, item.holder].filter(Boolean).join(', ')}
                  </p>
                </div>
                <span className="flex shrink-0 items-center gap-1">
                  <span title={people.join(', ')} className="flex items-center">
                    <AvatarStack names={people} shown={3} />
                    <span className="sr-only">{people.join(', ')}</span>
                  </span>
                  <HistoryButton id={item.accountId} name={item.name} />
                </span>
              </div>
              <p className="mt-4 text-muted">
                {item.closedOn
                  ? t('Paid off on {closedOn}', { closedOn: formatFullDay(item.closedOn) })
                  : t('Still owed')}
              </p>
              <RollingAmount value={owed} className="mt-1 block text-hero font-semibold" />
              {loan && paid > 0 && (
                <div className="mt-3">
                  <span
                    role="progressbar"
                    aria-label={t('Paid back')}
                    aria-valuenow={share}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="block h-2 overflow-hidden rounded-full bg-hover"
                  >
                    <span className="block h-full rounded-full bg-gain" style={{ width: `${share}%` }} />
                  </span>
                  <p className="mt-1 text-small text-muted">
                    {rich('{paid} of {start} paid back since {date}', {
                      paid: <Amount value={paid} />,
                      start: <Amount value={loan.start.amount} />,
                      date: formatFullDay(loan.start.date),
                    })}
                  </p>
                </div>
              )}
              <dl className={`mt-4 border-t border-line pt-3 ${FACTS}`}>
                {item.rate !== null && <Fact label={t('Interest a year')}>{rateText(item.rate)}</Fact>}
                {item.monthly !== null && (
                  <Fact label={t('EMI')}>
                    <Amount value={item.monthly} />
                  </Fact>
                )}
                {loan?.plan && (
                  <>
                    <Fact label={t('Left|time')}>{describeMonths(loan.plan.months)}</Fact>
                    <Fact label={t('Ends')}>{formatMonth(loan.endsOn!.slice(0, 7))}</Fact>
                    <Fact label={t('Interest to come')}>
                      <Amount value={whole(loan.plan.interest)} />
                    </Fact>
                  </>
                )}
                {loan && <PaidFacts loan={loan} />}
              </dl>
              {loan && !loan.plan && (
                <p className="mt-3 text-small text-due">
                  {loan.rate === null || loan.emi === null
                    ? t('Enter the rate and the EMI to see what it still costs.')
                    : t('The EMI does not cover the interest, so this loan never ends. Check both.')}
                </p>
              )}
              <AssetActions item={item} onGone={() => void navigate('/loans')} />
            </section>
            {loan && steps && steps.length > 0 && <Emis loan={loan} steps={steps} canAdd={item.canEdit} />}
            {account && <BankDetails account={account} />}
          </>
        }
      >
        {loan?.plan && <Extra loan={loan} spare={spare} />}
        {account && (
          <AccountEntries
            account={account}
            slug={slugOf(account, accounts!)}
            action={loan && item.canEdit && <RecordPrepayment loan={loan} />}
          />
        )}
      </Split>
    </div>
  );
}

const SHOWN = 6;

/** The next EMIs, and how much of each is only interest. */
function Emis({ loan, steps, canAdd }: { loan: LoanItem; steps: LoanStep[]; canAdd: boolean }) {
  const { features } = useCurrentUser();
  const { data } = useBills('all');
  const [all, setAll] = useState(false);
  const [adding, setAdding] = useState(false);
  // An EMI is a bill like any other, so it is only known by its amount.
  const bill = data?.find(
    item => features.bills && item.kind === 'emi' && item.spaceId === loan.spaceId && item.amount === loan.emi
  );
  const year = steps.slice(0, 12);
  const sum = (pick: (step: LoanStep) => number) => year.reduce((total, step) => total + pick(step), 0);
  return (
    <Section
      title={t('EMIs to come')}
      action={
        features.bills &&
        canAdd &&
        !bill && (
          <Button small onClick={() => setAdding(true)}>
            <BellPlus size={14} aria-hidden="true" />
            {t('Remind me')}
          </Button>
        )
      }
    >
      {bill?.nextDue && (
        <Link to="/bills" className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-hover">
          <span className="min-w-0">
            <span className="block truncate font-semibold">{bill.name}</span>
            <span className="block text-small text-muted">
              <DueText dueDate={bill.nextDue} />, {formatFullDay(bill.nextDue)}
            </span>
          </span>
          <Amount value={bill.amount} className="font-semibold" />
        </Link>
      )}
      <div className={all ? 'max-h-96 overflow-y-auto' : ''}>
        <table className="w-full">
          <thead className="sticky top-0 bg-surface">
            <tr className="text-small text-muted">
              <th scope="col" className="py-2 pl-4 text-left font-medium">
                {t('Month')}
              </th>
              <th scope="col" className="py-2 pl-2 text-right font-medium">
                {t('Interest')}
              </th>
              <th scope="col" className="py-2 pl-2 text-right font-medium">
                {t('Loan')}
              </th>
              <th scope="col" className="py-2 pr-4 pl-2 text-right font-medium">
                {t('Left|money')}
              </th>
            </tr>
          </thead>
          <tbody>
            {(all ? steps : steps.slice(0, SHOWN)).map(step => (
              <tr key={step.date} className="border-t border-line">
                <td className="py-1.5 pl-4">{formatMonth(step.date.slice(0, 7))}</td>
                <td className="py-1.5 pl-2 text-right text-muted">
                  <Amount value={whole(step.interest)} />
                </td>
                <td className="py-1.5 pl-2 text-right">
                  <Amount value={whole(step.principal)} />
                </td>
                <td className="py-1.5 pr-4 pl-2 text-right font-medium">
                  <Amount value={whole(step.left)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-small text-muted">
        <span>
          {rich('Next 12 months: {interest} interest, {principal} of the loan', {
            interest: <Amount value={whole(sum(step => step.interest))} className="font-medium text-ink" />,
            principal: <Amount value={whole(sum(step => step.principal))} className="font-medium text-ink" />,
          })}
        </span>
        {steps.length > SHOWN && (
          <button type="button" className="font-semibold text-accent hover:underline" onClick={() => setAll(!all)}>
            {all ? t('Show less') : t('Show all {count}', { count: steps.length })}
          </button>
        )}
      </div>
      <Dialog title={t('EMI of {name}', { name: loan.name })} open={adding} onOpenChange={setAdding}>
        <BillForm
          start={{
            kind: 'emi',
            spaceId: loan.spaceId,
            name: t('EMI of {name}', { name: loan.name }),
            amount: loan.emi ?? undefined,
          }}
          onDone={() => setAdding(false)}
        />
      </Dialog>
    </Section>
  );
}
