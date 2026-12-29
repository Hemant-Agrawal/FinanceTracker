import type { Account, EntryType, Minor, Paise } from '@richebutler/contract';
import { useState, type FormEvent } from 'react';
import { useSetRate } from '@/data/api';
import { formatFullDay, today } from '@/lib/date';
import { currencyName, formatForeign, formatMoney, parseMoney, parseRate, roughly, typedRate } from '@/lib/money';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { FormButtons } from '@/ui/entry-parts';
import { Field, Problem } from '@/ui/field';
import { rich, t } from '@/lib/i18n';

const RUPEE = { currency: 'INR', decimals: 2 };
export const moneyOf = (account: Account | undefined) => account?.foreign ?? RUPEE;

interface Sides {
  type: EntryType;
  from: Account | undefined;
  to: Account | undefined;
  /** What is typed so far, in the currency of `from`. */
  amount: Minor;
}

/**
 * The extra amounts of an entry with another currency in it. Between two currencies, both amounts are needed. For
 * anything else the rate is enough, unless the bank charged something different.
 */
export function useForeign({ type, from, to, amount }: Sides, before?: { arrived: string; worth?: Paise }) {
  const [arrived, setArrived] = useState(before?.arrived ?? '');
  const [worth, setWorth] = useState('');
  const [sent, received] = [moneyOf(from), moneyOf(to)];
  const crosses = type === 'transfer' && to !== undefined && sent.currency !== received.currency;
  // A transfer into rupees already says what it was worth.
  const hasWorth = from?.foreign != null && !(crosses && received.currency === 'INR');
  const counted = before?.worth ?? (from?.foreign ? roughly(amount, sent.decimals, from.foreign.rate) : 0);

  /** The amounts to send along, or what is wrong with them. */
  const read = (): { toAmount?: Minor; worth?: Paise } | string => {
    const toAmount = crosses ? parseMoney(arrived, received.decimals) : undefined;
    if (crosses && (!toAmount || toAmount < 0)) return t('Enter how much arrived in {name}.', { name: to.name });
    const own = hasWorth && worth.trim() ? parseMoney(worth) : undefined;
    if (own === null || own! <= 0) return t('Enter what it was worth in rupees, or leave that empty.');
    return { toAmount: toAmount ?? undefined, worth: own ?? (hasWorth ? before?.worth : undefined) };
  };

  const fields = (crosses || hasWorth) && (
    <div className="flex flex-col gap-3">
      {crosses && (
        <Field
          label={t('Arrived in {name}, in {currencyName}', {
            name: to.name,
            currencyName: currencyName(received.currency),
          })}
          inputMode="decimal"
          autoComplete="off"
          required
          value={arrived}
          onChange={event => setArrived(event.target.value)}
        />
      )}
      {hasWorth && (
        <Field
          label={t('Worth in rupees, if you know it')}
          inputMode="decimal"
          autoComplete="off"
          value={worth}
          onChange={event => setWorth(event.target.value)}
          hint={
            counted > 0 ? (
              <>
                {rich('Left empty, it counts as {value}', { value: !before?.worth && t('about ') })}
                <Amount value={counted} />.
              </>
            ) : (
              t('Left empty, it is worked out from the rate of the account.')
            )
          }
        />
      )}
    </div>
  );
  return { fields, read };
}

export function RateField({ currency, value, onChange, hint }: RateFieldProps) {
  return (
    <Field
      label={t('Rupees for 1 {currencyName}', { currencyName: currencyName(currency, 1) })}
      inputMode="decimal"
      autoComplete="off"
      required
      value={value}
      onChange={event => onChange(event.target.value)}
      hint={hint}
    />
  );
}

interface RateFieldProps {
  currency: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
}

/** What a foreign balance is worth today, and by which rate. */
export function ForeignWorth({ account }: { account: Account }) {
  const [changing, setChanging] = useState(false);
  const { currency, rate, rateDate, byHand, decimals } = account.foreign!;
  const one = formatForeign({ currency, decimals, amount: 10 ** decimals });
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
      <p className="text-muted">
        {rich('Worth {amount}. {one} is {word}, {word2} on {rateDate}.', {
          amount: <Amount value={account.balance} format="total" className="font-semibold text-ink" />,
          one,
          word: rate % 10_000 ? `₹${typedRate(rate)}` : formatMoney(rate / 10_000),
          word2: byHand ? t('typed') : t('daily rate'),
          rateDate: formatFullDay(rateDate),
        })}
      </p>
      {account.canEdit && (
        <Button small onClick={() => setChanging(true)}>
          {t('Change rate')}
        </Button>
      )}
      <Dialog title={t('Change rate')} open={changing} onOpenChange={setChanging}>
        <RateForm account={account} onDone={() => setChanging(false)} />
      </Dialog>
    </div>
  );
}

function RateForm({ account, onDone }: { account: Account; onDone: () => void }) {
  const save = useSetRate(account.id);
  const { currency, rate } = account.foreign!;
  const [text, setText] = useState(typedRate(rate));
  const [problem, setProblem] = useState<string>();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = parseRate(text);
    if (!next) return setProblem(t('Enter the rate as a number above zero, such as 92.85.'));
    setProblem(undefined);
    save.mutate({ rate: next, date: today() }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <RateField
        currency={currency}
        value={text}
        onChange={setText}
        hint={t('Changes what the balance is worth from today. Older transactions keep what they were worth.')}
      />
      <Problem error={problem ?? save.error} />
      <FormButtons label={t('Save rate')} busy={save.isPending} />
    </form>
  );
}
