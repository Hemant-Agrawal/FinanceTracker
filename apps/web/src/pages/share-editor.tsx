import type { Paise, SplitInput } from '@richebutler/contract';
import { useState } from 'react';
import { formatMoney, parseMoney } from '@/lib/money';
import { Avatar } from '@/ui/avatar';
import { PillTabs } from '@/ui/pill-tabs';
import { rich, t } from '@/lib/i18n';

export interface Sharer {
  key: string;
  name: string;
}

type Way = SplitInput['type'];

const WAYS: { value: Way; label: string }[] = [
  { value: 'equal', label: t('Equally') },
  { value: 'parts', label: t('By parts') },
  { value: 'exact', label: t('By amount') },
];

export interface Shares {
  way: Way;
  /** People left out of an equal split. */
  out: string[];
  parts: Record<string, string>;
  amounts: Record<string, string>;
}

export const EQUAL: Shares = { way: 'equal', out: [], parts: {}, amounts: {} };

/** The chosen split, or what is still wrong with it. */
export function readShares({ way, out, parts, amounts }: Shares, people: Sharer[], amount: Paise): SplitInput | string {
  if (way === 'equal') {
    const personIds = people.map(person => person.key).filter(key => !out.includes(key));
    return personIds.length > 0 ? { type: way, personIds } : t('Choose who shares this.');
  }
  if (way === 'parts') {
    const values = people.map(({ key }) => ({ personId: key, value: Number(parts[key] || '1') }));
    if (values.some(({ value }) => !Number.isInteger(value) || value < 0 || value > 1000)) {
      return t('Use whole numbers for the parts.');
    }
    return values.some(({ value }) => value > 0) ? { type: way, parts: values } : t('Give at least one person a part.');
  }
  const values = people.map(({ key }) => ({ personId: key, value: parseMoney(amounts[key] || '0') }));
  if (values.some(({ value }) => value === null || value < 0)) return t('Enter each amount as a number.');
  const left = amount - values.reduce((sum, { value }) => sum + value!, 0);
  if (left !== 0)
    return t('The shares do not add up yet: {left} {word}.', {
      left: formatMoney(left),
      word: left > 0 ? t('is left') : t('too much'),
    });
  return { type: way, parts: values.map(({ personId, value }) => ({ personId, value: value! })) };
}

/** About what each person pays. The server decides who gets the last paisa. */
function preview(shares: Shares, people: Sharer[], amount: Paise): Map<string, Paise> {
  const split = readShares(shares, people, amount);
  if (typeof split === 'string') return new Map();
  if (split.type === 'equal') {
    return new Map(split.personIds.map(key => [key, Math.round(amount / split.personIds.length)]));
  }
  const whole = split.type === 'exact' ? amount : split.parts.reduce((sum, part) => sum + part.value, 0);
  return new Map(split.parts.map(part => [part.personId, Math.round((amount * part.value) / whole)]));
}

interface ShareEditorProps {
  people: Sharer[];
  amount: Paise;
  value: Shares;
  onChange: (value: Shares) => void;
}

/** Shows at once what everyone pays. The details only open for those who want another split. */
export function ShareEditor({ people, amount, value, onChange }: ShareEditorProps) {
  const [open, setOpen] = useState(value.way !== 'equal' || value.out.length > 0);
  const each = preview(value, people, amount);
  const included = people.filter(person => !value.out.includes(person.key));
  if (!open) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-control bg-hover px-3 py-2">
        <p>
          {t('Split equally')}
          {amount > 0 && (
            <>
              {rich(', about {strong} each', {
                strong: <strong>{formatMoney(Math.floor(amount / Math.max(1, included.length)))}</strong>,
              })}
            </>
          )}
        </p>
        <button type="button" className="font-semibold text-accent" onClick={() => setOpen(true)}>
          {t('Change')}
        </button>
      </div>
    );
  }
  return (
    <div className="rounded-control bg-hover p-3">
      <PillTabs
        label={t('How to split')}
        value={value.way}
        options={WAYS}
        onChange={way => onChange({ ...value, way })}
      />
      <ul className="mt-2 flex flex-col">
        {people.map(({ key, name }) => {
          const share = each.get(key);
          const result = (
            <span className={`w-24 shrink-0 text-right ${share ? 'font-semibold' : 'text-muted'}`}>
              {share ? formatMoney(share) : '₹0'}
            </span>
          );
          const person = (
            <>
              <Avatar name={name} size="small" />
              <span className="min-w-0 flex-1 truncate">{key === 'me' ? t('You') : name}</span>
            </>
          );
          if (value.way === 'equal') {
            const isIn = !value.out.includes(key);
            return (
              <li key={key}>
                <label className="flex min-h-(--control-h) cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={isIn}
                    onChange={() =>
                      onChange({ ...value, out: isIn ? [...value.out, key] : value.out.filter(item => item !== key) })
                    }
                    className="size-4 accent-accent"
                  />
                  {person}
                  {result}
                </label>
              </li>
            );
          }
          const field = value.way === 'parts' ? 'parts' : 'amounts';
          return (
            <li key={key}>
              <label className="flex items-center gap-3 py-1">
                {person}
                <input
                  inputMode={field === 'parts' ? 'numeric' : 'decimal'}
                  autoComplete="off"
                  aria-label={
                    key === 'me'
                      ? field === 'parts'
                        ? t('Your parts')
                        : t('Your amount')
                      : t(field === 'parts' ? 'Parts of {name}' : 'Amount of {name}', { name })
                  }
                  placeholder={field === 'parts' ? '1' : '0'}
                  value={value[field][key] ?? ''}
                  onChange={event => onChange({ ...value, [field]: { ...value[field], [key]: event.target.value } })}
                  className="h-(--control-h) w-24 rounded-control border border-field-line bg-surface px-3 text-right max-md:text-base"
                />
                {field === 'parts' && result}
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
