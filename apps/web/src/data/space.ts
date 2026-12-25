import type { SpaceFilter } from '@financetracker/contract';
import { useCurrentUser } from '@/data/api';
import { usePreferences } from '@/lib/preferences';

/** The chosen space. Falls back to everything when the saved one is gone or was never theirs. */
export function useChosenSpace(): SpaceFilter {
  const { space } = usePreferences();
  const { spaces } = useCurrentUser();
  return spaces.some(item => item.id === space) ? space : 'all';
}
