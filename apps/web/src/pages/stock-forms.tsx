import type { HandEntry, Holding } from '@financetracker/contract';
import { useState, type FormEvent } from 'react';
import { useAddHandEntry, useSetPrices } from '@/data/api';
import { today } from '@/lib/date';
import { parseFine, parseMoney } from '@/lib/money';
import { Button } from '@/ui/button';
import { Field, Problem, SelectField } from '@/ui/field';

const TYPES: Record<HandEntry['type'], string> = {
  buy: 'Bought',
  sell: 'Sold',
  split: 'Split',
  bonus: 'Bonus shares',
  payout: 'Dividend',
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
  const [problem, setProblem] = useState<string>();
  const isRatio = type === 'split' || type === 'bonus';

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (name: string) => String(form.get(name) ?? '');
    const date = read('date');
    setProblem(undefined);
    if (type === 'split' || type === 'bonus') {
      const [from, to] = [Number(read('from')), Number(read('to'))];
      return onSubmit({ type, date, from, to }, form);
    }
    if (type === 'payout') {
      const amount = parseMoney(read('amount'));
      if (!amount || amount < 0) return setProblem('Enter the amount as a number, such as 1,250.50.');
      return onSubmit({ type, date, amount }, form);
    }
    const [units, price] = [parseFine(read('units')), parseFine(read('price'))];
    if (!units || !price) return setProblem('Enter the shares and the price as numbers above zero.');
    onSubmit({ type, date, units, price }, form);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <SelectField
        label="What happened"
        value={type}
        onChange={event => setType(event.target.value as HandEntry['type'])}
      >
        {types.map(value => (
          <option key={value} value={value}>
            {TYPES[value]}
          </option>
        ))}
      </SelectField>
      <Field
        label={isRatio ? 'Ex-date' : 'Date'}
        name="date"
        type="date"
        required
        max={today()}
        hint={isRatio && 'The first day the share traded at its new price.'}
      />
      {isRatio && (
        // A new key clears the numbers, because they mean something else now.
        <div key={type} className="grid grid-cols-2 gap-3">
          <Field
            label={type === 'split' ? 'This many shares' : 'For every'}
            name="from"
            type="number"
            min={1}
            max={1000}
            required
            defaultValue={1}
            hint={type === 'bonus' && 'shares you held'}
          />
          <Field
            label={type === 'split' ? 'became' : 'you got'}
            name="to"
            type="number"
            min={1}
            max={1000}
            required
            hint={type === 'split' ? 'For a split from ₹10 to ₹2 face value: 1 became 5.' : 'new shares'}
          />
        </div>
      )}
      {(type === 'buy' || type === 'sell') && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Shares" name="units" inputMode="decimal" autoComplete="off" required placeholder="10" />
          <Field label="Price of one, in rupees" name="price" inputMode="decimal" autoComplete="off" required />
        </div>
      )}
      {type === 'payout' && (
        <Field label="Received in total, in rupees" name="amount" inputMode="decimal" autoComplete="off" required />
      )}
      <Problem error={problem ?? error} />
      <div className="flex gap-2">
        <Button type="submit" look="main" disabled={busy}>
          Add
        </Button>
        <Button onClick={onCancel}>Cancel</Button>
      </div>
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

/** Adds the first purchase of a stock that is in no file, such as shares from an IPO. */
export function NewStockForm({ accountId, onDone }: { accountId: string; onDone: () => void }) {
  const add = useAddHandEntry();
  const [symbol, setSymbol] = useState('');
  return (
    <div className="flex flex-col gap-4">
      <Field
        label="Symbol"
        value={symbol}
        onChange={event => setSymbol(event.target.value)}
        maxLength={50}
        autoComplete="off"
        placeholder="INFY"
        hint="Use the same symbol as your broker, so later files match it."
      />
      <EntryForm
        types={['buy']}
        busy={add.isPending || !symbol.trim()}
        error={add.error}
        onSubmit={entry => add.mutate({ target: { accountId, symbol }, entry }, { onSuccess: onDone })}
        onCancel={onDone}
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
    if (wrong) return setProblem(`Enter the price of ${wrong.name} as a number, such as 1,250.50.`);
    if (typed.length === 0) return setProblem('Enter at least one price.');
    setProblem(undefined);
    const prices = typed.map(({ holdingId, price }) => ({ holdingId, price: price! }));
    save.mutate({ date: String(form.get('date')), prices }, { onSuccess: onDone });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field label="Prices of" name="date" type="date" required max={today()} defaultValue={today()} />
      {stocks.map(item => (
        <Field
          key={item.id}
          label={item.name}
          name={item.id}
          inputMode="decimal"
          autoComplete="off"
          placeholder={(item.price / 10_000).toFixed(2)}
        />
      ))}
      <p className="text-small text-muted">Leave a field empty to keep its price.</p>
      <Problem error={problem ?? save.error} />
      <Button type="submit" look="main" disabled={save.isPending}>
        Save prices
      </Button>
    </form>
  );
}
