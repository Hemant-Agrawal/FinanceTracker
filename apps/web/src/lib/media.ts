import { useSyncExternalStore } from 'react';

export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    notify => {
      const list = matchMedia(query);
      list.addEventListener('change', notify);
      return () => list.removeEventListener('change', notify);
    },
    () => matchMedia(query).matches
  );
}

export const PHONE = '(max-width: 767px)';
export const TABLET = '(max-width: 1023px)';

/** Set by people who get dizzy or distracted from movement. */
export const CALM = '(prefers-reduced-motion: reduce)';
