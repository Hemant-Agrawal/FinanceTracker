import type { HandEntry, Holding, InvestmentPlace } from '@richebutler/contract';
import { useState, type FormEvent } from 'react';
import { useAddHandEntry, useSetPrices } from '@/data/api';
import { today } from '@/lib/date';
import { parseFine, parseMoney } from '@/lib/money';
import { Button } from '@/ui/button';
import { FormButtons, TextChips } from '@/ui/entry-parts';
import { DayField } from '@/ui/day-field';
import { Field, Problem } from '@/ui/field';
import { t } from '@/lib/i18n';

const TYPES: Record<HandEntry['type'], string> = {
  buy: t('Bought'),
  sell: t('Sold'),
  split: t('Split|shares'),
  bonus: t('Bonus shares'),
  payout: t('Dividend'),
};

interface EntryFieldsProps {
  types?: HandEntry['type'][];
  busy?: boolean;
  error?: Error | null;
  onSubmit: (entry: HandEntry, form: FormData) => void;
  onCancel: () => void;
}

/** Something that no file has: an IPO allotment, a split, bonus shares or a dividend. */
export function EntryForm({
  types = ['buy', 'sell', 'split', 'bonus', 'payout'],
  busy,
  error,
  onSubmit,
  onCancel,
}: EntryFieldsProps) {
  const [type, setType] = useState(types[0]!);
  const [day, setDay] = useState(today());
  const [problem, setProblem] = useState<string>();
  const isRatio = type === 'split' || type === 'bonus';

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (name: string) => String(form.get(name) ?? '');
    const date = day;
    setProblem(undefined);
    if (type === 'split' || type === 'bonus') {
      const [from, to] = [Number(read('from')), Number(read('to'))];
      return onSubmit({ type, date, from, to }, form);
    }
    if (type === 'payout') {
      const amount = parseMoney(read('amount'));
      if (!amount || amount < 0) return setProblem(t('Enter the amount as a number, such as 1,250.50.'));
      return onSubmit({ type, date, amount }, form);
    }
    const [units, price] = [parseFine(read('units')), parseFine(read('price'))];
    if (!units || !price) return setProblem(t('Enter the shares and the price as numbers above zero.'));
    onSubmit({ type, date, units, price }, form);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      {types.length > 1 && (
        <TextChips
          legend={t('What happened?')}
          options={types.map(value => ({ value, label: TYPES[value] }))}
          value={type}
          onChange={setType}
        />
      )}
      <div>
        <DayField label={isRatio ? t('Ex-date') : t('When')} value={day} onChange={setDay} max={today()} />
        {isRatio && (
          <p className="mt-1 text-small text-muted">{t('The first day the share traded at its new price.')}</p>
        )}
      </div>
      {isRatio && (
        // A new key clears the numbers, because they mean something else now.
        // A new key clears the numbers, because they mean something else now.
        <div key={type} className="grid grid-cols-2 gap-3">
          <Field
            label={type === 'split' ? t('This many shares') : t('For every')}
            name="from"
            type="number"
            min={1}
            max={1000}
            required
            defaultValue={1}
            hint={type === 'bonus' && t('shares you held')}
          />
          <Field
            label={type === 'split' ? t('became') : t('you got')}
            name="to"
            type="number"
            min={1}
            max={1000}
            required
            hint={type === 'split' ? t('For a split from ₹10 to ₹2 face value: 1 became 5.') : t('new shares')}
          />
        </div>
      )}
      {(type === 'buy' || type === 'sell') && (
        <div className="grid grid-cols-2 gap-3">
          <Field
            label={t('Shares|stock')}
            name="units"
            inputMode="decimal"
            autoComplete="off"
            required
            placeholder="10"
          />
          <Field label={t('Price of one, in rupees')} name="price" money autoComplete="off" required />
        </div>
      )}
      {type === 'payout' && (
        <Field label={t('Received in total, in rupees')} name="amount" money autoComplete="off" required />
      )}
      <Problem error={problem ?? error} />
      <FormButtons label={t('Add')} busy={busy ?? false} onCancel={onCancel} />
    </form>
  );
}

export function HandEntryForm({ target, onDone }: { target: { holdingId: string }; onDone: () => void }) {
  const add = useAddHandEntry();
  return (
    <EntryForm
      busy={add.isPending}
      error={add.error}
      onSubmit={entry => add.mutate({ target, entry }, { onSuccess: onDone })}
      onCancel={onDone}
    />
  );
}

interface NewStockFormProps {
  /** Empty until someone has said which account it is. */
  place: InvestmentPlace | undefined;
  onDone: () => void;
  onBack: () => void;
}

/** Adds the first purchase of a stock that is in no file, such as shares from an IPO. */
export function NewStockForm({ place, onDone, onBack }: NewStockFormProps) {
  const add = useAddHandEntry();
  const [symbol, setSymbol] = useState('');
  return (
    <div className="flex flex-col gap-5">
      <Field
        label={t('Symbol')}
        value={symbol}
        onChange={event => setSymbol(event.target.value)}
        maxLength={50}
        autoComplete="off"
        placeholder={t('INFY')}
        hint={t('Use the same symbol as your broker, so later files match it.')}
      />
      <EntryForm
        types={['buy']}
        busy={add.isPending || !place || !symbol.trim()}
        error={add.error}
        onSubmit={entry => place && add.mutate({ target: { ...place, symbol }, entry }, { onSuccess: onDone })}
        onCancel={onBack}
      />
    </div>
  );
}

export function PricesForm({ stocks, onDone }: { stocks: Holding[]; onDone: () => void }) {
  const save = useSetPrices();
  const [problem, setProblem] = useState<string>();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const typed = stocks.flatMap(item => {
      const text = String(form.get(item.id)).trim();
      return text ? [{ holdingId: item.id, price: parseFine(text), name: item.name }] : [];
    });
    const wrong = typed.find(item => !item.price);
    if (wrong) return setProblem(t('Enter the price of {name} as a number, such as 1,250.50.', { name: wrong.name }));
    if (typed.length === 0) return setProblem(t('Enter at least one price.'));
    setProblem(undefined);
    const prices = typed.map(({ holdingId, price }) => ({ holdingId, price: price! }));
    save.mutate({ date: String(form.get('date')), prices }, { onSuccess: onDone });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <DayField look="field" label={t('Prices of')} name="date" max={today()} defaultValue={today()} />
      {stocks.map(item => (
        <Field
          key={item.id}
          label={item.name}
          name={item.id}
          money
          autoComplete="off"
          placeholder={(item.price / 10_000).toFixed(2)}
        />
      ))}
      <p className="text-small text-muted">{t('Leave a field empty to keep its price.')}</p>
      <Problem error={problem ?? save.error} />
      <Button type="submit" look="main" disabled={save.isPending}>
        {t('Save prices')}
      </Button>
    </form>
  );
}
