import type { PushDevice } from '@richebutler/contract';
import { request } from '@/lib/http';

// Notifications while the app is closed. Each device decides for itself, and only for the person who turned it on there.

const SWITCH = 'push';
/** No page is below this address. The worker only waits for messages. */
const SCOPE = '/push/';

/** Browsers only allow this on https, or on this computer itself. An iPhone also needs the app on its home screen. */
export const canPush =
  window.isSecureContext && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

export function isPushOn(userId: string): boolean {
  try {
    return canPush && localStorage.getItem(SWITCH) === userId && Notification.permission === 'granted';
  } catch {
    return false;
  }
}

export async function turnPushOn(userId: string): Promise<void> {
  // First, because browsers only ask right after a tap.
  if ((await Notification.requestPermission()) !== 'granted') {
    throw new Error('Notifications are blocked. Allow them for this app in the settings of your phone or browser.');
  }
  await register();
  localStorage.setItem(SWITCH, userId);
}

export async function turnPushOff(): Promise<void> {
  await request('DELETE', '/notifications/push');
  localStorage.removeItem(SWITCH);
  await navigator.clearAppBadge?.().catch(() => {});
  const worker = await navigator.serviceWorker.getRegistration(SCOPE);
  // The page's own worker answers for every address, so make sure it is this one.
  if (!worker?.scope.endsWith(SCOPE)) return;
  await (await worker.pushManager.getSubscription())?.unsubscribe();
  await worker.unregister();
}

/** At each start, because browsers change the address at times, and a new login does not know this device yet. */
export async function refreshPush(userId: string): Promise<void> {
  if (isPushOn(userId)) await register().catch(() => {});
}

async function register(): Promise<void> {
  const { publicKey } = await request<{ publicKey: string }>('GET', '/notifications/push');
  const { endpoint, keys } = await subscribe(publicKey).catch(() => {
    throw new Error('This browser could not reach its notification service. Try again later, or use another browser.');
  });
  const device: PushDevice = { endpoint: endpoint!, p256dh: keys!.p256dh!, auth: keys!.auth! };
  await request('PUT', '/notifications/push', device);
}

async function subscribe(publicKey: string): Promise<PushSubscriptionJSON> {
  const worker = await navigator.serviceWorker.register('/push.js', { scope: SCOPE });
  await untilActive(worker);
  let found = await worker.pushManager.getSubscription();
  // The server has a new secret, and with it a new key.
  if (found && toBase64Url(found.options.applicationServerKey) !== publicKey) {
    await found.unsubscribe();
    found = null;
  }
  found ??= await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey });
  return found.toJSON();
}

async function untilActive(registration: ServiceWorkerRegistration): Promise<void> {
  const worker = registration.installing ?? registration.waiting;
  if (registration.active || !worker) return;
  await new Promise<void>((done, fail) => {
    worker.addEventListener('statechange', () => {
      if (worker.state === 'activated') done();
      if (worker.state === 'redundant') fail(new Error('Not installed'));
    });
  });
}

function toBase64Url(bytes: ArrayBuffer | null): string {
  if (!bytes) return '';
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

/** Keeps the number on the app's icon right while the app is open. */
export function showUnread(userId: string, count: number): void {
  if (isPushOn(userId)) void navigator.setAppBadge?.(count).catch(() => {});
}

/** Calls back with the page to show, when a notification is tapped while the app is open. */
export function onPushOpened(open: (link: string) => void): () => void {
  if (!canPush) return () => {};
  const listener = ({ data }: MessageEvent<{ open?: unknown }>) => {
    if (typeof data?.open === 'string') open(data.open);
  };
  navigator.serviceWorker.addEventListener('message', listener);
  return () => navigator.serviceWorker.removeEventListener('message', listener);
}
