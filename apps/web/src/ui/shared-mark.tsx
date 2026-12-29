import { Users } from 'lucide-react';
import { useCurrentUser } from '@/data/api';

/** Says which family something belongs to, where shared and private things stand in one list. Private is not marked. */
export function SharedMark({ spaceId }: { spaceId: string }) {
  const { spaces } = useCurrentUser();
  const space = spaces.find(item => item.id === spaceId);
  if (!space || space.kind === 'private') return null;
  return (
    <>
      {/* A space instead of a margin, so it is not indented when it moves to the next line. */}{' '}
      <span className="inline-flex max-w-32 items-center gap-1 align-bottom whitespace-nowrap">
        <Users size={13} aria-hidden="true" className="shrink-0" />
        <span className="truncate">{space.name}</span>
      </span>
    </>
  );
}
