import type { EntryPart, Transaction } from '@richebutler/contract';
import { Popover } from 'radix-ui';
import { useEffect, useRef, useState } from 'react';
import { t } from '@/lib/i18n';
import { categoryOf, categoryTitle } from '@/lib/wording';
import { Amount } from '@/ui/amount';
import { CategoryIcon } from '@/ui/category-icon';
import { Hint } from '@/ui/hint';

/** More pictures or names than this are too many for one row. */
const SHOWN = 3;
const CLOSE_AFTER = 150;

interface EntryIconProps {
  row: Pick<Transaction, 'type' | 'category' | 'spaceId' | 'parts' | 'refundOf'>;
  small?: boolean;
}

/** The picture of a category, or up to three on top of each other when a payment is for several. */
export function EntryIcon({ row, small }: EntryIconProps) {
  if (!row.parts) {
    return <CategoryIcon name={row.type === 'transfer' ? '' : row.category} spaceId={row.spaceId} small={small} />;
  }
  return (
    <span aria-hidden="true" className={`inline-flex shrink-0 ${small ? '-space-x-2.5' : '-space-x-3.5'}`}>
      {row.parts.slice(0, SHOWN).map((part, index) => (
        // The first one is the largest part, so it lies on top.
        <span
          key={part.category}
          style={{ zIndex: SHOWN - index }}
          className="relative inline-flex rounded-control bg-surface ring-2 ring-surface"
        >
          <CategoryIcon name={part.category} spaceId={row.spaceId} small={small} />
        </span>
      ))}
    </span>
  );
}

/** The same with the names under the mouse. A click shows every category of a payment that has more than three. */
export function EntryIconHint({ row, small }: EntryIconProps) {
  if (row.parts) return <PartsIcon row={row} parts={row.parts} small={small} />;
  const name = categoryOf(row as Transaction);
  return (
    <Hint text={name}>
      <span className="inline-flex">
        <EntryIcon row={row} small={small} />
        <span className="sr-only">{name}</span>
      </span>
    </Hint>
  );
}

function PartsIcon({ row, parts, small }: EntryIconProps & { parts: EntryPart[] }) {
  const [isOpen, setOpen] = useState(false);
  const [showsAll, setShowsAll] = useState(false);
  const closing = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(closing.current), []);
  const change = (next: boolean) => {
    window.clearTimeout(closing.current);
    setOpen(next);
    if (!next) setShowsAll(false);
  };
  // The mouse needs a moment to get from the pictures to the list.
  const hover = {
    onPointerEnter: (event: React.PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      window.clearTimeout(closing.current);
      setOpen(true);
    },
    onPointerLeave: () => {
      window.clearTimeout(closing.current);
      closing.current = window.setTimeout(() => change(false), CLOSE_AFTER);
    },
  };
  const listed = showsAll ? parts : parts.slice(0, SHOWN);
  return (
    <Popover.Root open={isOpen} onOpenChange={change}>
      <Popover.Trigger
        {...hover}
        aria-label={t('{count} categories', { count: parts.length })}
        className="inline-flex shrink-0 rounded-control"
        onClick={event => {
          // It is open under the mouse already, and a click must not close it.
          event.preventDefault();
          event.stopPropagation();
          setOpen(true);
          setShowsAll(true);
        }}
      >
        <EntryIcon row={row} small={small} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          {...hover}
          side="top"
          align="start"
          sideOffset={6}
          collisionPadding={8}
          aria-label={t('Categories')}
          onOpenAutoFocus={event => event.preventDefault()}
          onClick={event => event.stopPropagation()}
          className="float-enter z-50 max-h-72 w-64 overflow-y-auto rounded-card border border-line bg-surface p-2 shadow-float"
        >
          <ul>
            {listed.map(part => (
              <li key={part.category} className="flex items-center gap-2.5 px-1.5 py-1">
                <CategoryIcon name={part.category} spaceId={row.spaceId} small />
                <span className="min-w-0 flex-1 truncate font-medium">{categoryTitle(part.category)}</span>
                <Amount value={part.amount} className="font-semibold" />
              </li>
            ))}
          </ul>
          {parts.length > listed.length && (
            <button
              type="button"
              className="mt-1 w-full rounded-control px-1.5 py-1 text-left font-semibold text-accent hover:bg-hover"
              onClick={() => setShowsAll(true)}
            >
              {t('Show {count} more', { count: parts.length - listed.length })}
            </button>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
