import type { Account } from '@richebutler/contract';
import { CircleCheck, Lock, TriangleAlert } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import {
  useBalanceAt,
  useBankBalances,
  useCurrentUser,
  useLockAccount,
  useSetCash,
  useSetEndings,
  useUnlockAccount,
} from '@/data/api';
import { addDays, formatFullDay, today } from '@/lib/date';
import { currencyName, parseMoney } from '@/lib/money';
import { moneyOf } from '@/pages/foreign-parts';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { DayField } from '@/ui/day-field';
import { Field, Problem } from '@/ui/field';
import { Section } from '@/ui/section';
import { rich, t } from '@/lib/i18n';

/** Compares the app with a statement. Once both agree, that balance is locked. */
export function ReconcileSection({ account }: { account: Account }) {
  const [open, setOpen] = useState(false);
  const unlock = useUnlockAccount(account.id);
  const { lockedUntil } = account;
  const ask = () => {
    if (window.confirm(t('Unlock {name}? Its older transactions can then be changed again.', { name: account.name })))
      unlock.mutate(undefined);
  };
  return (
    <Section title={t('Check against your bank')}>
      <div className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <Lock size={18} aria-hidden="true" className={`shrink-0 ${lockedUntil ? 'text-gain' : 'text-muted'}`} />
          <p className="min-w-0 flex-1 basis-60 text-muted">
            {lockedUntil
              ? t('Agreed with your bank on {lockedUntil}. The balance of that day cannot change by accident.', {
                  lockedUntil: formatFullDay(lockedUntil),
                })
              : t('Compare with a statement now and then. When both agree, the balance up to that day is locked.')}
          </p>
          {account.canEdit && !open && (
            <div className="flex gap-2">
              <Button onClick={() => setOpen(true)}>{lockedUntil ? t('Check again') : t('Check')}</Button>
              {lockedUntil && (
                <Button disabled={unlock.isPending} onClick={ask}>
                  {t('Unlock')}
                </Button>
              )}
            </div>
          )}
        </div>
        <PrintedBalance account={account} />
        <Problem error={unlock.error} />
        {open && <CheckForm account={account} onDone={() => setOpen(false)} />}
      </div>
    </Section>
  );
}

/** What the bank's own message said is in the account, next to what the app has. */
function PrintedBalance({ account }: { account: Account }) {
  const found = useBankBalances().data?.find(item => item.accountId === account.id);
  if (!found) return null;
  const bank = <Amount value={found.bank} format="total" className="font-semibold" />;
  const day = formatFullDay(found.date);
  return (
    <p className="mt-3 flex items-start gap-2">
      {found.agrees ? (
        <CircleCheck size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-gain" />
      ) : (
        <TriangleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-due" />
      )}
      {found.agrees ? (
        <span>{rich('A message from your bank said {bank} on {day}. The app agrees.', { bank, day })}</span>
      ) : (
        <span>
          {rich(
            'A message from your bank said {bank} on {day}, but the app has {app}. A payment may be missing, or there twice. {link}',
            {
              bank,
              day,
              app: <Amount value={found.app} format="total" className="font-semibold" />,
              link: (
                <Link
                  to={`/transactions?${new URLSearchParams({ account: account.id, to: found.date, from: account.lockedUntil ?? '2000-01-01' })}`}
                  className="font-semibold text-accent underline underline-offset-4"
                >
                  {t('Look through them')}
                </Link>
              ),
            }
          )}
        </span>
      )}
    </p>
  );
}

