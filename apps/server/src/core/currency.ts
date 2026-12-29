import type { Currency, Day, ForeignAmount, Minor, Paise, Rate } from '@richebutler/contract';
import { and, desc, eq, inArray, lte } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { CoreError } from '@/core/errors';
import { requireRole } from '@/core/spaces';
import type { Database, Queryable } from '@/db/client';
import { exchangeRate, ledgerAccount } from '@/db/schema';
import { refuseFuture } from '@/core/day';
import { pictureOf } from '@/core/picture';

// Everything is added up in rupees. An account in another currency also keeps its own amounts, and its balance is
// turned into rupees with its newest rate: the last one typed by hand or the daily one, whichever is newer.

export const RUPEE = 'INR';

/** Where people from India mostly travel, work and shop. */
export const CURRENCIES = [
  'USD',
  'EUR',
  'GBP',
  'AED',
  'SGD',
  'AUD',
  'BHD',
  'CAD',
  'CHF',
  'CNY',
  'HKD',
  'IDR',
  'JPY',
  'KRW',
  'KWD',
  'LKR',
  'MYR',
  'NPR',
  'NZD',
  'OMR',
  'QAR',
  'SAR',
  'SEK',
  'THB',
  'VND',
  'ZAR',
] as const;

/** Written down here, because `Intl` differs between versions, and that would make an amount 100 times larger. */
const DECIMALS: Record<string, number> = { JPY: 0, KRW: 0, VND: 0, BHD: 3, KWD: 3, OMR: 3 };
export const decimalsOf = (currency: string): number => DECIMALS[currency] ?? 2;

export const foreignAmount = (currency: string, amount: Minor): ForeignAmount => ({
  currency,
  decimals: decimalsOf(currency),
  amount,
});

export const currencyName = (currency: string): string =>
  new Intl.DisplayNames('en-IN', { type: 'currency' }).of(currency) ?? currency;

/** Turns an amount into rupees, rounded to the nearest paisa. Whole numbers only, so nothing is lost on the way. */
export function convert(amount: Minor, currency: string, rate: Rate): Paise {
  const divisor = 10n ** BigInt(decimalsOf(currency) + 4);
  const size = (BigInt(Math.abs(amount)) * BigInt(rate) + divisor / 2n) / divisor;
  return amount < 0 ? 0 - Number(size) : Number(size);
}

/** What an amount is booked as. Never zero, because a transaction always moves something. */
export function worthOf(amount: Minor, currency: string, rate: Rate): Paise {
  return Math.sign(amount) * Math.max(1, Math.abs(convert(amount, currency, rate)));
}

interface KnownRate {
  rate: Rate;
  date: Day;
  byHand: boolean;
}

/** The newest rate of each account in another currency. No permission check: callers pass accounts they checked. */
export async function ratesFor(db: Queryable, accountIds: string[]): Promise<Map<string, KnownRate>> {
  if (accountIds.length === 0) return new Map();
  const accounts = await db.select().from(ledgerAccount).where(inArray(ledgerAccount.id, accountIds));
  const daily = await newestDaily(db);
  return new Map(
    accounts.map(({ id, currency, rate, rateDate }) => {
      const typed = { rate: rate!, date: rateDate!, byHand: true };
      const listed = daily.get(currency);
      return [id, listed && listed.date > typed.date ? { ...listed, byHand: false } : typed];
    })
  );
}

async function newestDaily(db: Queryable): Promise<Map<string, { rate: Rate; date: Day }>> {
  const rows = await db
    .selectDistinctOn([exchangeRate.currency])
    .from(exchangeRate)
    .orderBy(exchangeRate.currency, desc(exchangeRate.date));
  return new Map(rows.map(({ currency, ...row }) => [currency, row]));
}

/** The rate that was known on a day. Before the first known one, the one typed for the account. */
export async function rateOn(db: Queryable, accountId: string, day: Day): Promise<Rate> {
  const [account] = await db.select().from(ledgerAccount).where(eq(ledgerAccount.id, accountId));
  const { currency, rate, rateDate } = account!;
  const [listed] = await db
    .select()
    .from(exchangeRate)
    .where(and(eq(exchangeRate.currency, currency), lte(exchangeRate.date, day)))
    .orderBy(desc(exchangeRate.date))
    .limit(1);
  return listed && (rateDate! > day || listed.date > rateDate!) ? listed.rate : rate!;
}

export async function listCurrencies(db: Queryable): Promise<Currency[]> {
  const daily = await newestDaily(db);
  return CURRENCIES.map(code => ({ code, decimals: decimalsOf(code), daily: daily.get(code) ?? null }));
}

/** Sets what one unit is worth. Only today's value changes. Transactions keep what they were worth on their day. */
export async function setRate(
  db: Database,
  actor: Actor,
  accountId: string,
  input: { rate: Rate; date: Day }
): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    const missing = () => new CoreError('missing', 'Account not found.');
    const [found] = await tx.select().from(ledgerAccount).where(eq(ledgerAccount.id, accountId));
    if (!found) throw missing();
    await requireRole(tx, actor, found.spaceId, 'viewer').catch(() => {
      throw missing();
    });
    await requireRole(tx, actor, found.spaceId, 'editor');
    if (found.currency === RUPEE) throw new CoreError('invalid', 'This account is in rupees.');
    refuseFuture(input.date);
    const before = await pictureOf(tx, 'account', found.spaceId, accountId);
    await tx
      .update(ledgerAccount)
      .set({ rate: input.rate, rateDate: input.date })
      .where(eq(ledgerAccount.id, accountId));
    await audit(tx, actor, { action: 'account.rate', spaceId: found.spaceId, subjectId: accountId, before });
  });
}
