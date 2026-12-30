import type { ReactNode } from 'react';

/** The top of a page about wealth: the number first, then what it is made of, then how it went. */
export function WealthOverview({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section
      aria-label={label}
      className="grid grid-cols-1 gap-x-8 gap-y-6 rounded-card border border-line bg-surface p-5 lg:grid-cols-2 xl:grid-cols-3 xl:divide-x xl:divide-line xl:[&>*+*]:pl-8"
    >
      {children}
    </section>
  );
}

/** One number with its name, such as "Put in". */
export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-small text-muted">{label}</dt>
      <dd className="font-semibold wrap-anywhere">{children}</dd>
    </div>
  );
}

export const FACTS = 'grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-[repeat(auto-fit,minmax(120px,1fr))]';