function CheckForm({ account, onDone }: { account: Account; onDone: () => void }) {
  const { currency, decimals } = moneyOf(account);
  const isCard = account.kind === 'card';
  // Today is not over, and later payments of a locked day would be refused.
  const [date, setDate] = useState(addDays(today(), -1));
  const [text, setText] = useState('');
  const lock = useLockAccount(account.id);
  const app = useBalanceAt(account.id, date);
  const typed = parseMoney(text, decimals);
  // A card statement says what is owed as a plain number.
  const bank = typed === null ? null : isCard ? 0 - typed : typed;
  const show = (value: number) => (currency === 'INR' ? null : { currency, decimals, amount: value });
  const difference = bank === null || !app.data ? null : bank - app.data.balance;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (difference === 0) lock.mutate({ date, balance: bank! }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="mt-4 flex flex-col gap-4 border-t border-line pt-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <DayField look="field" label={t('Last day of the statement')} max={today()} value={date} onChange={setDate} />
        <Field
          label={t('{word} then, in {currencyName}', {
            word: isCard ? t('Owed on it') : t('Balance'),
            currencyName: currencyName(currency),
          })}
          money={currency}
          autoComplete="off"
          required
          value={text}
          onChange={event => setText(event.target.value)}
        />
      </div>
      {app.data && difference !== null && (
        <p role="status" className="flex items-start gap-2">
          {difference === 0 ? (
            <CircleCheck size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-gain" />
          ) : (
            <TriangleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-due" />
          )}
          {difference === 0 ? (
            <span>{t('Both agree.')}</span>
          ) : (
            <span>
              {rich('The app has {amount}', {
                amount: (
                  <Amount
                    value={app.data.balance}
                    foreign={show(app.data.balance)}
                    format="total"
                    className="font-semibold"
                  />
                ),
              })}
              {rich(', so {amount} {word}. Something may be missing or twice there. {link}', {
                amount: (
                  <Amount value={Math.abs(difference)} foreign={show(Math.abs(difference))} className="font-semibold" />
                ),
                word: difference > 0 ? t('too little') : t('too much'),
                link: (
                  <Link
                    to={`/transactions?${new URLSearchParams({ account: account.id, to: date, from: account.lockedUntil ?? '2000-01-01' })}`}
                    className="font-semibold text-accent underline underline-offset-4"
                  >
                    {t('Look through them')}
                  </Link>
                ),
              })}
            </span>
          )}
        </p>
      )}
      <Problem error={app.error ?? lock.error} />
      <div className="flex gap-2">
        <Button type="submit" look="main" disabled={difference !== 0 || lock.isPending}>
          {t('Lock up to this day')}
        </Button>
        <Button onClick={onDone}>{t('Cancel')}</Button>
      </div>
    </form>
  );
}

/** No bank says what is in a wallet, so its owner does. */
export function CashSection({ account }: { account: Account }) {
  const save = useSetCash(account.id);
  const [text, setText] = useState('');
  const [problem, setProblem] = useState<string>();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const balance = parseMoney(text);
    if (balance === null || balance < 0) return setProblem(t('Enter an amount of zero or more.'));
    setProblem(undefined);
    save.mutate(balance, { onSuccess: () => setText('') });
  };
  return (
    <Section title={t('Count your cash')}>
      <form onSubmit={submit} className="flex flex-col items-start gap-3 p-4">
        <div className="w-full max-w-72">
          <Field
            label={t('In your wallet now, in ₹')}
            money
            autoComplete="off"
            required
            value={text}
            onChange={event => setText(event.target.value)}
            hint={t('Sets the balance. It counts as neither income nor spending.')}
          />
        </div>
        <Problem error={problem ?? save.error} />
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={save.isPending}>
            {t('Save')}
          </Button>
          {save.isSuccess && <span role="status">{t('Saved.')}</span>}
        </div>
      </form>
    </Section>
  );
}

/** Bank messages name an account by its last digits only. */
export function EndingsSection({ account }: { account: Account }) {
  const { features } = useCurrentUser();
  const save = useSetEndings(account.id);
  const [text, setText] = useState(account.endings.join(', '));
  const [problem, setProblem] = useState<string>();
  if (!features.messages || !account.canEdit || account.foreign) return null;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const endings = text.split(/[\s,]+/).filter(Boolean);
    if (endings.some(item => !/^\d{3,4}$/.test(item))) {
      return setProblem(t('Enter only the last 3 or 4 digits, such as 1234.'));
    }
    setProblem(undefined);
    save.mutate(endings);
  };
  return (
    <Section title={t('Bank messages')}>
      <form onSubmit={submit} className="flex flex-col gap-3 p-4">
        <Field
          label={t('Last digits')}
          inputMode="numeric"
          autoComplete="off"
          placeholder="1234"
          value={text}
          onChange={event => setText(event.target.value)}
          hint={t(
            'So that a message about “A/c XX1234” lands here. Use a comma between several, for example for its debit card.'
          )}
        />
        <Problem error={problem ?? save.error} />
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={save.isPending}>
            {t('Save')}
          </Button>
          {save.isSuccess && <p role="status">{t('Saved.')}</p>}
          <Link to="/messages" className="font-semibold text-accent">
            {t('Set up your phone')}
          </Link>
        </div>
      </form>
    </Section>
  );
}
