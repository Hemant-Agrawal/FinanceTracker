import type { Space, SpaceFilter } from '@richebutler/contract';
import { useSearchParams } from 'react-router';
import { useCurrentUser } from '@/data/api';
import { findBySlug, slugOf } from '@/lib/slug';

const NAME = 'space';

/**
 * What a page was narrowed down to. It is part of the address, so Back and shared links keep it, and the next page
 * starts with everything again. Falls back to everything for a space that is gone or was never theirs.
 */
export function useChosenSpace(): SpaceFilter {
  const [params] = useSearchParams();
  const { spaces } = useCurrentUser();
  return findBySlug(spaces, params.get(NAME) ?? '')?.id ?? 'all';
}

export function useChooseSpace(): (space: SpaceFilter) => void {
  const [, setParams] = useSearchParams();
  const { spaces } = useCurrentUser();
  return space =>
    setParams(current => {
      const next = new URLSearchParams(current);
      next.delete('page');
      next.delete(NAME);
      for (const [name, value] of Object.entries(spaceParam(space, spaces))) next.set(name, value);
      return next;
    });
}

function spaceParam(space: SpaceFilter, spaces: Space[]): Record<string, string> {
  const found = spaces.find(item => item.id === space);
  return found ? { [NAME]: slugOf(found, spaces) } : {};
}

/** For links to a page that can be narrowed down. */
export function useSpaceParam(): (space: SpaceFilter) => Record<string, string> {
  const { spaces } = useCurrentUser();
  return space => spaceParam(space, spaces);
}
