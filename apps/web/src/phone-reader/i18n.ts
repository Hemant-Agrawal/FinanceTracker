import type { Texts } from '@/lib/i18n';
import all from 'virtual:reader-texts';

// Stands in for lib/i18n.ts in what the mobile app runs. That one waits for a file with every text of the website.

declare global {
  interface Window {
    /** Set by the app before this runs. */
    readerLanguage?: string;
  }
}

const texts: Texts = all[window.readerLanguage ?? 'en'] ?? {};

export const t = (text: string, values: Record<string, unknown> = {}): string =>
  (texts[text] ?? text.replace(/\|\w+$/, '')).replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? ''));

/** For messages that were not written with `t`. */
export const translated = (message: string): string => texts[message] ?? message;
