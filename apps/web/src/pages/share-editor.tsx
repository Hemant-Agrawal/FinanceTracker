import type { Paise, SplitInput } from '@richebutler/contract';
import { formatMoney, parseMoney } from '@/lib/money';
import { MoneyInput } from '@/ui/money-input';
import { Amount } from '@/ui/amount';
import { Avatar } from '@/ui/avatar';
import { PillTabs } from '@/ui/pill-tabs';
import { t } from '@/lib/i18n';

export interface Sharer {
  key: string;
  name: string;
}

/** percent and adjust are worked out here, and sent as amounts. */
type Way = SplitInput['type'] | 'percent' | 'adjust';

const WAYS: { value: Way; label: string }[] = [
  { value: 'equal', label: t('Equally') },
  { value: 'exact', label: t('By amount') },
  { value: 'percent', label: t('By percentage') },
  { value: 'parts', label: t('By shares') },
  { value: 'adjust', label: t('By adjustment') },
];
const COLUMNS: Record<Way, string> = {
  equal: '',
  exact: t('Amount, in ₹'),
  percent: t('Percent'),
  parts: t('Shares'),
  adjust: t('More or less, in ₹'),
};
const HINTS: Record<Way, string> = {
  equal: t('Take out whoever does not share this one.'),
  exact: t('Enter what each one pays.'),
  percent: t('Has to come to 100%.'),
  parts: t('Such as 2 for a couple and 1 for everyone else.'),
  adjust: t('Everyone pays the same, and some a bit more or less, such as 50 or −50.'),
};

export interface Shares {
  way: Way;
  /** People left out of an equal split. */
  out: string[];
  parts: Record<string, string>;
  amounts: Record<string, string>;
  percents: Record<string, string>;
  extras: Record<string, string>;
}

export const EQUAL: Shares = { way: 'equal', out: [], parts: {}, amounts: {}, percents: {}, extras: {} };

/** Paise that cannot be split go to the first people, one each, as on the server. */
function divide(amount: Paise, weights: number[]): Paise[] {
  const whole = weights.reduce((sum, weight) => sum + weight, 0);
  const shares = weights.map(weight => Math.floor((amount * weight) / whole));
  let left = amount - shares.reduce((sum, share) => sum + share, 0);
  return shares.map((share, index) => (left > 0 && weights[index]! > 0 ? (left--, share + 1) : share));
}

/** Also below zero, with either kind of minus. */
const readExtra = (text: string | undefined): number | null => {
  const clean = (text ?? '').trim().replace(/^[−–]/, '-');
  if (!clean) return 0;
  const size = parseMoney(clean.replace(/^[-+]/, ''));
  return size === null || size < 0 ? null : clean.startsWith('-') ? -size : size;
};

/** The chosen split, or what is still wrong with it. */
export function readShares(shares: Shares, people: Sharer[], amount: Paise): SplitInput | string {
  const { way, out } = shares;
  const exact = (values: Paise[]): SplitInput => ({
    type: 'exact',
    parts: people.map(({ key }, index) => ({ personId: key, value: values[index]! })),
  });
  if (way === 'equal') {
    const personIds = people.map(person => person.key).filter(key => !out.includes(key));
    return personIds.length > 0 ? { type: way, personIds } : t('Choose who shares this.');
  }
  if (way === 'parts') {
    const values = people.map(({ key }) => ({ personId: key, value: Number(shares.parts[key] || '1') }));
    if (values.some(({ value }) => !Number.isInteger(value) || value < 0 || value > 1000)) {
      return t('Use whole numbers for the parts.');
    }
    return values.some(({ value }) => value > 0) ? { type: way, parts: values } : t('Give at least one person a part.');
  }
  if (way === 'percent') {
    const values = people.map(({ key }) => parseMoney(shares.percents[key] || '0'));
    if (values.some(value => value === null || value < 0)) return t('Enter each percentage as a number.');
    const total = values.reduce<number>((sum, value) => sum + value!, 0);
    if (total !== 100_00) return t('The percentages come to {total}%, not 100%.', { total: total / 100 });
    return exact(divide(amount, values as number[]));
  }
  if (way === 'adjust') {
    const extras = people.map(({ key }) => readExtra(shares.extras[key]));
    if (extras.some(value => value === null)) return t('Enter each amount as a number.');
    const base = amount - extras.reduce<number>((sum, value) => sum + value!, 0);
    if (base < 0) return t('That is more than the whole expense.');
    const same = divide(
      base,
      people.map(() => 1)
    );
    const values = same.map((value, index) => value + extras[index]!);
    if (values.some(value => value < 0)) return t('Nobody can pay less than nothing.');
    return exact(values);
  }
  const values = people.map(({ key }) => parseMoney(shares.amounts[key] || '0'));
  if (values.some(value => value === null || value < 0)) return t('Enter each amount as a number.');
  const left = amount - values.reduce<number>((sum, value) => sum + value!, 0);
  if (left !== 0)
    return t('The shares do not add up yet: {left} {word}.', {
      left: formatMoney(left),
      word: left > 0 ? t('is left') : t('too much'),
    });
  return exact(values as number[]);
}

