import { describe, expect, it } from 'vitest';
import { newId } from '@/db/ids';

const timeOf = (id: string) => parseInt(id.slice(0, 8) + id.slice(9, 13), 16);

describe('ids', () => {
  it('are version 7 and carry the time they were made', () => {
    const at = Date.now() + 1000;
    const id = newId(at);
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(timeOf(id)).toBe(at);
  });

  it('stay in order and unique, also within one millisecond and when the clock goes back', () => {
    const now = Date.now() + 5000;
    const ids = [
      ...Array.from({ length: 10_000 }, () => newId(now)),
      ...Array.from({ length: 100 }, () => newId(now - 60_000)),
    ];
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(ids);
  });
});
