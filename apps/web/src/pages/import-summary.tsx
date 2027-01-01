import type { Units } from '@richebutler/contract';
import type { ReactNode } from 'react';
import { t } from '@/lib/i18n';
import type { PlaceChoice } from '@/pages/investment-place';
import { Section } from '@/ui/section';

const number = new Intl.NumberFormat('en-IN');
const fine = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 4 });
const signed = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 4, signDisplay: 'always' });
export const unitsText = (units: Units) => fine.format(units / 10_000);

/** What an import would do with one fund or stock. */
export type Change = 'new' | 'changed' | 'same';
const CHANGES: { change: Change; label: string }[] = [
  { change: 'new', label: t('New') },
  { change: 'changed', label: t('Changed') },
  { change: 'same', label: t('No change') },
];

interface Counted {
  before?: Units | null;
  after: Units;
  /** Lines or trades that are not here yet. Some change no number, such as a dividend. */
  added: number;
}

export function changeOf({ before, after, added }: Counted): Change {
  if (before === null || before === undefined) return 'new';
  return added > 0 || before !== after ? 'changed' : 'same';
}

/** Empty when the number stays as it is. */
export function unitsChange({ before, after }: Omit<Counted, 'added'>): string | null {
  if (before === null || before === undefined || before === after) return null;
  return t('Here {before}, will be {after} ({difference})', {
    before: unitsText(before),
    after: unitsText(after),
    difference: signed.format((after - before) / 10_000),
  });
}

/** Says that an import also makes the account it goes into. */
export function NewPlace({ place: { account, name } }: { place: PlaceChoice }) {
  if (account) return null;
  return <p>{t('This import also makes a new account, {name}.', { name })}</p>;
}

/** What is held before and after, or only after for what is new. */
export function UnitsLine({ before, after, unit }: Omit<Counted, 'added'> & { unit: string }) {
  const text = unitsChange({ before, after }) ?? (after > 0 && `${unitsText(after)} ${unit}`);
  return text && <span className="block text-small">{text}</span>;
}

/** How many of each there are, above the list. Nobody has to count rows to see what an import does. */
export function ImportSummary({ counts }: { counts: { label: string; count: number }[] }) {
  return (
    <dl
      role="group"
      aria-label={t('What will change')}
      className="grid grid-cols-[repeat(auto-fit,minmax(110px,1fr))] gap-3 rounded-card border border-line bg-surface p-4"
    >
      {counts.map(({ label, count }) => (
        <div key={label} className="flex flex-col-reverse justify-end">
          <dt className="text-small text-muted">{label}</dt>
          <dd className={`text-section font-semibold ${count === 0 ? 'text-muted' : ''}`}>{number.format(count)}</dd>
        </div>
      ))}
    </dl>
  );
}

interface HoldingChangesProps<T> {
  items: T[];
  /** How many cannot be imported. They are listed by the page, with what to do about them. */
  stuck: number;
  changeOf: (item: T) => Change;
  row: (item: T) => ReactNode;
}

/** The funds or stocks of an import: first how many change, then which, with those that stay the same last. */
export function HoldingChanges<T>({ items, stuck, changeOf: changeIn, row }: HoldingChangesProps<T>) {
  const groups = CHANGES.map(({ change, label }) => ({ label, rows: items.filter(item => changeIn(item) === change) }));
  return (
    <>
      <ImportSummary
        counts={[
          ...groups.map(({ label, rows }) => ({ label, count: rows.length })),
          ...(stuck > 0 ? [{ label: t('Cannot be imported'), count: stuck }] : []),
        ]}
      />
      {groups.map(
        ({ label, rows }) => rows.length > 0 && <Section key={label} title={label} children={rows.map(row)} />
      )}
    </>
  );
}
