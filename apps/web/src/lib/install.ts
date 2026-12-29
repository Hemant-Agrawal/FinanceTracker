import { useSyncExternalStore } from 'react';

/** Only some browsers have this, such as Chrome. Safari has no way to ask. */
interface InstallEvent extends Event {
  prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let waiting: InstallEvent | null = null;
const listeners = new Set<() => void>();
const set = (next: InstallEvent | null) => {
  waiting = next;
  listeners.forEach(listener => listener());
};

// Comes once, soon after the start, so it is kept until someone opens the settings.
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  set(event as InstallEvent);
});
window.addEventListener('appinstalled', () => set(null));

export const isInstalled = window.matchMedia('(display-mode: standalone)').matches;

/** Opens the browser's own question. Empty when the browser cannot ask, or the app is there already. */
export function useInstall(): (() => Promise<void>) | null {
  const event = useSyncExternalStore(
    listener => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => waiting
  );
  if (!event) return null;
  return async () => {
    await event.prompt();
    // Each event can ask only once.
    set(null);
  };
}
