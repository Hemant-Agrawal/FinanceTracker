import type { ReactNode } from 'react';

interface ChipProps {
  /** radio: one of the group. checkbox: any number. */
  type: 'radio' | 'checkbox';
  name: string;
  value?: string;
  checked: boolean;
  onChange: () => void;
  children: ReactNode;
}

/** A choice to tap. A real input sits inside, so keyboards and screen readers work as usual. */
export function Chip({ type, name, value, checked, onChange, children }: ChipProps) {
  return (
    <label className="inline-flex min-h-(--control-h) max-w-full cursor-pointer items-center gap-2 rounded-full border border-line bg-surface py-1 pr-3.5 pl-1.5 transition-colors wrap-anywhere select-none hover:bg-hover has-checked:border-accent has-checked:bg-accent-soft has-checked:font-semibold has-checked:text-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
      <input type={type} name={name} value={value} checked={checked} onChange={onChange} className="sr-only" />
      {children}
    </label>
  );
}
