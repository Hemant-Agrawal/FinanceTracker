import { createHash } from 'node:crypto';
import type { Broker } from '@richebutler/contract';
import { z } from 'zod';
import { brokerProblem, unreadable, type AskBroker, type BrokerKeys, type ListedShare } from '@/core/brokers';
import { CoreError } from '@/core/errors';
import { parseCsv } from '@/core/statement';

// The only place that talks to brokers. Each has a fixed address, is only read from, and only gets the person's own key.
// Errors never hold what a broker said. Fields as documented by them in December 2026:
// https://kite.trade/docs/connect/v3, https://upstox.com/developer/api-documentation, https://groww.in/trade-api/docs
// and https://api-docs.indstocks.com

const PATIENCE_MS = 20_000;
/** INDmoney's list of all shares is the largest answer. */
const MAX_ANSWER = 30_000_000;

type Fetch = typeof fetch;
type Shares = (get: Ask, keys: BrokerKeys | null, pass: string | null, returnTo: string) => Promise<ListedShare[]>;
type Ask = (url: string, init?: RequestInit) => Promise<string>;

const amount = z.number().nullish();
const count = z.number().nullish();
const sum = (...parts: (number | null | undefined)[]) => parts.reduce<number>((total, part) => total + (part ?? 0), 0);
/** Brokers send zero for a price they do not know. */
const known = (value: number | null | undefined) => (value && value > 0 ? value : null);
const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');
const form = (fields: Record<string, string>): RequestInit => ({
  method: 'POST',
  body: new URLSearchParams(fields),
});
const json = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) });

const kiteLogin = z.object({ data: z.object({ access_token: z.string().min(1) }) });
const kiteList = z.object({
  data: z.array(
    z.object({
      tradingsymbol: z.string(),
      isin: z.string().nullish(),
      quantity: count,
      t1_quantity: count,
      used_quantity: count,
      collateral_quantity: count,
      average_price: amount,
      last_price: amount,
      close_price: amount,
    })
  ),
});

const zerodha: Shares = async (ask, keys, pass) => {
  const { key, secret } = keys!;
  const version = { 'x-kite-version': '3' };
  const login = kiteLogin.parse(
    JSON.parse(
      await ask('https://api.kite.trade/session/token', {
        ...form({ api_key: key, request_token: pass!, checksum: sha256(key + pass! + secret) }),
        headers: version,
      })
    )
  );
  const token = login.data.access_token;
  const headers = { ...version, authorization: `token ${key}:${token}` };
  try {
    const { data } = kiteList.parse(JSON.parse(await ask('https://api.kite.trade/portfolio/holdings', { headers })));
    return data.map(item => ({
      isin: item.isin ?? null,
      symbol: item.tradingsymbol,
      // Shares that were bought yesterday, pledged, or sold today are taken out of `quantity`. Those bought with borrowed
      // money (MTF) have numbers of their own, and stay out.
      quantity: sum(item.quantity, item.t1_quantity, item.used_quantity, item.collateral_quantity),
      averagePrice: known(item.average_price),
      price: known(item.last_price) ?? known(item.close_price),
    }));
  } finally {
    // The token could also trade, so it ends here instead of tomorrow morning.
    const query = new URLSearchParams({ api_key: key, access_token: token });
    await ask(`https://api.kite.trade/session/token?${query}`, { method: 'DELETE', headers: version }).catch(() => {});
  }
};

const upstoxLogin = z.object({ access_token: z.string().min(1) });
const upstoxList = z.object({
  data: z.array(
    z.object({
      isin: z.string().nullish(),
      tradingsymbol: z.string().nullish(),
      trading_symbol: z.string().nullish(),
      quantity: count,
      average_price: amount,
      last_price: amount,
      close_price: amount,
    })
  ),
});

