import { describe, expect, it } from 'vitest';
import { entrySlug, findBySlug, isId, readEntrySlug, slugify, slugOf } from '@/lib/slug';

const ids = ['01a2c7a6-3ecd-767b-ad51-9d0edcf87ff7', '01a2c7a6-3ecd-767b-ad51-9d0edcf8aaaa'];
const [one, two] = ids as [string, string];

describe('names in the address', () => {
  it('are easy to read, in any language', () => {
    expect(slugify('HDFC Savings (Joint)')).toBe('hdfc-savings-joint');
    expect(slugify('  Goa / 2026 ')).toBe('goa-2026');
    expect(slugify('मेरा खाता')).toBe('मेरा-खाता');
    expect(slugify('Épargne')).toBe('épargne');
  });

  it('tell two of the same name apart, and find both again', () => {
    const items = [
      { id: one, name: 'Cash' },
      { id: two, name: 'cash!' },
    ];
    expect(items.map(item => slugOf(item, items))).toEqual(['cash-7ff7', 'cash-aaaa']);
    for (const item of items) expect(findBySlug(items, slugOf(item, items))).toBe(item);
    // A link from the time when there was only one.
    expect(findBySlug(items, 'cash')).toBe(items[0]);
    expect(findBySlug(items, two)).toBe(items[1]);
    expect(findBySlug(items, 'gold')).toBeUndefined();
  });

  it('use the id for a name without letters', () => {
    const items = [{ id: one, name: '🏖️' }];
    expect(slugOf(items[0]!, items)).toBe(one);
    expect(isId(one)).toBe(true);
    expect(isId('cash')).toBe(false);
  });

  it('hold the day and the end of the id for a transaction', () => {
    const slug = entrySlug({ id: one, description: 'Swiggy 2026-01-01-beef', date: '2026-12-22' });
    expect(slug).toBe('swiggy-2026-01-01-beef-2026-12-22-7ff7');
    expect(readEntrySlug(slug)).toEqual({ date: '2026-12-22', tail: '7ff7' });
    expect(readEntrySlug(entrySlug({ id: one, description: '!', date: '2026-12-22' }))?.tail).toBe('7ff7');
    expect(readEntrySlug('swiggy')).toBeNull();
  });
});
