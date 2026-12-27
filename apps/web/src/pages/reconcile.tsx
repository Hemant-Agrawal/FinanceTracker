import type { Account } from '@financetracker/contract';
import { CircleCheck, Lock, TriangleAlert } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useBalanceAt, useCurrentUser, useLockAccount, useSetEndings, useUnlockAccount } from '@/data/api';
import { addDays, formatFullDay, today } from '@/lib/date';
import { currencyName, parseMoney } from '@/lib/money';
import { moneyOf } from '@/pages/foreign-parts';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Field, Problem } from '@/ui/field';
import { Section } from '@/ui/section';

/** Compares the app with a statement. Once both agree, that balance is locked. */
export function ReconcileSection({ account }: { account: Account }) {
  const [open, setOpen] = useState(false);
  const unlock = useUnlockAccount(account.id);
  const { lockedUntil } = account;
  const ask = () => {
    if (window.confirm(`Unlock ${account.name}? Its older transactions can then be changed again.`))
      unlock.mutate(undefined);
  };
  return (
    <Section title="Check against your bank">
      <div className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <Lock size={18} aria-hidden="true" className={`shrink-0 ${lockedUntil ? 'text-gain' : 'text-muted'}`} />
          <p className="min-w-0 flex-1 basis-60 text-muted">
            {lockedUntil
              ? `Agreed with your bank on ${formatFullDay(lockedUntil)}. The balance of that day cannot change by accident.`
              : 'Compare with a statement now and then. When both agree, the balance up to that day is locked.'}
          </p>
          {account.canEdit && !open && (
            <div className="flex gap-2">
              <Button onClick={() => setOpen(true)}>{lockedUntil ? 'Check again' : 'Check'}</Button>
              {lockedUntil && (
                <Button disabled={unlock.isPending} onClick={ask}>
                  Unlock
                </Button>
              )}
            </div>
          )}
        </div>
        <Problem error={unlock.error} />
        {open && <CheckForm account={account} onDone={() => setOpen(false)} />}
      </div>
    </Section>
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
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label="Last day of the statement"
          type="date"
          required
          max={today()}
          value={date}
          onChange={event => setDate(event.target.value)}
        />
        <Field
          label={`${isCard ? 'Owed on it' : 'Balance'} then, in ${currencyName(currency)}`}
          inputMode="decimal"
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
            <span>Both agree.</span>
          ) : (
            <span>
              The app has{' '}
              <Amount
                value={app.data.balance}
                foreign={show(app.data.balance)}
                format="total"
                className="font-semibold"
              />
              , so{' '}
              <Amount value={Math.abs(difference)} foreign={show(Math.abs(difference))} className="font-semibold" />{' '}
              {difference > 0 ? 'too little' : 'too much'}. Something may be missing or twice there.{' '}
              <Link
                to={`/transactions?${new URLSearchParams({ q: account.name, to: date, from: account.lockedUntil ?? '2000-01-01' })}`}
                className="font-semibold text-accent underline underline-offset-4"
              >
                Look through them
              </Link>
            </span>
          )}
        </p>
      )}
      <Problem error={app.error ?? lock.error} />
      <div className="flex gap-2">
        <Button type="submit" look="main" disabled={difference !== 0 || lock.isPending}>
          Lock up to this day
        </Button>
        <Button onClick={onDone}>Cancel</Button>
      </div>
    </form>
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
      return setProblem('Enter only the last 3 or 4 digits, such as 1234.');
    }
    setProblem(undefined);
    save.mutate(endings);
  };
  return (
    <Section title="Bank messages">
      <form onSubmit={submit} className="flex flex-col gap-3 p-4">
        <Field
          label="Last digits"
          inputMode="numeric"
          autoComplete="off"
          placeholder="1234"
          value={text}
          onChange={event => setText(event.target.value)}
          hint="So that a message about “A/c XX1234” lands here. Use a comma between several, for example for its debit card."
        />
        <Problem error={problem ?? save.error} />
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={save.isPending}>
            Save
          </Button>
          {save.isSuccess && <p role="status">Saved.</p>}
          <Link to="/messages" className="font-semibold text-accent">
            Set up your phone
          </Link>
        </div>
      </form>
    </Section>
  );
}
