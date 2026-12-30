import type { LucideIcon } from 'lucide-react';

export function IconTile({ icon: Icon, tint, small }: { icon: LucideIcon; tint: number; small?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`tint-${tint} inline-flex shrink-0 items-center justify-center rounded-control ${small ? 'size-7' : 'size-9'}`}
    >
      <Icon size={small ? 15 : 18} strokeWidth={1.75} />
    </span>
  );
}