const upstox: Shares = async (ask, keys, pass, returnTo) => {
  const { key, secret } = keys!;
  const fields = { code: pass!, client_id: key, client_secret: secret, redirect_uri: returnTo };
  const { access_token: token } = upstoxLogin.parse(
    JSON.parse(
      await ask(
        'https://api.upstox.com/v2/login/authorization/token',
        form({ ...fields, grant_type: 'authorization_code' })
      )
    )
  );
  const headers = { authorization: `Bearer ${token}` };
  const { data } = upstoxList.parse(
    JSON.parse(await ask('https://api.upstox.com/v2/portfolio/long-term-holdings', { headers }))
  );
  return data.map(item => ({
    isin: item.isin ?? null,
    symbol: item.trading_symbol ?? item.tradingsymbol ?? '',
    // Documented as the total.
    quantity: sum(item.quantity),
    averagePrice: known(item.average_price),
    price: known(item.last_price) ?? known(item.close_price),
  }));
};

const growwLogin = z.object({ token: z.string().min(1) });
const growwList = z.object({
  payload: z.object({
    holdings: z.array(
      z.object({
        isin: z.string().nullish(),
        trading_symbol: z.string(),
        quantity: count,
        average_price: amount,
        pledge_quantity: count,
        demat_locked_quantity: count,
        groww_locked_quantity: count,
        repledge_quantity: count,
        t1_quantity: count,
        demat_free_quantity: count,
      })
    ),
  }),
});
const growwPrices = z.object({ payload: z.record(z.string(), z.number().nullable()) });
const GROWW_AT_ONCE = 50;

const groww: Shares = async (ask, keys) => {
  const { key, secret } = keys!;
  const timestamp = Math.floor(Date.now() / 1000);
  const version = { 'x-api-version': '1.0', 'content-type': 'application/json' };
  const login = await ask('https://api.groww.in/v1/token/api/access', {
    ...json({ key_type: 'approval', checksum: sha256(`${secret}${timestamp}`), timestamp }),
    headers: { ...version, authorization: `Bearer ${key}` },
  });
  const headers = { ...version, authorization: `Bearer ${growwLogin.parse(JSON.parse(login)).token}` };
  const { holdings } = growwList.parse(
    JSON.parse(await ask('https://api.groww.in/v1/holdings/user', { headers }))
  ).payload;

  const prices = new Map<string, number>();
  for (const exchange of ['NSE', 'BSE']) {
    const missing = holdings.map(item => item.trading_symbol).filter(symbol => !prices.has(symbol));
    for (let at = 0; at < missing.length; at += GROWW_AT_ONCE) {
      const names = missing.slice(at, at + GROWW_AT_ONCE).map(symbol => `${exchange}_${symbol}`);
      const query = new URLSearchParams({ segment: 'CASH', exchange_symbols: names.join(',') });
      // Without prices, the number of shares is still worth having.
      const found = await ask(`https://api.groww.in/v1/live-data/ltp?${query}`, { headers })
        .then(text => growwPrices.parse(JSON.parse(text)).payload)
        .catch(() => ({}));
      for (const [name, price] of Object.entries(found)) {
        if (known(price)) prices.set(name.slice(exchange.length + 1), price!);
      }
    }
  }
  return holdings.map(item => {
    const settled = sum(
      item.demat_free_quantity,
      item.demat_locked_quantity,
      item.groww_locked_quantity,
      item.pledge_quantity,
      item.repledge_quantity
    );
    const quantity = sum(item.quantity);
    return {
      isin: item.isin ?? null,
      symbol: item.trading_symbol,
      // Groww does not say whether shares bought yesterday are part of `quantity`. Its other numbers do: when they make up
      // all of it without those, they come on top, as in the example Groww gives.
      quantity: Math.abs(settled - quantity) < 0.0001 ? quantity + sum(item.t1_quantity) : quantity,
      averagePrice: known(item.average_price),
      price: prices.get(item.trading_symbol) ?? null,
    };
  });
};