/** About what each person pays. The server decides who gets the last paisa. */
export function shareOf(shares: Shares, people: Sharer[], amount: Paise): Map<string, Paise> {
  const split = readShares(shares, people, amount);
  if (typeof split === 'string') return new Map();
  const isIn = split.type === 'equal' ? split.personIds : split.parts.map(part => part.personId);
  const weights = split.type === 'equal' ? isIn.map(() => 1) : split.parts.map(part => part.value);
  const values = split.type === 'exact' ? weights : divide(amount, weights);
  return new Map(isIn.map((key, index) => [key, values[index]!]));
}

/** In one line, such as "Equally, ₹300 each". */
export function describeShares(shares: Shares, people: Sharer[], amount: Paise): string {
  const way = WAYS.find(item => item.value === shares.way)!.label;
  const count = people.length - shares.out.length;
  if (shares.way !== 'equal' || amount <= 0 || count < 1) return way;
  return t('{way}, about {amount} each', { way, amount: formatMoney(Math.floor(amount / count)) });
}

interface ShareEditorProps {
  people: Sharer[];
  amount: Paise;
  value: Shares;
  onChange: (value: Shares) => void;
}

const FIELDS = { exact: 'amounts', percent: 'percents', parts: 'parts', adjust: 'extras' } as const;

/** Who pays how much, as a table. Each way to split has its own column to fill in, and the result stands beside it. */
export function ShareEditor({ people, amount, value, onChange }: ShareEditorProps) {
  const { way } = value;
  const Box = way === 'exact' || way === 'adjust' ? MoneyInput : 'input';
  const each = shareOf(value, people, amount);
  const split = readShares(value, people, amount);
  const nameOf = ({ key, name }: Sharer) => (key === 'me' ? t('You') : name);
  return (
    <div>
      <PillTabs
        label={t('How to split')}
        value={way}
        options={WAYS}
        onChange={next => onChange({ ...value, way: next })}
      />
      <p className="mt-2 text-small text-muted">{HINTS[way]}</p>
      <table className="mt-2 w-full">
        <thead>
          <tr className="text-small text-muted">
            <th scope="col" className="pb-1 text-left font-medium">
              {t('Person')}
            </th>
            {way !== 'equal' && (
              <th scope="col" className="pb-1 text-right font-medium">
                {COLUMNS[way]}
              </th>
            )}
            <th scope="col" className="w-24 pb-1 text-right font-medium">
              {t('Pays')}
            </th>
          </tr>
        </thead>
        <tbody>
          {people.map(person => {
            const { key, name } = person;
            const isIn = !value.out.includes(key);
            const who = (
              <span className="flex min-w-0 items-center gap-2.5">
                <Avatar name={name} size="small" />
                <span className="min-w-0 truncate">{nameOf(person)}</span>
              </span>
            );
            return (
              <tr key={key} className="border-t border-line">
                <td className="max-w-0 py-1.5">
                  {way === 'equal' ? (
                    <label className="flex min-h-(--control-h-small) cursor-pointer items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={isIn}
                        onChange={() =>
                          onChange({
                            ...value,
                            out: isIn ? [...value.out, key] : value.out.filter(item => item !== key),
                          })
                        }
                        className="size-4 shrink-0 accent-accent"
                      />
                      {who}
                    </label>
                  ) : (
                    who
                  )}
                </td>
                {way !== 'equal' && (
                  <td className="w-32 py-1.5 pl-2 text-right">
                    <Box
                      inputMode={way === 'parts' ? 'numeric' : way === 'adjust' ? 'text' : 'decimal'}
                      autoComplete="off"
                      aria-label={`${COLUMNS[way]}, ${nameOf(person)}`}
                      placeholder={way === 'parts' ? '1' : '0'}
                      value={value[FIELDS[way]][key] ?? ''}
                      onChange={event =>
                        onChange({ ...value, [FIELDS[way]]: { ...value[FIELDS[way]], [key]: event.target.value } })
                      }
                      className="h-(--control-h) w-24 rounded-control border border-field-line bg-surface px-3 text-right max-md:text-base"
                    />
                  </td>
                )}
                <td className={`py-1.5 text-right ${each.get(key) ? 'font-semibold' : 'text-muted'}`}>
                  <Amount value={each.get(key) ?? 0} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {typeof split === 'string' && amount > 0 && (
        <p role="status" className="mt-2 text-small font-medium text-due">
          {split}
        </p>
      )}
    </div>
  );
}
