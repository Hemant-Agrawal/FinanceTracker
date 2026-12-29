import type { DashboardCard, DashboardSpacing } from '@richebutler/contract';
import type { CSSProperties, ReactNode } from 'react';
import ReactGridLayout, { useContainerWidth, type Layout } from 'react-grid-layout';
import { COLUMNS, GAPS, inOrder, MIN_SIZE, MOST_ROWS, placed, ROW_HEIGHT } from '@/dashboards/layout';
import 'react-grid-layout/css/styles.css';

interface GridProps {
  cards: DashboardCard[];
  spacing: DashboardSpacing;
  children: (card: DashboardCard) => ReactNode;
}

const heightOf = (rows: number, gap: number) => rows * ROW_HEIGHT + (rows - 1) * gap;

/** For looking only. Plain CSS, with the same measures as the one for editing, so nothing jumps between the two. */
export function StillGrid({ cards, spacing, children }: GridProps) {
  const gap = GAPS[spacing];
  return (
    <div
      className="grid"
      style={{
        gap,
        gridTemplateColumns: `repeat(${COLUMNS}, minmax(0, 1fr))`,
        gridAutoRows: ROW_HEIGHT,
      }}
    >
      {inOrder(cards).map(card => (
        <div
          key={card.id}
          style={{
            gridColumn: `${card.x + 1} / span ${card.w}`,
            gridRow: `${card.y + 1} / span ${card.h}`,
          }}
        >
          {children(card)}
        </div>
      ))}
    </div>
  );
}

/** Phones are too narrow for twelve columns: small cards stand in pairs, everything else has the full width. */
export function PhoneGrid({ cards, spacing, children }: GridProps) {
  const gap = GAPS[spacing];
  return (
    <div className="grid grid-flow-dense grid-cols-2" style={{ gap }}>
      {inOrder(cards).map(card => (
        <div
          key={card.id}
          className={card.w <= 4 && card.h <= 4 ? 'min-w-0' : 'col-span-2 min-w-0'}
          style={{ height: heightOf(card.h, 12) } as CSSProperties}
        >
          {children(card)}
        </div>
      ))}
    </div>
  );
}

export function EditGrid({
  cards,
  spacing,
  children,
  onChange,
}: GridProps & { onChange: (cards: DashboardCard[]) => void }) {
  const { width, containerRef, mounted } = useContainerWidth();
  const layout = cards.map(({ id, x, y, w, h }) => ({
    i: id,
    x,
    y,
    w,
    h,
    minW: MIN_SIZE,
    minH: MIN_SIZE,
    maxH: MOST_ROWS,
  }));
  const gap = GAPS[spacing];
  const keep = (next: Layout) => {
    const after = placed(cards, next);
    const isMoved = after.some((card, index) => {
      const old = cards[index]!;
      return card.x !== old.x || card.y !== old.y || card.w !== old.w || card.h !== old.h;
    });
    if (isMoved) onChange(after);
  };
  return (
    <div ref={containerRef} className="dashboard-grid">
      {mounted && (
        <ReactGridLayout
          width={width}
          layout={layout}
          gridConfig={{ cols: COLUMNS, rowHeight: ROW_HEIGHT, margin: [gap, gap], containerPadding: [0, 0] }}
          dragConfig={{ enabled: true, handle: '.card-handle', cancel: 'button' }}
          resizeConfig={{ enabled: true, handles: ['se', 'e', 's'] }}
          onDragStop={keep}
          onResizeStop={keep}
        >
          {cards.map(card => (
            <div key={card.id}>{children(card)}</div>
          ))}
        </ReactGridLayout>
      )}
    </div>
  );
}
