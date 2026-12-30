import type { EntryPart, Paise } from '@richebutler/contract';
import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { formatMoney, parseMoney, typedMoney } from '@/lib/money';
import { MoneyInput } from '@/ui/money-input';
import { Amount } from '@/ui/amount';
import { Button } from '@/ui/button';
import { rich, t } from '@/lib/i18n';
import { categoryTitle } from '@/lib/wording';

interface PartRow {
  category: string;
  text: string;
}

/**
 * Divides a payment over several categories, such as groceries and a shirt from one shop. The last one can stay empty:
 * it takes what is left.
 */
export function useParts(start: EntryPart[] | null | undefined) {
  const [rows, setRows] = useState<PartRow[] | null>(
    start ? start.map(part => ({ category: part.category, text: typedMoney(part.amount) })) : null
  );

  const rest = (amount: Paise) => amount - (rows ?? []).reduce((sum, row) => sum + (parseMoney(row.text) ?? 0), 0);

  /** The parts, or what is still wrong with them. */
  const read = (amount: Paise): EntryPart[] | string => {
    const left = rest(amount);
    const empty = (rows ?? []).filter(row => row.text.trim() === '');
    if (empty.length > 1) return t('Enter the amounts. Only one can stay empty, it takes what is left.');
    const parts = (rows ?? []).map(row => ({
      category: row.category,
      amount: row.text.trim() === '' ? left : (parseMoney(row.text) ?? 0),
    }));
    if (parts.some(part => !part.category)) return t('Choose a category for each part.');
    if (new Set(parts.map(part => part.category)).size < parts.length) return t('Choose each category only once.');
    if (parts.some(part => part.amount <= 0)) return t('Each part needs an amount above zero.');
    if (empty.length === 0 && left !== 0) {
      return t('The parts do not add up yet: {left} {word}.', {
        left: formatMoney(left),
        word: left > 0 ? t('is left') : t('too much'),
      });
    }
    return parts;
  };
  return { rows, setRows, rest, read };
}

interface PartsEditorProps {
  parts: ReturnType<typeof useParts>;
  names: string[];
  amount: Paise;
  /** Back to a single category. */
  onStop: () => void;
}

export function PartsEditor({ parts, names, amount, onStop }: PartsEditorProps) {
  const rows = parts.rows ?? [];
  const change = (index: number, next: Partial<PartRow>) =>
    parts.setRows(rows.map((row, at) => (at === index ? { ...row, ...next } : row)));
  const left = parts.rest(amount);
  const hasEmpty = rows.some(row => row.text.trim() === '');
  const box = 'h-(--control-h) rounded-control border border-field-line bg-surface px-2 max-md:text-base';
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">{t('Categories')}</legend>
      <div className="flex flex-col gap-2">
        {rows.map((row, index) => (
          <div key={index} className="flex items-center gap-2">
            <select
              aria-label={t('Category {index}', { index: index + 1 })}
              value={row.category}
              onChange={event => change(index, { category: event.target.value })}
              className={`${box} min-w-0 flex-1`}
            >
              <option value="">{t('Choose')}</option>
              {[...new Set([...names, row.category].filter(Boolean))].map(name => (
                <option key={name} value={name}>
                  {categoryTitle(name)}
                </option>
              ))}
            </select>
            <MoneyInput
              aria-label={t('Amount for {category}', {
                category: categoryTitle(row.category) || t('category {index}', { index: index + 1 }),
              })}
              inputMode="decimal"
              autoComplete="off"
              placeholder={left > 0 ? typedMoney(left) : '0'}
              value={row.text}
              onChange={event => change(index, { text: event.target.value })}
              className={`${box} w-28 text-right placeholder:text-muted`}
            />
            <Button
              look="quiet"
              icon
              aria-label={t('Remove {category}', {
                category: categoryTitle(row.category) || t('category {index}', { index: index + 1 }),
              })}
              onClick={() => (rows.length <= 2 ? onStop() : parts.setRows(rows.filter((_, at) => at !== index)))}
            >
              <X size={16} />
            </Button>
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between gap-3">
        <Button small onClick={() => parts.setRows([...rows, { category: '', text: '' }])}>
          <Plus size={14} />
          {t('Add category')}
        </Button>
        <p className="text-small text-muted" aria-live="polite">
          {left === 0 ? (
            t('Adds up')
          ) : left > 0 ? (
            <>
              <Amount value={left} /> {hasEmpty ? t('goes to the empty one') : t('left')}
            </>
          ) : (
            <span className="text-loss">{rich('{amount} too much', { amount: <Amount value={-left} /> })}</span>
          )}
        </p>
      </div>
    </fieldset>
  );
}

/** The way in. Most payments have one category, so this stays small. */
export function DivideButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="-mt-3 self-start font-semibold text-accent">
      {t('Divide over several categories')}
    </button>
  );
}
