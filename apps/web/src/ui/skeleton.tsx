import type { ReactNode } from 'react';
import { t } from '@/lib/i18n';

/** What will stand there: a big number, a list, a chart, cards next to each other, or a number above a list. */
type Look = 'total' | 'rows' | 'chart' | 'cards' | 'page';

interface SkeletonProps {
  look?: Look;
  /** How many rows or cards. */
  count?: number;
  /** Without a frame, inside something that has one already. */
  plain?: boolean;
  /** The same as a part of a `Section`, whose rows start further in. */
  inset?: boolean;
  /** What is being waited for. Empty for loading. */
  label?: string;
}

/** Grey shapes in the places of what is loading, so that nothing jumps when it comes. */
export function Skeleton({ look = 'rows', count, plain = false, inset = false, label = t('Loading') }: SkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className={`flex min-w-0 flex-col gap-4 ${inset ? 'px-4' : ''}`}
    >
      {(look === 'total' || look === 'page') && <Total />}
      {(look === 'rows' || look === 'page') && <Rows count={count ?? 4} plain={plain || inset} />}
      {look === 'chart' && <Chart />}
      {look === 'cards' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {many(count ?? 3, index => (
            <Card key={index} />
          ))}
        </div>
      )}
    </div>
  );
}

const many = (count: number, item: (index: number) => ReactNode) => Array.from({ length: count }, (_, i) => item(i));
const FRAME = 'rounded-card border border-line bg-surface';
/** Names are not all of the same length. */
const WIDTHS = ['w-2/5', 'w-3/5', 'w-1/3', 'w-1/2'];

function Total() {
  return (
    <div className={`${FRAME} p-5`}>
      <div className="skeleton h-4 w-32" />
      <div className="skeleton mt-3 h-10 w-48 max-w-full" />
      <div className="skeleton mt-4 h-3.5 w-3/5" />
    </div>
  );
}

function Rows({ count, plain }: { count: number; plain: boolean }) {
  return (
    <div className={plain ? '' : FRAME}>
      {!plain && (
        <div className="flex h-11 items-center border-b border-line px-4">
          <div className="skeleton h-4 w-36" />
        </div>
      )}
      <div className="cascade divide-y divide-line">
        {many(count, index => (
          <div key={index} className={`flex h-14 items-center gap-3 ${plain ? '' : 'px-4'}`}>
            <div className="skeleton size-9 shrink-0 rounded-control" />
            <div className="min-w-0 flex-1">
              <div className={`skeleton h-3.5 ${WIDTHS[index % WIDTHS.length]}`} />
              <div className="skeleton mt-2 h-3 w-1/4" />
            </div>
            <div className="skeleton h-3.5 w-16 shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

const BARS = ['h-2/5', 'h-3/5', 'h-1/2', 'h-4/5', 'h-3/5', 'h-full', 'h-2/3', 'h-3/4'];

function Chart() {
  return (
    <div className={`${FRAME} p-5`}>
      <div className="skeleton h-4 w-32" />
      <div className="skeleton mt-3 h-10 w-48 max-w-full" />
      <div className="mt-6 flex h-44 items-end gap-3">
        {BARS.map((height, index) => (
          <div key={index} className={`skeleton flex-1 ${height}`} />
        ))}
      </div>
    </div>
  );
}

function Card() {
  return (
    <div className={`${FRAME} p-4`}>
      <div className="flex items-center gap-3">
        <div className="skeleton size-9 shrink-0 rounded-control" />
        <div className="skeleton h-4 w-2/5" />
      </div>
      <div className="skeleton mt-4 h-6 w-1/2" />
      <div className="skeleton mt-4 h-2.5 w-full" />
    </div>
  );
}
