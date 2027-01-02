import type {
  Broker,
  BrokerConnection,
  BrokerHolding,
  BrokerReading,
  Day,
  DematPreview,
  InvestmentPlace,
  Paise,
  Price,
  Units,
} from '@richebutler/contract';
import { and, asc, eq } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { refuseFuture } from '@/core/day';
import { compareCount, countKeys, itemsOf, saveCount, type Count } from '@/core/demat-import';
import { CoreError } from '@/core/errors';
import { requireFeature } from '@/core/features';
import { lockAccount } from '@/core/holding-imports';
import { addDays } from '@/core/schedule';
import type { FieldCipher } from '@/core/secrets';
import { valueOf } from '@/core/units';
import type { Database, Queryable, Transaction } from '@/db/client';
import { newId } from '@/db/ids';
import { brokerConnection, ledgerAccount } from '@/db/schema';

// People read their own shares from their broker, with a key of their own. It only ever reads: nothing here can place an
// order. Every broker ends its access each night, as SEBI wants it, so nothing can run by itself. The person taps Update,
// lets the broker confirm it, looks at what would change, and saves it. A broker only counts what is held, like a demat
// statement, so it follows the same rules.

export const BROKER_NAMES: Record<Broker, string> = {
  zerodha: 'Zerodha',
  upstox: 'Upstox',
  groww: 'Groww',
  indmoney: 'INDmoney',
};

export interface BrokerKeys {
  key: string;
  secret: string;
}

export interface BrokerQuestion {
  broker: Broker;
  /** Empty where nothing is saved. */
  keys: BrokerKeys | null;
  /** The code from logging in at the broker, or a token the person copied there. */
  pass: string | null;
  /** Where the broker sends people back to. Some want to hear it again. */
  returnTo: string;
}

/** One line of a broker's list, as plain numbers. */
export interface ListedShare {
  isin: string | null;
  symbol: string;
  /** Everything that belongs to the person, also what is pledged or on its way into the demat account. */
  quantity: number;
  averagePrice: number | null;
  price: number | null;
}

/** Asks a broker what someone holds. Lives outside the core, see broker-apis.ts. */
export type AskBroker = (question: BrokerQuestion) => Promise<ListedShare[]>;

/** Ties encrypted keys to their row, see secrets.ts. */
export const brokerPlace = (id: string) => `broker_connection:${id}`;

const HOUR = 60 * 60_000;
/**
 * Brokers list what was held before today's trades, and move on early in the morning. So the list is about the day
 * before, and until 8 in the morning in India about the one before that.
 */
export const listedDay = (now: Date): Day =>
  addDays(new Date(now.getTime() + (5.5 - 8) * HOUR).toISOString().slice(0, 10), -1);

/** What went wrong at a broker, without anything it said, because that can name the person. */
export function brokerProblem(broker: Broker, status: number | undefined): CoreError {
  const name = BROKER_NAMES[broker];
  if (status === 429) return new CoreError('conflict', `${name} is asked too often right now. Try again in a minute.`);
  if (status !== undefined && status >= 400 && status < 500) {
    return broker === 'groww'
      ? new CoreError(
          'conflict',
          'Groww did not allow this. Approve the key on its page for API keys, which it wants every day, and check that your API subscription is active.'
        )
      : new CoreError('conflict', `${name} did not allow this. Log in there again, and check the key and the secret.`);
  }
  return new CoreError('conflict', `${name} cannot be reached right now. Try again later.`);
}

export const unreadable = (broker: Broker) =>
  new CoreError('conflict', `${BROKER_NAMES[broker]} answered in a way this app does not know. Nothing was changed.`);

async function own(db: Queryable, actor: Actor, id: string) {
  refuseAi(actor);
  await requireFeature(db, 'brokers');
  const [found] = await db
    .select()
    .from(brokerConnection)
    .where(and(eq(brokerConnection.id, id), eq(brokerConnection.ownerId, actor.userId)));
  if (!found) throw new CoreError('missing', 'This broker is not connected.');
  return found;
}
type Row = Awaited<ReturnType<typeof own>>;

const keysOf = (cipher: FieldCipher, { id, data }: Row): BrokerKeys | null =>
  data === null ? null : (JSON.parse(cipher.decrypt(data, brokerPlace(id))) as BrokerKeys);

