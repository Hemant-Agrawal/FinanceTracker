import type { LucideIcon } from 'lucide-react';
import { IconTile } from '@/ui/icon-tile';

/** A button that shows one choice of a form: a picture, what it is, and what is chosen. */
export const TILE =
  'flex min-h-14 w-full min-w-0 items-center gap-2.5 rounded-card border border-line bg-surface px-3 py-2 text-left transition-colors hover:bg-hover disabled:opacity-60 disabled:hover:bg-surface data-[state=open]:border-accent';

interface TileTextProps {
  icon: LucideIcon;
  tint: number;
  label: string;
  value: string;
}

export function TileText({ icon, tint, label, value }: TileTextProps) {
  return (
    <>
      <IconTile icon={icon} tint={tint} />
      <span className="min-w-0 flex-1">
        <span className="block text-small text-muted">{label}</span>
        <span className="block truncate font-semibold">{value}</span>
      </span>
    </>
  );
}
