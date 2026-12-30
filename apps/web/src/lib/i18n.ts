import { createElement, Fragment, type ReactNode } from 'react';

// English is written in the code and is also the key, so a text without a translation shows in English and never as a
// strange name. The language is known before anything else runs. That is why texts can stand anywhere, also outside of
// components, and why a change of language loads the app again.

/** Each in its own words, for someone who cannot read the one that is on. */
export const LANGUAGES = { en: 'English', hi: 'हिन्दी', de: 'Deutsch', es: 'Español', fr: 'Français' };
export type Language = keyof typeof LANGUAGES;
export type Texts = Record<string, string>;

const SAVED = 'language';

function savedLanguage(): Language {
  try {
    const saved = localStorage.getItem(SAVED);
    return saved && saved in LANGUAGES ? (saved as Language) : 'en';
  } catch {
    return 'en';
  }
}

export const language: Language = savedLanguage();
if (typeof document !== 'undefined') document.documentElement.lang = language;
const COUNTRY = 'country';
/** The country from the profile, remembered here because dates are written before the person is known. */
function savedCountry(): string {
  try {
    return /^[A-Z]{2}$/.exec(localStorage.getItem(COUNTRY) ?? '')?.[0] ?? '';
  } catch {
    return '';
  }
}

const HOME = { en: 'IN', hi: 'IN', de: 'DE', es: 'ES', fr: 'FR' }[language];
/** For dates. Always the digits 0 to 9, so amounts line up and can be typed as they are shown. */
export const LOCALE = `${language}-${savedCountry() || HOME}-u-ca-gregory-nu-latn`;
/** For numbers. Rupees are grouped and shortened in lakh and crore in every language, like the amounts everywhere else. */
export const NUMBERS = language === 'hi' ? LOCALE : 'en-IN';

const FILES: Record<Exclude<Language, 'en'>, () => Promise<{ default: Texts }>> = {
  hi: () => import('@/lib/texts/hi'),
  de: () => import('@/lib/texts/de'),
  es: () => import('@/lib/texts/es'),
  fr: () => import('@/lib/texts/fr'),
};

/** Waited for by every file that uses this one. If it cannot be loaded, the app is in English and still works. */
let texts: Texts =
  language === 'en'
    ? {}
    : await FILES[language]().then(
        file => file.default,
        () => ({})
      );
let patterns: { pattern: RegExp; names: string[]; text: string }[] | undefined;

export const setTexts = (next: Texts) => {
  texts = next;
  patterns = undefined;
};

export function changeLanguage(next: Language): void {
  localStorage.setItem(SAVED, next);
  location.reload();
}

/** Takes effect the next time the app loads. */
export function rememberCountry(country: string): void {
  try {
    localStorage.setItem(COUNTRY, country);
  } catch {
    // Storage can be blocked. Dates then look as they do in the home of the language.
  }
}

export function changeCountry(country: string): void {
  if (country === savedCountry()) return;
  rememberCountry(country);
  location.reload();
}

/** For a name in the middle of a sentence. German keeps its capitals there. */
export const lower = (text: string) => (language === 'de' ? text : text.toLowerCase());

const PLACE = /\{(\w+)\}/g;

type Plain = string | number | false | null | undefined;
const shown = (value: Plain) => (value === false || value == null ? '' : String(value));

/** What stands after a | only tells translators which meaning it is, as in "Saved|money". */
const textOf = (key: string) => texts[key] ?? key.replace(/\|\w+$/, '');

/** A text in the chosen language. `{name}` stands for a value, and a translation can put it anywhere. */
export function t(text: string, values?: Record<string, Plain>): string {
  const found = textOf(text);
  return values ? found.replace(PLACE, (_, name: string) => shown(values[name])) : found;
}

/** The same for texts with links, amounts or other parts of a page in them. */
export function rich(text: string, values: Record<string, ReactNode>): ReactNode {
  const parts = textOf(text).split(PLACE);
  // Every second part is the name of a value.
  return createElement(Fragment, null, ...parts.map((part, index) => (index % 2 ? values[part] : part)));
}

/** Texts that arrive ready made, such as messages from the server: found again by their shape. */
export function translated(message: string): string {
  if (texts[message]) return texts[message];
  patterns ??= Object.entries(texts)
    .filter(([key]) => key.includes('{'))
    .map(([key, text]) => {
      const names = [...key.matchAll(PLACE)].map(match => match[1]!);
      const source = key
        .split(/\{\w+\}/)
        .map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .join('(.+?)');
      return { pattern: new RegExp(`^${source}$`, 's'), names, text };
    })
    // The ones that say most come first, so that a short pattern does not swallow a longer one.
    .sort((a, b) => b.pattern.source.length - a.pattern.source.length);
  for (const { pattern, names, text } of patterns) {
    const match = pattern.exec(message);
    if (!match) continue;
    // What stands in a place can be a word of the server too, such as "owners and editors".
    const partOf = (name: string) => {
      const part = match[names.indexOf(name) + 1] ?? '';
      return (name === 'category' && texts[`${part}|category`]) || (texts[part] ?? part);
    };
    return text.replace(PLACE, (_, name: string) => partOf(name));
  }
  // Some messages are several sentences that were put together.
  const sentences = message.split(/(?<=[.?!]) (?=\S)/);
  return sentences.length > 1 ? sentences.map(translated).join(' ') : message;
}
