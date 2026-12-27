import type { Day, Rate } from '@financetracker/contract';
import { eq } from 'drizzle-orm';
import { CURRENCIES } from '@/core/currency';
import { readFeatures } from '@/core/features';
import type { Database } from '@/db/client';
import { exchangeRate, serverSetting } from '@/db/schema';

const SOURCE = 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml';
const CHECKED = 'exchange_rates_checked';
/** A little under a day, so the check does not move later every day. */
const WAIT_MS = 20 * 60 * 60_000;

export type LoadRates = () => Promise<string>;

export const loadFromEcb: LoadRates = async () => {
  const response = await fetch(SOURCE, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`The European Central Bank answered with status ${response.status}`);
  return response.text();
};

/** The list says what one euro is worth in each currency. This turns it around, into rupees for one unit. */
export function parseRates(text: string): { currency: string; date: Day; rate: Rate }[] {
  const date = /time=['"](\d{4}-\d{2}-\d{2})['"]/.exec(text)?.[1];
  const perEuro = new Map([['EUR', 1]]);
  for (const [, currency, value] of text.matchAll(/currency=['"]([A-Z]{3})['"]\s+rate=['"]([\d.]+)['"]/g)) {
    perEuro.set(currency!, Number(value));
  }
  const rupees = perEuro.get('INR');
  if (!date || !rupees) throw new Error('The list of exchange rates has a new layout');
  return CURRENCIES.flatMap(currency => {
    const rate = Math.round((rupees / (perEuro.get(currency) ?? 0)) * 1_000_000);
    return Number.isSafeInteger(rate) && rate > 0 ? [{ currency, date, rate }] : [];
  });
}

/** Downloads the list at most once a day. Does nothing until an admin turns it on. */
export async function updateRates(db: Database, load: LoadRates = loadFromEcb, now = new Date()): Promise<void> {
  if (!(await readFeatures(db)).exchange_rates) return;
  const [checked] = await db.select().from(serverSetting).where(eq(serverSetting.key, CHECKED));
  if (checked && now.getTime() - checked.updatedAt.getTime() < WAIT_MS) return;
  await db
    .insert(exchangeRate)
    .values(parseRates(await load()))
    .onConflictDoNothing();
  await db
    .insert(serverSetting)
    .values({ key: CHECKED, value: true, updatedAt: now })
    .onConflictDoUpdate({ target: serverSetting.key, set: { updatedAt: now } });
}
