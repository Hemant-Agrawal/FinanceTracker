import type { Transaction } from '@richebutler/contract';
import { language, t } from '@/lib/i18n';

/** Two sides that no one named, because the server makes them itself. */
const FIXED: Record<string, string> = { 'Opening balance': t('Opening balance'), 'Another space': t('Another space') };
/** What a new space starts with. Saved in English, so rules, imports and assistants know them in every language. */
const CATEGORIES: Record<string, string> = {
  Bills: t('Bills|category'),
  'Eating out': t('Eating out|category'),
  Fuel: t('Fuel|category'),
  Fun: t('Fun|category'),
  Groceries: t('Groceries|category'),
  Health: t('Health|category'),
  Home: t('Home|category'),
  'Other spending': t('Other spending|category'),
  Shopping: t('Shopping|category'),
  Travel: t('Travel|category'),
  Interest: t('Interest|category'),
  'Other income': t('Other income|category'),
  Salary: t('Salary|category'),
};
const TITLES = Object.entries(CATEGORIES);

/** How a category is called on the screen. Names people chose themselves stay as they are. */
export const categoryTitle = (name: string) => (Object.hasOwn(CATEGORIES, name) ? CATEGORIES[name]! : name);

/** The way back, for a typed name. Otherwise there could be two categories that look the same. */
export function categoryName(title: string): string {
  const typed = title.trim().toLowerCase();
  return TITLES.find(([, shown]) => shown.toLowerCase() === typed)?.[0] ?? title.trim();
}

/** The ones whose title holds a text. The server only knows the English names, so a search tells it about these. */
export function categoriesWith(text: string): string[] {
  const typed = text.trim().toLowerCase();
  return typed ? TITLES.flatMap(([name, shown]) => (shown.toLowerCase().includes(typed) ? [name] : [])) : [];
}

/** Several in one text, such as the name of a special rate. */
export const categoryTitles = (names: string) => names.split(', ').map(categoryTitle).join(', ');
export const categoryNames = (titles: string) => titles.split(', ').map(categoryName).join(', ');

/** Lists come in the order of the English names. */
export const byTitle = (a: string, b: string) =>
  language === 'en' ? 0 : categoryTitle(a).localeCompare(categoryTitle(b), language);

/** What a splitting group owes someone has a place in the books, named after the group. It is no account of theirs. */
const PLACE = 'Splitting: ';

export const fixedName = (name: string) => (name.startsWith(PLACE) ? name.slice(PLACE.length) : (FIXED[name] ?? name));

/** Shared money sits in accounts nobody made by hand, so it gets words that say what happened. */
export function accountOf(row: Transaction): string {
  if (row.acrossSpaces && row.type === 'expense') return t('Paid by {addedByName}', { addedByName: row.addedByName });
  return row.split && row.type === 'expense' ? t('Your share') : fixedName(row.account);
}

export function categoryOf(row: Transaction): string {
  if (row.refundOf) return t('Refund, {category}', { category: categoryTitle(row.category) });
  if (row.parts)
    return t('{category} and {count} more', { category: categoryTitle(row.category), count: row.parts.length - 1 });
  if (row.type !== 'transfer') return categoryTitle(fixedName(row.category));
  if (row.family) return t('Paid for {family}', { family: row.family });
  // Only the side that left your own account. A payment you received reads as moved money.
  return row.split && row.category.startsWith(PLACE) ? t('Paid, then split') : fixedName(row.category);
}

/** The server names everyone's own space "Private". Any other name was chosen by a person. */
export const spaceTitle = (name: string) => (name === 'Private' ? t('Private') : name);
