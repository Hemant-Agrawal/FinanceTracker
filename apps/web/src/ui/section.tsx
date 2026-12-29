import type { ReactNode } from 'react';

interface SectionProps {
  title: string;
  wide?: boolean;
  action?: ReactNode;
  children: ReactNode;
}

export function Section({ title, wide, action, children }: SectionProps) {
  return (
    <section aria-label={title} className={`rounded-card border border-line bg-surface ${wide ? 'lg:col-span-2' : ''}`}>
      <div className="flex min-h-11 items-center justify-between gap-3 border-b border-line px-4 py-1">
        <h2 className="min-w-0 text-section font-semibold wrap-anywhere">{title}</h2>
        {action}
      </div>
      <div className="divide-y divide-line">{children}</div>
    </section>
  );
}
