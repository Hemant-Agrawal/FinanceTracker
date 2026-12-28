import type { RewardCard, RewardKind, RewardPlan, RewardRule } from '@financetracker/contract';
import { BadgePercent, Plus, Star, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useCategories, useRemoveRewardPlan, useSaveRewardPlan } from '@/data/api';
import { parseMoney, typedMoney } from '@/lib/money';
import { Button } from '@/ui/button';
import { CategoryIcon } from '@/ui/category-icon';
import { Chip } from '@/ui/chip';
import { FormButtons, MoreOptions, TileChoice, type Tile } from '@/ui/entry-parts';
import { Field, Problem, SelectField } from '@/ui/field';

const KINDS: Tile<RewardKind>[] = [
  { value: 'cashback', label: 'Cashback', icon: BadgePercent, tint: 1 },
  { value: 'points', label: 'Points', icon: Star, tint: 3 },
];

const HUNDRED = 100_00;
/** Points are often worth less than a rupee, with up to four decimals. */
const VALUE_STEPS = 10_000;

/** What is typed for one rate. Kept as text until it is saved. */
interface RateText {
  key: number;
  label: string;
  categories: string[];
  texts: string;
  earn: string;
  per: string;
  cap: string;
  baseAfterCap: boolean;
}

let lastKey = 0;
const emptyRate = (): RateText => ({
  key: ++lastKey,
  label: '',
  categories: [],
  texts: '',
  earn: '',
  per: '100',
  cap: '',
  baseAfterCap: false,
});

const earnText = (kind: RewardKind, earn: number) => (kind === 'cashback' ? typedMoney(earn) : String(earn));
const capText = (kind: RewardKind, cap: number | null) =>
  cap === null ? '' : kind === 'cashback' ? typedMoney(cap) : String(cap);

const readCount = (text: string) =>
  /^\d{1,9}$/.test(text.replace(/,/g, '').trim()) ? Number(text.replace(/,/g, '')) : null;

/** Cashback is typed in percent. 5% is 5 rupees for every 100. */
function readRate(kind: RewardKind, earn: string, per: string): { earn: number; per: number } | null {
  if (kind === 'cashback') {
    const percent = parseMoney(earn);
    return percent === null || percent < 0 || percent > HUNDRED ? null : { earn: percent, per: HUNDRED };
  }
  const [points, step] = [readCount(earn), parseMoney(per)];
  return points === null || !step || step < 0 ? null : { earn: points, per: step };
}

/** Empty means no limit. */
function readCap(kind: RewardKind, text: string): number | null | 'wrong' {
  if (!text.trim()) return null;
  const cap = kind === 'cashback' ? parseMoney(text) : readCount(text);
  return cap && cap > 0 ? cap : 'wrong';
}

