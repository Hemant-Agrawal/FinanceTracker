import type { ReactNode } from 'react';

interface SectionProps {
  title: string;
  wide?: boolean;
  /** Puts short rows next to each other where there is room. */
  columns?: boolean;
  action?: ReactNode;
  children: ReactNode;
}

export function Section({ title, wide, columns, action, children }: SectionProps) {
  return (
    <section aria-label={title} className={`rounded-card border border-line bg-surface ${wide ? 'lg:col-span-2' : ''}`}>
      <div className="flex min-h-11 items-center justify-between gap-3 border-b border-line px-4 py-1">
        <h2 className="min-w-0 text-section font-semibold wrap-anywhere">{title}</h2>
        {action}
      </div>
      {columns ? (
        // The outer lines are cut off, so only those between the rows are left.
        <div className="overflow-hidden rounded-b-card">
          <div className="-mr-px -mb-px grid grid-cols-1 *:border-b *:border-line xl:grid-cols-2 xl:*:border-r">
            {children}
          </div>
        </div>
      ) : (
        <div className="divide-y divide-line">{children}</div>
      )}
    </section>
  );
}
