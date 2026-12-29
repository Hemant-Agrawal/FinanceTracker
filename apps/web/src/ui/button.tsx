import type { ComponentProps } from 'react';

const LOOKS = {
  main: 'bg-accent text-on-accent hover:opacity-90',
  plain: 'border border-line bg-surface hover:bg-hover',
  quiet: 'hover:bg-hover',
};

interface ButtonProps extends ComponentProps<'button'> {
  look?: keyof typeof LOOKS;
  small?: boolean;
  /** Square button holding only an icon. Needs an aria-label. */
  icon?: boolean;
}

export function Button({ look = 'plain', small, icon, className = '', ...props }: ButtonProps) {
  const height = small ? 'h-(--control-h-small) text-small' : 'h-(--control-h) text-body';
  const width = icon ? (small ? 'w-(--control-h-small)' : 'w-(--control-h)') : 'px-3';
  return (
    <button
      type="button"
      className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-control font-semibold whitespace-nowrap transition-colors disabled:opacity-40 ${LOOKS[look]} ${height} ${width} ${className}`}
      {...props}
    />
  );
}

/** For links that should look like a plain button. */
export const LINK_BUTTON = `inline-flex h-(--control-h) shrink-0 items-center justify-center gap-1.5 rounded-control px-3 text-body font-semibold whitespace-nowrap transition-colors ${LOOKS.plain}`;