export function RewardForm({ card, onDone }: { card: RewardCard; onDone: () => void }) {
  const { plan } = card;
  const categories = useCategories(card.spaceId);
  const save = useSaveRewardPlan(card.accountId);
  const remove = useRemoveRewardPlan(card.accountId);
  const [kind, setKind] = useState<RewardKind>(plan?.kind ?? 'cashback');
  const [earn, setEarn] = useState(plan ? earnText(plan.kind, plan.earn) : '1');
  const [per, setPer] = useState(typedMoney(plan?.kind === 'points' ? plan.per : HUNDRED));
  const [rates, setRates] = useState<RateText[]>(
    () =>
      plan?.rules.map(rule => ({
        key: ++lastKey,
        label: rule.label,
        categories: rule.categories,
        texts: rule.texts.join(', '),
        earn: earnText(plan.kind, rule.earn),
        per: typedMoney(plan.kind === 'points' ? rule.per : HUNDRED),
        cap: capText(plan.kind, rule.cap),
        baseAfterCap: rule.baseAfterCap,
      })) ?? []
  );
  const [problem, setProblem] = useState<string>();
  const change = (key: number, next: Partial<RateText>) =>
    setRates(before => before.map(rate => (rate.key === key ? { ...rate, ...next } : rate)));

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? '').trim();
    const base = readRate(kind, earn, per);
    if (!base) return setProblem('Enter the usual rate as a number, or 0 if there is none.');
    const cap = readCap(kind, text('cap'));
    if (cap === 'wrong') return setProblem('Enter the limit of the card as a number, or leave it empty.');
    const value = Number(text('pointValue').replace(/[₹,\s]/g, ''));
    if (kind === 'points' && !(value > 0)) return setProblem('Enter what one point is worth, such as 0.25.');
    const months = readCount(text('validMonths'));
    const rules: RewardRule[] = [];
    for (const rate of rates) {
      const name = rate.label.trim() || rate.categories.join(', ').slice(0, 60) || rate.texts.slice(0, 60);
      const read = readRate(kind, rate.earn, rate.per);
      const limit = readCap(kind, rate.cap);
      if (!read) return setProblem(`Enter the rate for ${name || 'each special rate'}.`);
      if (limit === 'wrong') return setProblem(`Enter the limit for ${name} as a number, or leave it empty.`);
      rules.push({
        ...read,
        label: name,
        categories: rate.categories,
        texts: rate.texts
          .split(',')
          .map(part => part.trim())
          .filter(Boolean),
        cap: limit,
        baseAfterCap: limit !== null && rate.baseAfterCap,
      });
    }
    setProblem(undefined);
    const day = text('statementDay');
    const next: RewardPlan = {
      ...base,
      kind,
      cap,
      statementDay: day ? Number(day) : null,
      pointValue: kind === 'points' ? Math.round(value * VALUE_STEPS) : null,
      validMonths: kind === 'points' && months ? months : null,
      rules,
    };
    save.mutate(next, { onSuccess: onDone });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <p className="text-muted">
        Copy the rates from your bank’s page about the card. Check them now and then, because banks change them.
      </p>
      <TileChoice legend="What does it give?" tiles={KINDS} value={kind} onChange={setKind} />
      <fieldset>
        <legend className="mb-1.5 font-semibold">On everything</legend>
        <Rate kind={kind} name="everything" earn={earn} per={per} onEarn={setEarn} onPer={setPer} />
      </fieldset>
      {kind === 'points' && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label="One point is worth, in ₹"
            name="pointValue"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0.25"
            defaultValue={plan?.pointValue ? String(plan.pointValue / VALUE_STEPS) : ''}
          />
          <Field
            label="Points are valid for, in months"
            name="validMonths"
            inputMode="numeric"
            autoComplete="off"
            placeholder="No end"
            defaultValue={plan?.validMonths ?? ''}
          />
        </div>
      )}
      <section aria-label="Special rates" className="flex flex-col gap-3">
        <div>
          <h3 className="font-semibold">Special rates</h3>
          <p className="text-small text-muted">
            Such as 5% on eating out. Enter 0 for what earns nothing, often fuel, rent and wallets.
          </p>
        </div>
        {rates.map((rate, index) => (
          <RateCard
            key={rate.key}
            rate={rate}
            number={index + 1}
            kind={kind}
            names={categories.data?.expense ?? []}
            onChange={next => change(rate.key, next)}
            onRemove={() => setRates(rates.filter(item => item.key !== rate.key))}
          />
        ))}
        <Button className="self-start" onClick={() => setRates([...rates, emptyRate()])}>
          <Plus size={16} />
          Add special rate
        </Button>
      </section>
      <MoreOptions summary="Statement day, limit of the card">
        <SelectField
          label="Statement day"
          name="statementDay"
          defaultValue={plan?.statementDay ?? ''}
          hint="Limits start again after it."
        >
          <option value="">Calendar months</option>
          {Array.from({ length: 31 }, (_, index) => (
            <option key={index} value={index + 1}>
              {index + 1}
            </option>
          ))}
        </SelectField>
        <Field
          label={`Most in one statement, ${kind === 'cashback' ? 'in ₹' : 'in points'}`}
          name="cap"
          inputMode="decimal"
          autoComplete="off"
          placeholder="No limit"
          defaultValue={plan ? capText(plan.kind, plan.cap) : ''}
        />
      </MoreOptions>
      <Problem error={problem ?? categories.error ?? save.error ?? remove.error} />
      <FormButtons label="Save rates" busy={save.isPending} />
      {plan && (
        <Button
          className="self-start text-loss"
          disabled={remove.isPending}
          onClick={() => {
            if (window.confirm(`Remove the rates of ${card.account}, and what you entered as received or used?`)) {
              remove.mutate(undefined, { onSuccess: onDone });
            }
          }}
        >
          Remove rates
        </Button>
      )}
    </form>
  );
}

