import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { BELOW, GROUPS, isWithin, SETTINGS } from '@/layout/navigation';

// The menu asks the server what is switched on, which needs a browser. This test only reads its entries.
vi.mock('@/data/api', () => ({}));

it('has a path to every page, for the strip above it', () => {
  const routes = readFileSync(new URL('../main.tsx', import.meta.url), 'utf8');
  const pages = [...routes.matchAll(/<Route path="([^":*]+)" element=\{<(\w+)/g)]
    .filter(([, path, page]) => page !== 'Navigate' && path !== 'join' && path !== 'reset')
    .map(([, path]) => `/${path}`);
  expect(pages.length).toBeGreaterThan(40);

  const entries = [...GROUPS.flatMap(group => group.pages), ...SETTINGS.flatMap(group => group.items)];
  const named = (path: string) => entries.some(({ to }) => to === path) || BELOW.some(({ at }) => at === path);
  expect(pages.filter(path => !named(path))).toEqual([]);

  // All but the notifications, which open from the top bar, stand below an entry of the menu.
  const loose = BELOW.filter(({ at }) => !entries.some(entry => isWithin(entry, at))).map(({ at }) => at);
  expect(loose).toEqual(['/notifications']);
});
