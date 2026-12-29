import type { LoanItem, LoansPage as Loans, Paise, Prepayment } from '@richebutler/contract';
import { HandCoins, Lightbulb, Plus } from 'lucide-react';
import { useDeferredValue, useState } from 'react';
import { useAssets, useCurrentUser, useLoans, usePrepayment } from '@/data/api';
import { formatMonth } from '@/lib/date';
import { rich, t } from '@/lib/i18n';
import { parseMoney, typedMoney } from '@/lib/money';
import { AddWorth } from '@/pages/add-worth';
import { ASSET_KINDS, AssetDetail, describeMonths } from '@/pages/asset-parts';
import { NotFoundPage } from '@/pages/not-found';
import { Amount, RollingAmount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { IconTile, MoreOptions, TextChips } from '@/ui/entry-parts';
import { Field, Problem, SelectField } from '@/ui/field';
import { Message } from '@/ui/message';
import { SharedMark } from '@/ui/shared-mark';

/** These are estimates, and paise would make them look exact. */
const whole = (amount: Paise) => Math.round(amount / 100) * 100;
const rateText = (rate: number) => `${rate / 100}%`;

/** What every loan still costs, and what paying extra would save. */
export function LoansPage() {
  const { features, spaces } = useCurrentUser();
  const { data, error } = useLoans();
  const assets = useAssets('all');
  const [adding, setAdding] = useState(false);
  const [openedId, setOpenedId] = useState<string>();
  if (!features.investments) return <NotFoundPage />;
  const opened = assets.data?.find(item => item.accountId === openedId);
  const canAdd = spaces.some(item => item.role !== 'viewer');
  const loans = data?.loans ?? [];
  const sum = (pick: (loan: LoanItem) => number) => loans.reduce((total, loan) => total + pick(loan), 0);
  const known = loans.filter(loan => loan.plan);
  const add = canAdd && (
    <Button look="main" onClick={() => setAdding(true)}>
      <Plus size={16} />
      {t('Add loan')}
    </Button>
  );
  return (
    <div className="flex max-w-4xl flex-col gap-4 pb-4">
      <h1 className="sr-only">{t('Loans')}</h1>
      <Problem error={error} />
      {!data && !error && <div aria-busy="true" aria-label={t('Loading')} className="skeleton h-60 rounded-card" />}
      {data && loans.length === 0 && (
        <div className="rounded-card border border-line bg-surface">
          <Message icon={HandCoins} title={t('No loans here')} action={add}>
            {t('Add a loan with its rate and EMI. Then you see what it still costs, and what paying extra saves.')}
          </Message>
        </div>
      )}
      {data && loans.length > 0 && (
        <>
          <section aria-label={t('Overall')} className="rounded-card border border-line bg-surface p-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-muted">{t('You still owe')}</p>
                <RollingAmount value={sum(loan => loan.owed)} className="mt-2 block text-hero font-semibold" />
                {known.length > 0 && (
                  <p className="mt-2 text-muted">
                    {rich('and {amount} of interest on top, if nothing changes', {
                      amount: (
                        <Amount
                          value={whole(sum(loan => loan.plan?.interest ?? 0))}
                          className="font-semibold text-ink"
                        />
                      ),
                    })}
                  </p>
                )}
              </div>
              {add}
            </div>
          </section>
          <ul className="flex flex-col gap-3">
            {loans.map(loan => (
              <li key={loan.accountId}>
                <LoanCard loan={loan} onOpen={() => setOpenedId(loan.accountId)} />
              </li>
            ))}
          </ul>
          {known.length > 0 && <Extra loans={known} spare={data.spare} />}
        </>
      )}
      <AddWorth open={adding} onClose={() => setAdding(false)} />
      <Dialog
        title={opened?.name ?? ''}
        open={opened !== undefined}
        onOpenChange={next => !next && setOpenedId(undefined)}
      >
        {opened && <AssetDetail item={opened} onGone={() => setOpenedId(undefined)} />}
      </Dialog>
    </div>
  );
}

function LoanCard({ loan, onOpen }: { loan: LoanItem; onOpen: () => void }) {
  const { icon, tint, label } = ASSET_KINDS[loan.kind];
  return (
    <button
      onClick={onOpen}
      className="flex w-full flex-col gap-3 rounded-card border border-line bg-surface p-4 text-left hover:bg-hover"
    >
      <span className="flex w-full items-center gap-3">
        <IconTile icon={icon} tint={tint} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-section font-semibold">{loan.name}</span>
          <span className="block text-small text-muted">
            {[loan.provider ?? label, loan.rate !== null && rateText(loan.rate)].filter(Boolean).join(', ')}
            <SharedMark spaceId={loan.spaceId} />
          </span>
        </span>
        <Amount value={loan.owed} className="shrink-0 text-section font-semibold" />
      </span>
      {loan.plan ? (
        <span className="grid w-full grid-cols-2 gap-3 text-small sm:grid-cols-4">
          <Fact label={t('EMI')}>
            <Amount value={loan.emi!} />
          </Fact>
          <Fact label={t('Left|time')}>{describeMonths(loan.plan.months)}</Fact>
          <Fact label={t('Ends')}>{formatMonth(loan.endsOn!.slice(0, 7))}</Fact>
          <Fact label={t('Interest to come')}>
            <Amount value={whole(loan.plan.interest)} />
          </Fact>
        </span>
      ) : (
        <span className="text-small text-due">
          {loan.rate === null || loan.emi === null
            ? t('Enter the rate and the EMI to see what it still costs.')
            : t('The EMI does not cover the interest, so this loan never ends. Check both.')}
        </span>
      )}
    </button>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span>
      <span className="block text-muted">{label}</span>
      <span className="block text-body font-semibold">{children}</span>
    </span>
  );
}

const WHEN = ['0', '3', '6', '12', '24'].map(value => ({
  value,
  label: value === '0' ? t('Now') : t('In {count} months', { count: value }),
}));
const KEEP: { value: Prepayment['keep']; label: string }[] = [
  { value: 'emi', label: t('Finish sooner') },
  { value: 'end', label: t('Smaller EMI') },
];

/** The question behind it: what does one more rupee in this loan save? */
function Extra({ loans, spare }: { loans: LoanItem[]; spare: Loans['spare'] }) {
  const best = [...spare].sort((a, b) => b.amount - a.amount)[0];
  const [loanId, setLoanId] = useState(loans[0]!.accountId);
  const loan = loans.find(item => item.accountId === loanId) ?? loans[0]!;
  const usual = Math.min(loan.owed, best?.amount ?? 1_00_000_00);
  const [onceText, setOnceText] = useState(typedMoney(usual));
  const [monthlyText, setMonthlyText] = useState('');
  const [when, setWhen] = useState('0');
  const [keep, setKeep] = useState<Prepayment['keep']>('emi');
  const [feeText, setFeeText] = useState('');
  const amount = (text: string) => Math.max(0, parseMoney(text) ?? 0);
  const fee = Math.round(Number(feeText.replace(/[%\s]/g, '').replace(',', '.') || 0) * 100);
  const input = useDeferredValue({
    once: amount(onceText),
    afterMonths: Number(when),
    monthly: amount(monthlyText),
    keep,
    feeRate: Number.isFinite(fee) ? Math.min(1000, Math.max(0, fee)) : 0,
  });
  const { data, error } = usePrepayment(loan.accountId, input);
  const isAsked = input.once > 0 || input.monthly > 0;
  return (
    <section aria-label={t('Pay extra')} className="rounded-card border border-line bg-surface">
      <div className="border-b border-line px-4 py-3">
        <h2 className="text-section font-semibold">{t('What if you pay extra?')}</h2>
        {loans.length > 1 && (
          <p className="text-muted">
            {rich('{name} has the highest rate, so extra money saves most there.', {
              name: <strong className="text-ink">{loans[0]!.name}</strong>,
            })}
          </p>
        )}
      </div>
      <div className="grid gap-5 p-4 md:grid-cols-2">
        <div className="flex flex-col gap-4">
          {loans.length > 1 && (
            <SelectField label={t('Loan')} value={loan.accountId} onChange={event => setLoanId(event.target.value)}>
              {loans.map(item => (
                <option key={item.accountId} value={item.accountId}>
                  {item.name}, {rateText(item.rate!)}
                </option>
              ))}
            </SelectField>
          )}
          <Field
            label={t('Once, in ₹')}
            inputMode="decimal"
            autoComplete="off"
            value={onceText}
            onChange={event => setOnceText(event.target.value)}
            hint={
              best
                ? rich('{account} could spare about {amount} without running short in the next 60 days.', {
                    account: best.account,
                    amount: <Amount value={best.amount} />,
                  })
                : t('Your accounts have nothing to spare in the next 60 days.')
            }
          />
          <TextChips
            legend={t('When')}
            options={WHEN.filter(item => Number(item.value) < loan.plan!.months)}
            value={when}
            onChange={setWhen}
          />
          <Field
            label={t('With every EMI, in ₹')}
            inputMode="decimal"
            autoComplete="off"
            value={monthlyText}
            onChange={event => setMonthlyText(event.target.value)}
          />
          <TextChips legend={t('And then')} options={KEEP} value={keep} onChange={setKeep} />
          <MoreOptions summary={t('Fee of the bank')}>
            <Field
              label={t('Fee on the extra payment, in %')}
              inputMode="decimal"
              autoComplete="off"
              placeholder="0"
              value={feeText}
              onChange={event => setFeeText(event.target.value)}
              hint={t('Look in your loan papers. Loans with a floating rate often have none.')}
            />
          </MoreOptions>
        </div>
        <div aria-live="polite" className="flex flex-col gap-4">
          {!isAsked && <p className="text-muted">{t('Enter an amount to see what it saves.')}</p>}
          {isAsked && <Problem error={error} />}
          {isAsked && !error && data && (
            <>
              <div>
                <p className="text-muted">{t('You would save')}</p>
                <RollingAmount
                  value={whole(data.result.saved)}
                  className={`mt-2 block text-hero font-semibold ${data.result.saved > 0 ? 'text-gain' : 'text-loss'}`}
                />
                <p className="mt-2 text-muted">
                  {data.result.monthsSaved > 0
                    ? t('in interest, and finish {time} sooner', { time: describeMonths(data.result.monthsSaved) })
                    : rich('in interest, with an EMI of {emi} instead of {before}', {
                        emi: <Amount value={data.result.emi} className="font-semibold text-ink" />,
                        before: <Amount value={loan.emi!} />,
                      })}
                </p>
                {data.result.fee > 0 && (
                  <p className="text-small text-muted">
                    {rich('The fee of {fee} is taken off already.', { fee: <Amount value={data.result.fee} /> })}
                  </p>
                )}
              </div>
              {data.later.length > 1 && <Waiting later={data.later} chosen={input.afterMonths} />}
              <p className="flex gap-2 text-small text-muted">
                <Lightbulb size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                <span>
                  {t(
                    'Paying into the loan is like earning {rate} a year for certain. Keep money for emergencies first. Tax benefits of the loan are not counted here.',
                    { rate: rateText(loan.rate!) }
                  )}
                </span>
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

/** The best time is nearly always now. This shows how much waiting costs. */
function Waiting({ later, chosen }: { later: { afterMonths: number; saved: number }[]; chosen: number }) {
  const most = Math.max(1, ...later.map(item => item.saved));
  return (
    <div>
      <h3 className="mb-2 font-semibold">{t('What waiting costs')}</h3>
      <ul className="flex flex-col gap-2">
        {later.map(({ afterMonths, saved }) => (
          <li key={afterMonths}>
            <span className="flex justify-between gap-3">
              <span className={afterMonths === chosen ? 'font-semibold' : ''}>
                {afterMonths === 0 ? t('Paid now') : t('In {count} months', { count: afterMonths })}
              </span>
              <span className="text-right">
                <Amount value={whole(saved)} format="total" className="font-semibold" />
                {saved < most && (
                  <span className="text-small text-muted">
                    {' '}
                    {rich('({amount} less)', { amount: <Amount value={whole(most) - whole(saved)} /> })}
                  </span>
                )}
              </span>
            </span>
            <span aria-hidden="true" className="mt-1 block h-2 overflow-hidden rounded-full bg-hover">
              <span
                className={`block h-full rounded-full ${afterMonths === chosen ? 'bg-accent' : 'bg-field-line'}`}
                style={{ width: `${Math.max(0, (saved / most) * 100)}%` }}
              />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