export async function listBrokers(db: Queryable, actor: Actor): Promise<BrokerConnection[]> {
  refuseAi(actor);
  await requireFeature(db, 'brokers');
  const rows = await db
    .select({ item: brokerConnection, account: ledgerAccount.name })
    .from(brokerConnection)
    .innerJoin(ledgerAccount, eq(ledgerAccount.id, brokerConnection.accountId))
    .where(eq(brokerConnection.ownerId, actor.userId))
    .orderBy(asc(brokerConnection.createdAt), asc(brokerConnection.id));
  return rows.map(({ item, account }) => ({
    id: item.id,
    broker: item.broker,
    accountId: item.accountId,
    account,
    lastReadAt: item.lastReadAt?.toISOString() ?? null,
  }));
}

export async function connectBroker(
  db: Database,
  cipher: FieldCipher,
  actor: Actor,
  { broker, accountId, newAccount, ...keys }: { broker: Broker } & InvestmentPlace & Partial<BrokerKeys>
): Promise<{ id: string }> {
  await requireFeature(db, 'brokers');
  return db.transaction(async tx => {
    const account = await lockAccount(tx, actor, { accountId, newAccount }, 'stock');
    const id = newId();
    const { key, secret } = keys;
    if (broker !== 'indmoney' && !(key && secret)) throw new CoreError('invalid', 'Enter the key and the secret.');
    const data = key && secret ? cipher.encrypt(JSON.stringify({ key, secret }), brokerPlace(id)) : null;
    const added = await tx
      .insert(brokerConnection)
      .values({ id, ownerId: actor.userId, accountId: account.id, broker, data })
      .onConflictDoNothing()
      .returning({ id: brokerConnection.id });
    if (added.length === 0) {
      throw new CoreError('conflict', 'You already connected a broker to this account. Remove that one first.');
    }
    await audit(tx, actor, { action: 'broker.connect', subjectId: id, detail: { broker } });
    return { id };
  });
}

/** Forgets the key. What was read before stays. */
export async function disconnectBroker(db: Database, actor: Actor, id: string): Promise<void> {
  await db.transaction(async tx => {
    const { broker } = await own(tx, actor, id);
    await tx.delete(brokerConnection).where(eq(brokerConnection.id, id));
    await audit(tx, actor, { action: 'broker.disconnect', subjectId: id, detail: { broker } });
  });
}

/** Where the person logs in at the broker. It sends them back with a code that works once. */
export async function brokerLogin(
  db: Queryable,
  cipher: FieldCipher,
  actor: Actor,
  id: string,
  { state, returnTo }: { state: string; returnTo: string }
): Promise<{ url: string }> {
  const found = await own(db, actor, id);
  const keys = keysOf(cipher, found);
  if (keys && found.broker === 'zerodha') {
    const query = new URLSearchParams({ v: '3', api_key: keys.key, redirect_params: `state=${state}` });
    return { url: `https://kite.zerodha.com/connect/login?${query}` };
  }
  if (keys && found.broker === 'upstox') {
    const query = new URLSearchParams({
      response_type: 'code',
      client_id: keys.key,
      redirect_uri: returnTo,
      state,
    });
    return { url: `https://api.upstox.com/v2/login/authorization/dialog?${query}` };
  }
  throw new CoreError('invalid', 'This broker needs no login from here.');
}

const isIsin = (text: string | null): text is string => text !== null && /^IN[A-Z0-9]{9}\d$/.test(text);
/** A whole number of the smallest unit, or nothing when it is none that can be. */
const whole = (value: number, factor: number): number | null => {
  const result = Math.round(value * factor);
  return Number.isSafeInteger(result) && result > 0 ? result : null;
};