const INPUT =
  'h-(--control-h) w-24 rounded-control border border-field-line bg-surface px-3 text-right max-md:text-base';

interface RateProps {
  kind: RewardKind;
  /** What it is for, for screen readers. */
  name: string;
  earn: string;
  per: string;
  onEarn: (text: string) => void;
  onPer: (text: string) => void;
}

function Rate({ kind, name, earn, per, onEarn, onPer }: RateProps) {
  if (kind === 'cashback') {
    return (
      <div className="flex items-center gap-2">
        <input
          aria-label={`Cashback on ${name}, in percent`}
          inputMode="decimal"
          autoComplete="off"
          value={earn}
          onChange={event => onEarn(event.target.value)}
          className={INPUT}
        />
        % back
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        aria-label={`Points on ${name}`}
        inputMode="numeric"
        autoComplete="off"
        value={earn}
        onChange={event => onEarn(event.target.value)}
        className={INPUT}
      />
      points for every ₹
      <input
        aria-label={`Rupees for these points on ${name}`}
        inputMode="decimal"
        autoComplete="off"
        value={per}
        onChange={event => onPer(event.target.value)}
        className={INPUT}
      />
    </div>
  );
}

interface RateCardProps {
  rate: RateText;
  number: number;
  kind: RewardKind;
  names: string[];
  onChange: (next: Partial<RateText>) => void;
  onRemove: () => void;
}

function RateCard({ rate, number, kind, names, onChange, onRemove }: RateCardProps) {
  const toggle = (name: string) =>
    onChange({
      categories: rate.categories.includes(name)
        ? rate.categories.filter(item => item !== name)
        : [...rate.categories, name],
    });
  return (
    <fieldset className="flex flex-col gap-4 rounded-card border border-line p-3">
      <legend className="sr-only">Special rate {number}</legend>
      <div className="flex items-start justify-between gap-3">
        <Rate
          kind={kind}
          name={rate.label || `special rate ${number}`}
          earn={rate.earn}
          per={rate.per}
          onEarn={earn => onChange({ earn })}
          onPer={per => onChange({ per })}
        />
        <Button look="quiet" icon aria-label={`Remove special rate ${number}`} onClick={onRemove}>
          <Trash2 size={16} />
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        {names.map(name => (
          <Chip
            key={name}
            type="checkbox"
            name={`categories-${rate.key}`}
            checked={rate.categories.includes(name)}
            onChange={() => toggle(name)}
          >
            <CategoryIcon name={name} small />
            {name}
          </Chip>
        ))}
      </div>
      <Field
        label="Or at these shops"
        autoComplete="off"
        placeholder="Swiggy, Amazon"
        value={rate.texts}
        onChange={event => onChange({ texts: event.target.value })}
        hint="A part of the name is enough. Use commas between them."
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label={`Most in one statement, ${kind === 'cashback' ? 'in ₹' : 'in points'}`}
          inputMode="decimal"
          autoComplete="off"
          placeholder="No limit"
          value={rate.cap}
          onChange={event => onChange({ cap: event.target.value })}
        />
        <Field
          label="Name (optional)"
          maxLength={60}
          autoComplete="off"
          placeholder="Dining offer"
          value={rate.label}
          onChange={event => onChange({ label: event.target.value })}
        />
      </div>
      {rate.cap.trim() !== '' && (
        <label className="flex min-h-6 cursor-pointer items-center gap-2.5">
          <input
            type="checkbox"
            checked={rate.baseAfterCap}
            onChange={event => onChange({ baseAfterCap: event.target.checked })}
            className="size-4 shrink-0 accent-(--accent)"
          />
          Above that, the usual rate still counts
        </label>
      )}
    </fieldset>
  );
}