const indList = z.object({
  data: z
    .array(z.object({ isin: z.string().nullish(), symbol: z.string(), total_qty: count, avg_price: amount }))
    .nullable(),
});
const indPrices = z.object({ data: z.record(z.string(), z.object({ live_price: amount })) });

/** What INDmoney calls each share when asked for a price, by ISIN. The National Stock Exchange comes first. */
function indCodes(csv: string, wanted: Set<string>): Map<string, string> {
  // The list has every share there is, so only the lines that matter are taken apart.
  const [first = '', ...rest] = csv.split(/\r?\n/);
  const isWanted = (line: string) => line.split(',').some(cell => wanted.has(cell.replace(/"/g, '').trim()));
  const [header, ...lines] = parseCsv([first, ...rest.filter(isWanted)].join('\n'));
  const at = (name: string) => header?.findIndex(cell => cell.trim() === name) ?? -1;
  const [exchange, segment, id, isin] = [at('EXCH'), at('SEGMENT'), at('SECURITY_ID'), at('ISIN')];
  const codes = new Map<string, string>();
  if ([exchange, segment, id, isin].includes(-1)) return codes;
  for (const line of lines) {
    const name = line[isin]?.trim() ?? '';
    if (!wanted.has(name) || line[segment]?.trim() !== 'E') continue;
    if (line[exchange]?.trim() === 'NSE' || !codes.has(name)) codes.set(name, `${line[exchange]}_${line[id]}`);
  }
  return codes;
}

const indmoney: Shares = async (ask, _, pass) => {
  const headers = { authorization: pass! };
  const base = 'https://api.indstocks.com';
  const { data } = indList.parse(JSON.parse(await ask(`${base}/portfolio/holdings`, { headers })));
  const holdings = data ?? [];
  const prices = new Map<string, number>();
  try {
    const wanted = new Set(holdings.flatMap(item => item.isin ?? []));
    const codes = indCodes(await ask(`${base}/market/instruments?source=equity`, { headers }), wanted);
    const query = new URLSearchParams({ 'scrip-codes': [...codes.values()].slice(0, 1000).join(',') });
    const found = indPrices.parse(JSON.parse(await ask(`${base}/market/quotes/ltp?${query}`, { headers }))).data;
    for (const [isin, code] of codes) {
      const price = known(found[code]?.live_price);
      if (price) prices.set(isin, price);
    }
  } catch {
    // Without prices, the number of shares is still worth having.
  }
  return holdings.map(item => ({
    isin: item.isin ?? null,
    symbol: item.symbol,
    quantity: sum(item.total_qty),
    averagePrice: known(item.avg_price),
    price: (item.isin && prices.get(item.isin)) || null,
  }));
};

const READERS: Record<Broker, Shares> = { zerodha, upstox, groww, indmoney };

async function readLimited(response: Response): Promise<string> {
  const parts: Uint8Array[] = [];
  let size = 0;
  for await (const part of response.body ?? []) {
    size += part.length;
    if (size > MAX_ANSWER) throw new Error('The answer is too large');
    parts.push(part);
  }
  return Buffer.concat(parts).toString('utf8');
}

/** `send` is replaced in tests. */
export const createAskBroker =
  (send: Fetch = fetch): AskBroker =>
  async ({ broker, keys, pass, returnTo }) => {
    const ask: Ask = async (url, init = {}) => {
      let response: Response;
      let text: string;
      try {
        response = await send(url, {
          ...init,
          // Keys only go to the address they are for.
          redirect: 'error',
          signal: AbortSignal.timeout(PATIENCE_MS),
          headers: { accept: 'application/json', ...(init.headers as Record<string, string>) },
        });
        text = await readLimited(response);
      } catch {
        throw brokerProblem(broker, undefined);
      }
      if (!response.ok) throw brokerProblem(broker, response.status);
      return text;
    };
    try {
      return await READERS[broker](ask, keys, pass, returnTo);
    } catch (error) {
      if (error instanceof CoreError) throw error;
      throw unreadable(broker);
    }
  };

export const askBroker = createAskBroker();
