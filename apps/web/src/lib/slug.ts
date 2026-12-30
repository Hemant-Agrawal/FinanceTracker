import type { Day } from '@richebutler/contract';

interface Named {
  id: string;
  name: string;
}

const TAIL = 4;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export const isId = (text: string) => UUID.test(text);

/** Letters of any language stay, and everything else becomes one dash. */
export const slugify = (text: string) =>
  !/[\p{L}\p{N}]/u.test(text)
    ? ''
    : text
        .normalize('NFC')
        .toLowerCase()
        .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 60);

/** How an address names one of these. Two with the same name also get the end of their id. */
export function slugOf<T extends Named>(item: T, items: T[]): string {
  const slug = slugify(item.name);
  if (!slug) return item.id;
  const isAlone = items.every(other => other.id === item.id || slugify(other.name) !== slug);
  return isAlone ? slug : `${slug}-${item.id.slice(-TAIL)}`;
}

/** Links from before, and those of notifications, hold the id. They still work. */
export const findBySlug = <T extends Named>(items: T[], slug: string): T | undefined =>
  items.find(item => item.id === slug) ??
  items.find(item => slugOf(item, items) === slug) ??
  // It had no namesake when the link was made.
  items.find(item => slugify(item.name) === slug);

/** Payments have the same name again and again, so the day and the end of the id are always there. */
export const entrySlug = ({ id, description, date }: { id: string; description: string; date: Day }): string =>
  [slugify(description), date, id.slice(-TAIL)].filter(Boolean).join('-');

/** The day and the end of the id, which are enough to find it again, also under a new name. */
export function readEntrySlug(slug: string): { date: Day; tail: string } | null {
  const found = /(?:^|-)(\d{4}-\d{2}-\d{2})-([0-9a-f]{4})$/.exec(slug);
  return found && { date: found[1]!, tail: found[2]! };
}
