import type { LoanItem, LoansPage, Paise, Prepayment } from '@richebutler/contract';
import { Lightbulb } from 'lucide-react';
import { useDeferredValue, useState } from 'react';
import { usePrepayment } from '@/data/api';
import { rich, t } from '@/lib/i18n';
import { parseMoney, typedMoney } from '@/lib/money';
import { describeMonths } from '@/pages/asset-parts';
import { Amount, RollingAmount } from '@/ui/amount';
import { MoreOptions, TextChips } from '@/ui/entry-parts';
import { Field, Problem } from '@/ui/field';

/** These are estimates, and paise would make them look exact. */
export const whole = (amount: Paise) => Math.round(amount / 100) * 100;
export const rateText = (rate: number) => `${rate / 100}%`;

const WHEN = ['0', '3', '6', '12', '24'].map(value => ({
  value,
  label: value === '0' ? t('Now') : t('In {count} months', { count: value }),
}));
const KEEP: { value: Prepayment['keep']; label: string }[] = [
  { value: 'emi', label: t('Finish sooner') },
  { value: 'end', label: t('Smaller EMI') },
];

/** The question behind it: what does one more rupee in this loan save? */
export function Extra({ loan, spare }: { loan: LoanItem; spare: LoansPage['spare'] }) {
  const best = [...spare].sort((a, b) => b.amount - a.amount)[0];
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
      </div>
      <div className="grid gap-5 p-4 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <div className="flex flex-col gap-4">
          <Field
            label={t('Once, in ₹')}
            money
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
            money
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
