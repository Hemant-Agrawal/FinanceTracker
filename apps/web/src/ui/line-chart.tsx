import type { Paise } from '@financetracker/contract';
import { useState, type PointerEvent, type ReactNode } from 'react';
import { Amount } from '@/ui/amount';

interface Point {
  /** What it is called when it is pointed at. */
  label: string;
  value: Paise;
}

interface LineChartProps {
  /** What it shows, for screen readers. */
  title: string;
  points: Point[];
  /** Shown while nothing is pointed at. */
  children: ReactNode;
}

const WIDTH = 600;
const HEIGHT = 140;
const EDGE = 6;

/** One line over time. Pointing or touching reads out the nearest value above it. */
export function LineChart({ title, points, children }: LineChartProps) {
  const [chosen, setChosen] = useState<number>();
  if (points.length < 2) return null;
  const values = points.map(point => point.value);
  // Zero is part of the picture as soon as something is below it.
  const low = Math.min(...values, ...(values.some(value => value < 0) ? [0] : []));
  const high = Math.max(...values, ...(values.some(value => value < 0) ? [0] : []));
  const x = (index: number) => (index / (points.length - 1)) * WIDTH;
  const y = (value: number) =>
    high === low ? HEIGHT / 2 : EDGE + (1 - (value - low) / (high - low)) * (HEIGHT - 2 * EDGE);
  const line = points.map((point, index) => `${index ? 'L' : 'M'}${x(index).toFixed(1)} ${y(point.value).toFixed(1)}`);
  const point = chosen === undefined ? undefined : points[chosen];
  const read = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const share = (event.clientX - box.left) / box.width;
    setChosen(Math.min(points.length - 1, Math.max(0, Math.round(share * (points.length - 1)))));
  };
  return (
    <figure>
      <figcaption className="min-h-5 text-small text-muted">
        {point ? (
          <>
            {point.label}: <Amount value={point.value} format="total" className="font-semibold text-ink" />
          </>
        ) : (
          children
        )}
      </figcaption>
      <svg
        role="img"
        aria-label={title}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        className="mt-2 h-32 w-full touch-pan-y overflow-visible"
        onPointerMove={read}
        onPointerDown={read}
        onPointerLeave={() => setChosen(undefined)}
      >
        {low < 0 && (
          <line
            x1="0"
            x2={WIDTH}
            y1={y(0)}
            y2={y(0)}
            className="stroke-loss"
            strokeDasharray="4 4"
            vectorEffect="non-scaling-stroke"
          />
        )}
        <path
          d={line.join('')}
          fill="none"
          strokeWidth="2"
          className="stroke-accent"
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
        />
        {chosen !== undefined && (
          <line
            x1={x(chosen)}
            x2={x(chosen)}
            y1="0"
            y2={HEIGHT}
            className="stroke-field-line"
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
    </figure>
  );
}
