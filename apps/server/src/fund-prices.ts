import type { Day, Price } from '@financetracker/contract';
import { eq, ne } from 'drizzle-orm';
import { readFeatures } from '@/core/features';
import { parseDate } from '@/core/statement';
import type { Database } from '@/db/client';
import { fundPrice, holding, serverSetting } from '@/db/schema';

const SOURCE = 'https://portal.amfiindia.com/spages/NAVAll.txt';
const CHECKED = 'fund_prices_checked';
/** A little under a day, so the check does not move later every day. */
const WAIT_MS = 20 * 60 * 60_000;

export type LoadPrices = () => Promise<string>;

export const loadFromAmfi: LoadPrices = async () => {
  const response = await fetch(SOURCE, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`AMFI answered with status ${response.status}`);
  return response.text();
};

export interface ListedPrice {
  isin: string;
  date: Day;
  price: Price;
}

/** Reads AMFI's list. Columns are found by name, because their number has changed before. */
export function parsePrices(text: string, wanted: Set<string>): ListedPrice[] {
  const lines = text.split(/\r?\n/);
  const header = lines.find(line => /net asset value/i.test(line))?.split(';') ?? [];
  const priceColumn = header.findIndex(name => /net asset value/i.test(name));
  const dateColumn = header.findIndex(name => /^\s*date/i.test(name));
  if (priceColumn === -1 || dateColumn === -1) throw new Error('The price list has a new layout');
  return lines.flatMap(line => {
    const cells = line.split(';').map(cell => cell.trim());
    // A fund can have two ISINs, one for payout and one for reinvestment.
    const isins = cells.slice(0, priceColumn).filter(cell => wanted.has(cell));
    const date = parseDate(cells[dateColumn] ?? '', 'dmy');
    const price = Math.round(Number(cells[priceColumn]) * 10_000);
    // Closed funds are listed with a price of zero.
    if (!date || !(price > 0) || !Number.isSafeInteger(price)) return [];
    return isins.map(isin => ({ isin, date, price }));
  });
}

/**
 * Downloads the list at most once a day, and keeps only prices of funds that someone on this server holds. Does nothing
 * until an admin turns it on.
 */
export async function updatePrices(db: Database, load: LoadPrices = loadFromAmfi, now = new Date()): Promise<void> {
  if (!(await readFeatures(db)).fund_prices) return;
  const [checked] = await db.select().from(serverSetting).where(eq(serverSetting.key, CHECKED));
  if (checked && now.getTime() - checked.updatedAt.getTime() < WAIT_MS) return;
  const held = await db.selectDistinct({ isin: holding.isin }).from(holding).where(ne(holding.isin, ''));
  if (held.length === 0) return;
  const prices = parsePrices(await load(), new Set(held.map(item => item.isin)));
  if (prices.length > 0) await db.insert(fundPrice).values(prices).onConflictDoNothing();
  await db
    .insert(serverSetting)
    .values({ key: CHECKED, value: true, updatedAt: now })
    .onConflictDoUpdate({ target: serverSetting.key, set: { updatedAt: now } });
}
