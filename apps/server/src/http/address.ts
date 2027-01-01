import type { IncomingHttpHeaders } from 'node:http';
import type { Config } from '@/config';

type Settings = Pick<Config, 'APP_URL' | 'APP_PORT'>;

/** The address on the server itself. For links that are made without anyone having opened the app. */
export const fixedAddress = ({ APP_URL, APP_PORT }: Settings): string => APP_URL ?? `http://localhost:${APP_PORT}`;

/** Where this person opened the app. Without APP_URL, it works at every address that leads here. */
export function addressOf(settings: Settings, host: string | undefined): string {
  if (settings.APP_URL) return settings.APP_URL;
  const address = `http://${host}`;
  return host && URL.canParse(address) ? new URL(address).origin : fixedAddress(settings);
}

/**
 * Says what is wrong when a change was sent by a page on another site, in addition to the browser's own cookie rules.
 * A page can choose neither its own origin nor the host it asks, so the two are only the same for the app itself.
 */
export function wrongOrigin(
  settings: Settings,
  { method, headers }: { method: string; headers: IncomingHttpHeaders }
): string | null {
  if (method === 'GET' || method === 'HEAD') return null;
  const expected = new URL(addressOf(settings, headers.host)).origin;
  if (headers.origin === expected) return null;
  if (settings.APP_URL) return `Open the app at ${expected}. If the address is wrong, change APP_URL on the server.`;
  // Behind a proxy with https, cookies must be marked as secure, and only APP_URL tells the server so.
  return 'This address does not lead straight to the server. If it is the right one, set APP_URL to it on the server.';
}

/** Headers in which proxies and tunnels write who asked them. */
const PASSED_ON = ['x-forwarded-for', 'x-real-ip', 'cf-connecting-ip', 'true-client-ip', 'forwarded'];

/** Every address a request says it came through. A visitor can add some, but not take away what a proxy wrote. */
export const passedAddresses = (direct: string | undefined, headers: IncomingHttpHeaders): string[] => [
  direct ?? '',
  ...PASSED_ON.flatMap(name => [headers[name] ?? []].flat()).flatMap(value => value.split(',')),
];
