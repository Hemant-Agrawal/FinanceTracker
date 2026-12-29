import { useSyncExternalStore } from 'react';
import type { NewEntry } from '@/data/api';

// Adding money without a connection. New entries wait on this device and are sent once the server can be reached. Each
// has an id of its own from the start, so one that is sent twice is still only there once.

const SWITCH = 'offline';
const QUEUE = 'waiting-entries';

export interface WaitingEntry {
  /** Whose it is, in case someone else logs in on this device before it is sent. */
  userId: string;
  entry: NewEntry & { id: string; familyId?: string };
  /** Why the server did not take it. Then it waits for the person. */
  problem?: string;
}

const listeners = new Set<() => void>();
const changed = () => listeners.forEach(listener => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
};

const readText = (key: string): string => {
  try {
    return localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
};

export const readQueue = (): WaitingEntry[] => {
  try {
    return JSON.parse(readText(QUEUE) || '[]') as WaitingEntry[];
  } catch {
    return [];
  }
};
function writeQueue(queue: WaitingEntry[]): void {
  localStorage.setItem(QUEUE, JSON.stringify(queue));
  changed();
}

export const keepForLater = (item: WaitingEntry) =>
  writeQueue([...readQueue().filter(old => old.entry.id !== item.entry.id), item]);
export const dropWaiting = (id: string) => writeQueue(readQueue().filter(item => item.entry.id !== id));
export const markProblem = (id: string, problem: string) =>
  writeQueue(readQueue().map(item => (item.entry.id === id ? { ...item, problem } : item)));

export function useWaitingEntries(userId: string): WaitingEntry[] {
  // The text is compared, because a new list each time would never settle.
  const text = useSyncExternalStore(subscribe, () => readText(QUEUE));
  return text ? readQueue().filter(item => item.userId === userId) : [];
}

export const isOfflineOn = (): boolean => readText(SWITCH) === 'on';
export const useOfflineOn = (): boolean => useSyncExternalStore(subscribe, isOfflineOn);

/** Browsers only allow this on https, or on this computer itself. */
export const canWorkOffline = 'serviceWorker' in navigator && window.isSecureContext;

export async function turnOfflineOn(): Promise<void> {
  await navigator.serviceWorker.register('/sw.js');
  // Only answers that pass through the worker are saved, and at first it is not yet in charge of this page.
  if (!navigator.serviceWorker.controller) {
    await new Promise(done => navigator.serviceWorker.addEventListener('controllerchange', done, { once: true }));
  }
  localStorage.setItem(SWITCH, 'on');
  changed();
}

/** Asks for what the form for adding money needs, so the worker has it newly saved. */
export async function saveForLater(spaceIds: string[]): Promise<void> {
  const paths = ['/me', '/accounts?space=all', ...spaceIds.map(id => `/spaces/${id}/categories`)];
  // Also parts of the app that the page does not name itself, such as the texts of another language.
  const parts = performance.getEntriesByType('resource').map(({ name }) => new URL(name).pathname);
  const files = [...new Set(parts.filter(path => path.startsWith('/assets/')))];
  await Promise.all([...paths.map(path => `/api${path}`), ...files].map(path => fetch(path).catch(() => undefined)));
}

export async function turnOfflineOff(): Promise<void> {
  localStorage.removeItem(SWITCH);
  // Not the one for notifications, which has a switch of its own.
  await (await navigator.serviceWorker.getRegistration('/'))?.unregister();
  await deleteSaved();
  // The old worker stays in charge of open pages, and could save another answer. A new page is free of it.
  location.reload();
}

async function deleteSaved(): Promise<void> {
  for (const name of await caches.keys()) await caches.delete(name);
}

if (canWorkOffline && !isOfflineOn()) void deleteSaved().catch(() => {});

/** After logging out, nothing about the person stays in the saved answers. Entries that wait are kept for them. */
export async function forgetSaved(): Promise<void> {
  if (canWorkOffline && isOfflineOn()) await caches.delete('data-v1').catch(() => false);
}

export function useIsOnline(): boolean {
  return useSyncExternalStore(
    listener => {
      window.addEventListener('online', listener);
      window.addEventListener('offline', listener);
      return () => {
        window.removeEventListener('online', listener);
        window.removeEventListener('offline', listener);
      };
    },
    () => navigator.onLine
  );
}
