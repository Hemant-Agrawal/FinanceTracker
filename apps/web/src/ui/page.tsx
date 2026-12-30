import type { ReactNode } from 'react';

interface SplitProps {
  /** What the page is about: its number, its main button, its switches. Comes first on phones. */
  side: ReactNode;
  children: ReactNode;
  /** For something wide on the right, such as a month. It needs a larger screen to stand next to anything. */
  wide?: boolean;
}

/** The answer on the left, narrower, and what it is made of on the right. */
export function Split({ side, children, wide = false }: SplitProps) {
  const small = wide ? '' : 'lg:grid-cols-[minmax(300px,2fr)_minmax(0,3fr)]';
  return (
    <div className={`grid grid-cols-1 items-start gap-4 ${small} xl:grid-cols-[minmax(300px,1fr)_minmax(0,2fr)]`}>
      <Column>{side}</Column>
      <Column>{children}</Column>
    </div>
  );
}

/** Two columns of the same width. A single one takes the whole page. */
export function Columns({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2 lg:*:only:col-span-2">{children}</div>;
}

/** One of the columns above. Fills from the top by itself, whatever stands next to it. */
export function Column({ children }: { children: ReactNode }) {
  return <div className="flex min-w-0 flex-col gap-4">{children}</div>;
}
