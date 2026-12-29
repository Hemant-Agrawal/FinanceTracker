import type { SpaceFilter } from '@richebutler/contract';
import { useSearchParams } from 'react-router';
import { useCurrentUser } from '@/data/api';

const NAME = 'space';

/**
 * What a page was narrowed down to. It is part of the address, so Back and shared links keep it, and the next page
 * starts with everything again. Falls back to everything for a space that is gone or was never theirs.
 */
export function useChosenSpace(): SpaceFilter {
  const [params] = useSearchParams();
  const { spaces } = useCurrentUser();
  const asked = params.get(NAME);
  return spaces.find(item => item.id === asked)?.id ?? 'all';
}

export function useChooseSpace(): (space: SpaceFilter) => void {
  const [, setParams] = useSearchParams();
  return space =>
    setParams(current => {
      const next = new URLSearchParams(current);
      next.delete('page');
      if (space === 'all') next.delete(NAME);
      else next.set(NAME, space);
      return next;
    });
}

/** For links to a page that can be narrowed down. */
export const spaceParam = (space: SpaceFilter): Record<string, string> => (space === 'all' ? {} : { [NAME]: space });
