import type { ComponentProps } from 'react';

interface FilterPillProps extends ComponentProps<'button'> {
  on: boolean;
  /** Turns on and off. Otherwise it only takes something away. */
  toggles?: boolean;
}

/** A small filter that takes one tap. */
export function FilterPill({ on, toggles, children, ...props }: FilterPillProps) {
  const colour = on
    ? 'border-accent bg-accent-soft text-accent'
    : 'border-line text-muted hover:bg-hover hover:text-ink';
  return (
    <button
      type="button"
      aria-pressed={toggles ? on : undefined}
      {...props}
      className={`inline-flex h-(--control-h-small) shrink-0 items-center gap-1.5 rounded-full border px-3 font-medium whitespace-nowrap transition-colors focus-visible:-outline-offset-2 ${colour}`}
    >
      {children}
    </button>
  );
}
