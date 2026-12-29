import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';

const LANGUAGES = ['en', 'hi', 'de', 'es', 'fr'];

/** The language is read once, when the app starts. */
async function wordingIn(language: string) {
  vi.resetModules();
  vi.stubGlobal('localStorage', { getItem: () => language });
  return import('@/lib/wording');
}

function namesOfServer(): string[] {
  const code = readFileSync(new URL('../../../server/src/core/spaces.ts', import.meta.url), 'utf8');
  const lists = [...code.matchAll(/(?:EXPENSE|INCOME)_CATEGORIES = \[([^\]]*)\]/g)];
  return lists.flatMap(([, list = '']) => [...list.matchAll(/'([^']+)'/g)].map(match => match[1]!));
}

afterEach(() => vi.unstubAllGlobals());

describe('categories a space starts with', () => {
  it.each(LANGUAGES)('all have a name of their own in %s, that leads back to the saved one', async language => {
    const { categoryTitle, categoryName } = await wordingIn(language);
    const names = namesOfServer();
    expect(names).toHaveLength(13);
    const titles = names.map(categoryTitle);
    expect(new Set(titles).size).toBe(names.length);
    expect(titles.map(categoryName)).toEqual(names);
    if (language !== 'en') expect(titles.filter(title => names.includes(title) && title !== 'Shopping')).toEqual([]);
  });

  it('are found and saved by their English names', async () => {
    const wording = await wordingIn('de');
    expect(wording.categoriesWith('lebens')).toEqual(['Groceries']);
    expect(wording.categoriesWith(' ')).toEqual([]);
    expect(wording.categoryName(' lebensmittel ')).toBe('Groceries');
    expect(wording.categoryNames(wording.categoryTitles('Groceries, Fuel'))).toBe('Groceries, Fuel');
  });

  it('leave names people chose alone', async () => {
    const { categoryTitle, categoryName } = await wordingIn('de');
    expect(categoryTitle('Pets')).toBe('Pets');
    expect(categoryTitle('constructor')).toBe('constructor');
    expect(categoryName(' Haustiere ')).toBe('Haustiere');
  });
});
