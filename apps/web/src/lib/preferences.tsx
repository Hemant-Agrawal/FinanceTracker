import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useMedia } from '@/lib/media';

export type Theme = 'light' | 'dark' | 'device';

function useSaved<T extends string>(key: string, fallback: T, allowed?: readonly T[]) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(key) as T | null;
      return saved && (!allowed || allowed.includes(saved)) ? saved : fallback;
    } catch {
      return fallback;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Storage can be blocked. The choice then lasts until the page closes.
    }
  }, [key, value]);
  return [value, setValue] as const;
}

/** Dark like the sign-in page. Only someone who chose light before it had its own setting keeps that. */
function firstTheme(): Theme {
  try {
    return localStorage.getItem('theme') === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function usePreferenceValues() {
  const [theme, setTheme] = useSaved<Theme>('look', firstTheme(), ['light', 'dark', 'device']);
  const [amounts, setAmounts] = useSaved('amounts', 'shown', ['shown', 'hidden']);
  const [menu, setMenu] = useSaved('menu', 'open', ['open', 'folded']);
  const [space, setSpace] = useSaved<string>('space', 'all');
  const deviceIsDark = useMedia('(prefers-color-scheme: dark)');
  const isDark = theme === 'dark' || (theme === 'device' && deviceIsDark);

  useEffect(() => {
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
  }, [isDark]);

  return useMemo(
    () => ({
      theme,
      setTheme,
      space,
      setSpace,
      amountsHidden: amounts === 'hidden',
      toggleAmounts: () => setAmounts(amounts === 'hidden' ? 'shown' : 'hidden'),
      menuFolded: menu === 'folded',
      toggleMenu: () => setMenu(menu === 'folded' ? 'open' : 'folded'),
    }),
    [theme, setTheme, space, setSpace, amounts, setAmounts, menu, setMenu]
  );
}

const PreferencesContext = createContext<ReturnType<typeof usePreferenceValues> | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  return <PreferencesContext value={usePreferenceValues()}>{children}</PreferencesContext>;
}

export function usePreferences() {
  const value = use(PreferencesContext);
  if (!value) throw new Error('usePreferences must be used inside PreferencesProvider');
  return value;
}
