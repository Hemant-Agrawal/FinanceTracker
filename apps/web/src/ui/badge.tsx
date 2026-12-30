import { Lock, Users, type LucideIcon } from 'lucide-react';
import { useCurrentUser } from '@/data/api';
import { spaceTitle } from '@/lib/wording';

interface BadgeProps {
  icon: LucideIcon;
  label: string;
  /** The whole sentence, for screen readers and under the mouse. */
  title?: string;
  /** In the colour for something that waits. */
  isDue?: boolean;
  /** Only the picture, where there is little room. */
  small?: boolean;
  /** For tables: only the picture until the screen is wide enough for the words. */
  tight?: boolean;
}

/** A few words with a picture, that say what is special about a row. */
export function Badge({ icon: Icon, label, title = label, isDue = false, small = false, tight = false }: BadgeProps) {
  const colour = isDue ? 'text-due' : 'text-muted';
  if (small) {
    return (
      <span title={title} className={`inline-flex shrink-0 items-center ${colour}`}>
        <Icon size={14} aria-hidden="true" />
        <span className="sr-only">{title}</span>
      </span>
    );
  }
  return (
    <span
      title={title}
      className={`inline-flex max-w-36 shrink-0 items-center gap-1 rounded-full bg-hover px-2 py-0.5 align-middle text-small font-medium whitespace-nowrap ${colour}`}
    >
      <Icon size={13} aria-hidden="true" className="shrink-0" />
      <span aria-hidden="true" className={`truncate ${tight ? 'max-xl:hidden' : ''}`}>
        {label}
      </span>
      <span className="sr-only">{title}</span>
    </span>
  );
}

/** Whose money it is: the own private space, or a family. */
export function SpaceBadge({ spaceId }: { spaceId: string }) {
  const { spaces } = useCurrentUser();
  const space = spaces.find(item => item.id === spaceId);
  if (!space) return null;
  return <Badge icon={space.kind === 'private' ? Lock : Users} label={spaceTitle(space.name)} />;
}