/** Checks each line and puts together what a broker lists twice, such as on both exchanges. */
export function readShares(shares: ListedShare[]): Omit<BrokerReading, 'date'> {
  const byIsin = new Map<string, BrokerHolding>();
  const leftOut: string[] = [];
  for (const { isin, symbol, quantity, averagePrice, price } of shares) {
    if (quantity === 0) continue;
    const units: Units | null = whole(quantity, 10_000);
    if (!isIsin(isin) || !symbol || units === null) {
      leftOut.push(symbol || isin || '?');
      continue;
    }
    const cost: Paise | null = averagePrice === null ? null : whole(averagePrice * quantity, 100);
    const latest: Price | null = price === null ? null : whole(price, 10_000);
    const twin = byIsin.get(isin);
    if (!twin) {
      byIsin.set(isin, { isin, symbol, units, cost, price: latest });
      continue;
    }
    twin.units += units;
    twin.cost = twin.cost === null || cost === null ? null : twin.cost + cost;
    twin.price ??= latest;
  }
  // The same one can be readable on one line and not on another. Then its number would be too small.
  const unsure = new Set(leftOut);
  const holdings = [...byIsin.values()].filter(item => !unsure.has(item.symbol));
  return { holdings, leftOut };
}

/** Asks the broker. Nothing is saved except when it was, and the token for it is forgotten. */
export async function readBroker(
  db: Database,
  cipher: FieldCipher,
  ask: AskBroker,
  actor: Actor,
  id: string,
  { pass, returnTo, now = new Date() }: { pass?: string; returnTo: string; now?: Date }
): Promise<BrokerReading> {
  const found = await own(db, actor, id);
  const keys = keysOf(cipher, found);
  if (!pass && found.broker !== 'groww') throw new CoreError('invalid', 'Log in at your broker first.');
  const reading = readShares(await ask({ broker: found.broker, keys, pass: pass ?? null, returnTo }));
  if (reading.holdings.length === 0) {
    // An empty answer would look as if everything had been sold.
    throw new CoreError('conflict', `${BROKER_NAMES[found.broker]} lists no shares. Nothing was changed.`);
  }
  await db.transaction(async tx => {
    await tx.update(brokerConnection).set({ lastReadAt: now }).where(eq(brokerConnection.id, id));
    await audit(tx, actor, { action: 'broker.read', subjectId: id, detail: { broker: found.broker } });
  });
  return { date: listedDay(now), ...reading };
}

const KEY = 'broker:';

/** Checks that this list may go into the account of the connection. */
async function open(tx: Transaction, actor: Actor, id: string, reading: BrokerReading) {
  const { broker, accountId } = await own(tx, actor, id);
  refuseFuture(reading.date);
  const account = await lockAccount(tx, actor, { accountId }, 'stock');
  // Shares at another broker would look as if they had been sold.
  const other = (await countKeys(tx, accountId, reading.date))
    .map(key => (key.startsWith(KEY) ? (key.split(':')[1] as Broker) : broker))
    .find(name => name !== broker);
  if (other) {
    throw new CoreError(
      'conflict',
      `This account already holds shares from ${BROKER_NAMES[other]}. Connect ${BROKER_NAMES[broker]} to another investment account.`
    );
  }
  const count: Count = {
    date: reading.date,
    // Prices are newer than the list of shares.
    pricedOn: addDays(reading.date, 1),
    holdings: reading.holdings.map(({ isin, symbol, units, cost, price }) => ({
      isin,
      symbol,
      name: symbol,
      units,
      price,
      cost,
      value: price === null ? 0 : valueOf(units, price),
    })),
    unread: reading.leftOut.map(symbol => ({ symbol, isin: symbol })),
  };
  return { broker, account, count };
}

/** Shows what a list would add or change. Nothing is saved. */
export async function previewBroker(
  db: Database,
  actor: Actor,
  id: string,
  reading: BrokerReading
): Promise<DematPreview> {
  return db.transaction(async tx => {
    const { account, count } = await open(tx, actor, id, reading);
    return { date: count.date, items: itemsOf(await compareCount(tx, account.id, count)) };
  });
}

export async function importBroker(
  db: Database,
  actor: Actor,
  id: string,
  reading: BrokerReading
): Promise<{ id: string; count: number }> {
  return db.transaction(async tx => {
    const { broker, account, count } = await open(tx, actor, id, reading);
    return saveCount(tx, actor, account, count, {
      action: 'broker.import',
      // Two updates on one day can both change something.
      key: importId => `${KEY}${broker}:${importId}`,
      added: 'At your broker',
      changed: 'Changed at your broker',
      late: 'Later sales here need more shares than your broker lists. Check those sales first.',
    });
  });
}
