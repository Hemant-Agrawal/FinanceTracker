import { CoreError } from '@/core/errors';

// What a keyboard cannot type, but a copied text, a broken program or an attacker can send. The database refuses some of
// it with an error nobody understands, and the rest makes names that look empty, or that read differently than they are.
const HIDDEN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B\u2060\uFEFF\u202A-\u202E\u2066-\u2069]/g;
/** Something one can see. Joiners stay in a text, because Hindi and emojis need them, but alone they are nothing. */
const VISIBLE = /[^\p{C}\p{Z}\p{M}]/u;

const cleanString = (text: string): string => {
  const clean = text.replace(HIDDEN, '').toWellFormed();
  return VISIBLE.test(clean) ? clean : clean.replace(/[\u200C\u200D\p{M}]/gu, '');
};

/** Far deeper than anything the app sends. Without a limit, a request of a million brackets uses up the memory. */
const DEEPEST = 20;

/** Takes hidden characters out of every text in something that was sent. Passwords stay exactly as they were typed. */
export function cleaned<T>(value: T, depth = 0): T {
  if (typeof value === 'string') return cleanString(value) as T;
  if (value === null || typeof value !== 'object' || Buffer.isBuffer(value)) return value;
  if (depth === DEEPEST) throw new CoreError('invalid', 'This request could not be read. Load the page again.');
  if (Array.isArray(value)) return value.map(item => cleaned(item as unknown, depth + 1)) as T;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, key === 'password' ? item : cleaned(item as unknown, depth + 1)])
  ) as T;
}
