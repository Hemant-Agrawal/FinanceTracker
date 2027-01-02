import { createHash } from 'node:crypto';
import type { Broker, BrokerReading } from '@richebutler/contract';
import { beforeAll, describe, expect, it } from 'vitest';
import { codeCipher } from '@/auth';
import { createAskBroker } from '@/broker-apis';
import * as access from '@/core/access';
import type { Actor } from '@/core/actor';
import {
  brokerLogin,
  connectBroker,
  disconnectBroker,
  importBroker,
  listBrokers,
  listedDay,
  previewBroker,
  readBroker,
  readShares,
  type AskBroker,
} from '@/core/brokers';
import { importDemat } from '@/core/demat-import';
import { setFeature } from '@/core/features';
import { undoHoldingImport } from '@/core/holding-imports';
import { getPortfolio } from '@/core/holdings';
import { createAccount } from '@/core/ledger';
import { createFamilySpace } from '@/core/spaces';
import { changeSecret } from '@/core/secret-change';
import { FieldCipher } from '@/core/secrets';
import { addHandEntry, importTrades, previewTrades } from '@/core/stock-import';
import type { Database } from '@/db/client';
import { auditLog, brokerConnection } from '@/db/schema';
import { APP_URL, createAdmin, createDatabase, createMember, privateSpace, tokenOf } from './helpers';

const SECRET = 'test-secret-test-secret-test-secret';
const SHARE = 10_000;
const BANK = 'INE000X01AA1';
const TECH = 'INE000X01AC7';
const RETURN = 'http://localhost:3000/investments/brokers';
const KEYS = { key: 'my-key', secret: 'my-secret' };

describe('asking a broker', () => {
  /** Answers like the broker, and remembers what it was asked. */
  function standIn(answers: Record<string, unknown>) {
    const asked: { url: string; method: string; body: string; headers: Record<string, string> }[] = [];
    const send = (async (url: string, init: RequestInit = {}) => {
      const { method = 'GET', body } = init;
      const text = body instanceof URLSearchParams ? body.toString() : ((body as string | undefined) ?? '');
      asked.push({ url, method, body: text, headers: init.headers as Record<string, string> });
      const found = Object.entries(answers).find(([part]) => `${method} ${url}`.includes(part));
      if (!found) return new Response('{"message":"private words"}', { status: 400 });
      const [, answer] = found;
      if (answer instanceof Response) return answer.clone();
      return new Response(typeof answer === 'string' ? answer : JSON.stringify(answer));
    }) as typeof fetch;
    const ask = (broker: Broker, pass: string | null = 'code') =>
      createAskBroker(send)({ broker, keys: broker === 'indmoney' ? null : KEYS, pass, returnTo: RETURN });
    return { asked, ask };
  }

  it('reads Zerodha, counts pledged and unsettled shares, and ends the access', async () => {
    const { asked, ask } = standIn({
      'POST https://api.kite.trade/session/token': { data: { access_token: 'day' } },
      'GET https://api.kite.trade/portfolio/holdings': {
        data: [
          {
            tradingsymbol: 'DEMOBANK',
            isin: BANK,
            quantity: 10,
            t1_quantity: 4,
            used_quantity: 5,
            collateral_quantity: 20,
            average_price: 300.5,
            last_price: 0,
            close_price: 410.5,
          },
        ],
      },
      'DELETE https://api.kite.trade/session/token': { data: true },
    });
    expect(await ask('zerodha')).toEqual([
      { isin: BANK, symbol: 'DEMOBANK', quantity: 39, averagePrice: 300.5, price: 410.5 },
    ]);
    const checksum = createHash('sha256').update('my-keycodemy-secret').digest('hex');
    expect(asked[0]!.body).toBe(`api_key=my-key&request_token=code&checksum=${checksum}`);
    expect(asked[1]!.headers).toMatchObject({ authorization: 'token my-key:day', 'x-kite-version': '3' });
    expect(asked[2]).toMatchObject({ method: 'DELETE' });
    expect(asked.map(item => item.body + item.url).join()).not.toContain('my-secret');
  });

  it('reads Upstox', async () => {
    const { asked, ask } = standIn({
      '/login/authorization/token': { access_token: 'day' },
      '/portfolio/long-term-holdings': {
        data: [
          {
            isin: BANK,
            tradingsymbol: 'DEMOBANK',
            quantity: 36,
            t1_quantity: 1,
            average_price: null,
            last_price: 17.05,
          },
        ],
      },
    });
    expect(await ask('upstox')).toEqual([
      { isin: BANK, symbol: 'DEMOBANK', quantity: 36, averagePrice: null, price: 17.05 },
    ]);
    expect(Object.fromEntries(new URLSearchParams(asked[0]!.body))).toEqual({
      code: 'code',
      client_id: 'my-key',
      client_secret: 'my-secret',
      redirect_uri: RETURN,
      grant_type: 'authorization_code',
    });
    expect(asked[1]!.headers).toMatchObject({ authorization: 'Bearer day' });
  });

  it('reads Groww, and adds unsettled shares only where they are missing', async () => {
    const line = { isin: BANK, trading_symbol: 'DEMOBANK', average_price: 100, t1_quantity: 3 };
    const { asked, ask } = standIn({
      '/token/api/access': { token: 'day' },
      '/holdings/user': {
        status: 'SUCCESS',
        payload: {
          holdings: [
            { ...line, quantity: 10, demat_free_quantity: 8, pledge_quantity: 2 },
            { ...line, isin: TECH, trading_symbol: 'TRIALTECH', quantity: 10, demat_free_quantity: 7 },
          ],
        },
      },
      'ltp?segment=CASH&exchange_symbols=NSE_': { status: 'SUCCESS', payload: { NSE_DEMOBANK: 120.5 } },
      'ltp?segment=CASH&exchange_symbols=BSE_': { status: 'SUCCESS', payload: { BSE_TRIALTECH: 9 } },
    });
    expect(await ask('groww', null)).toEqual([
      { isin: BANK, symbol: 'DEMOBANK', quantity: 13, averagePrice: 100, price: 120.5 },
      { isin: TECH, symbol: 'TRIALTECH', quantity: 10, averagePrice: 100, price: 9 },
    ]);
    const { checksum, timestamp, key_type } = JSON.parse(asked[0]!.body);
    expect(key_type).toBe('approval');
    expect(checksum).toBe(createHash('sha256').update(`my-secret${timestamp}`).digest('hex'));
  });

  it('reads INDmoney, and finds prices by ISIN', async () => {
    const answers = {
      '/portfolio/holdings': {
        status: 'success',
        data: [
          { security_id: '1', symbol: 'DEMOBANK', isin: BANK, total_qty: 7, avg_price: 217.3 },
          { security_id: '2', symbol: 'TRIALTECH', isin: TECH, total_qty: 1, avg_price: 0 },
        ],
      },
      '/market/instruments': [
        'EXCH,SEGMENT,SECURITY_ID,SYMBOL_NAME,ISIN',
        `BSE,E,500,DEMOBANK,${BANK}`,
        `NSE,E,18520,DEMOBANK,${BANK}`,
        'NSE,E,99,OTHER,INE000X01AZ9',
      ].join('\n'),
      '/market/quotes/ltp?scrip-codes=NSE_18520': { data: { NSE_18520: { live_price: 220 } } },
    };
    expect(await standIn(answers).ask('indmoney', 'pasted')).toEqual([
      { isin: BANK, symbol: 'DEMOBANK', quantity: 7, averagePrice: 217.3, price: 220 },
      { isin: TECH, symbol: 'TRIALTECH', quantity: 1, averagePrice: null, price: null },
    ]);
    // Prices are nice to have.
    const { '/portfolio/holdings': only } = answers;
    expect((await standIn({ '/portfolio/holdings': only }).ask('indmoney', 'pasted'))[0]).toMatchObject({
      quantity: 7,
      price: null,
    });
  });

  it('says what to do, and never repeats what the broker said', async () => {
    const status = (code: number) => ({ '': new Response('private words', { status: code }) });
    await expect(standIn(status(403)).ask('zerodha')).rejects.toThrow(/^Zerodha did not allow this/);
    await expect(standIn(status(401)).ask('groww')).rejects.toThrow(/Approve the key/);
    await expect(standIn(status(429)).ask('upstox')).rejects.toThrow(/too often/);
    await expect(standIn(status(500)).ask('indmoney')).rejects.toThrow(/cannot be reached/);
    await expect(standIn({ '': 'private words' }).ask('upstox')).rejects.toThrow(/does not know/);
  });
});

describe('reading a list', () => {
  const line = { isin: BANK, symbol: 'DEMOBANK', quantity: 2, averagePrice: 100, price: 120 };

  it('adds up the same share, and names what it cannot read', () => {
    expect(
      readShares([line, { ...line, quantity: 1, averagePrice: 130 }, { ...line, isin: null, symbol: 'ODD' }])
    ).toEqual({
      holdings: [{ isin: BANK, symbol: 'DEMOBANK', units: 3 * SHARE, cost: 330_00, price: 120 * SHARE }],
      leftOut: ['ODD'],
    });
    // One of two lines would be a number that is too small.
    expect(readShares([line, { ...line, quantity: -1 }])).toEqual({ holdings: [], leftOut: ['DEMOBANK'] });
    expect(readShares([{ ...line, quantity: 0 }])).toEqual({ holdings: [], leftOut: [] });
  });

  it('is about the day before, in India', () => {
    expect(listedDay(new Date('2026-12-30T10:00:00Z'))).toBe('2026-12-29');
    // 1:30 on the 31st. The broker has not moved on yet.
    expect(listedDay(new Date('2026-12-30T20:00:00Z'))).toBe('2026-12-29');
    expect(listedDay(new Date('2026-12-31T03:00:00Z'))).toBe('2026-12-30');
  });
});

describe('a connected broker', () => {
  const cipher = new FieldCipher(SECRET);
  let db: Database;
  let admin: Actor;
  beforeAll(async () => {
    ({ db } = await createDatabase());
    admin = await createAdmin(db);
  });

  async function person(name: string, broker: Broker = 'zerodha') {
    const actor = await createMember(db, admin, name);
    const spaceId = await privateSpace(db, actor);
    const open = (title: string) =>
      createAccount(db, actor, {
        spaceId,
        name: title,
        kind: 'investment',
        holder: null,
        openingBalance: 0,
        date: '2025-01-01',
      });
    const accountId = await open('Demat');
    const keys = broker === 'indmoney' ? {} : KEYS;
    const { id } = await connectBroker(db, cipher, actor, { broker, accountId, ...keys });
    const stock = async (isin: string) =>
      (await getPortfolio(db, actor, 'all')).holdings.find(item => item.isin === isin);
    return { actor, open, accountId, id, stock };
  }
  const list = (date: string, bank: number, tech = 3): BrokerReading => ({
    date,
    holdings: [
      { isin: BANK, symbol: 'DEMOBANK', units: bank * SHARE, cost: bank * 300_00, price: 410_5000 },
      ...(tech ? [{ isin: TECH, symbol: 'TRIALTECH', units: tech * SHARE, cost: null, price: null }] : []),
    ],
    leftOut: [],
  });

  it('keeps the key encrypted, and shows it to nobody', async () => {
    const { actor, id } = await person('asha');
    const [row] = await db.select().from(brokerConnection);
    expect(JSON.stringify(row)).not.toMatch(/my-key|my-secret/);
    expect(JSON.stringify(await listBrokers(db, actor))).not.toMatch(/my-key|my-secret|v1\./);
    expect(JSON.stringify(await db.select().from(auditLog))).not.toMatch(/my-key|my-secret/);
    const { url } = await brokerLogin(db, cipher, actor, id, { state: 's', returnTo: RETURN });
    expect(url).toBe('https://kite.zerodha.com/connect/login?v=3&api_key=my-key&redirect_params=state%3Ds');
  });

  it('names the broker of an investment only to the person who connected it', async () => {
    const { actor } = await person('uma');
    const { actor: other } = await person('veer');
    const family = await createFamilySpace(db, actor, 'Family');
    const invite = await access.createInvite(db, actor, APP_URL, { spaceId: family.id, role: 'viewer' });
    await access.acceptInvite(db, other, tokenOf(invite.url));
    const newAccount = { spaceId: family.id, name: 'Shared', holder: null };
    const { id } = await connectBroker(db, cipher, actor, { broker: 'indmoney', newAccount });
    await importBroker(db, actor, id, list('2026-12-01', 50));
    const seenBy = async (who: Actor) =>
      (await getPortfolio(db, who, 'all')).holdings.map(item => [item.account, item.broker]);
    expect(await seenBy(actor)).toEqual(Array(2).fill(['Shared', 'indmoney']));
    expect(await seenBy(other)).toEqual(Array(2).fill(['Shared', null]));
  });

  it('makes an account for its shares when none is given', async () => {
    const { actor } = await person('tara');
    const spaceId = await privateSpace(db, actor);
    const newAccount = { spaceId, name: 'INDmoney', holder: null };
    await connectBroker(db, cipher, actor, { broker: 'indmoney', newAccount });
    expect((await listBrokers(db, actor)).map(item => item.account)).toEqual(['Demat', 'INDmoney']);
  });

  it('asks with the saved key, and saves nothing by itself', async () => {
    const { actor, id, stock } = await person('bina');
    const asked: unknown[] = [];
    const ask: AskBroker = async question => {
      asked.push(question);
      return [{ isin: BANK, symbol: 'DEMOBANK', quantity: 2, averagePrice: 100, price: 120 }];
    };
    await expect(readBroker(db, cipher, ask, actor, id, { returnTo: RETURN })).rejects.toThrow('Log in at your broker');
    const now = new Date('2026-12-30T10:00:00Z');
    const reading = await readBroker(db, cipher, ask, actor, id, { pass: 'code', returnTo: RETURN, now });
    expect(asked).toEqual([{ broker: 'zerodha', keys: KEYS, pass: 'code', returnTo: RETURN }]);
    expect(reading).toMatchObject({ date: '2026-12-29', holdings: [{ units: 2 * SHARE, cost: 200_00 }] });
    expect(await stock(BANK)).toBeUndefined();
    expect((await listBrokers(db, actor))[0]!.lastReadAt).toBe(now.toISOString());
    // Otherwise a hiccup at the broker would look as if everything had been sold.
    const nothing = readBroker(db, cipher, async () => [], actor, id, { pass: 'code', returnTo: RETURN });
    await expect(nothing).rejects.toThrow('lists no shares');
  });

  it('follows the next list, knows what was paid, and can be undone', async () => {
    const { actor, id, stock, accountId } = await person('chitra');
    expect((await previewBroker(db, actor, id, list('2026-12-01', 50))).items.map(item => item.status)).toEqual([
      'new',
      'new',
    ]);
    expect((await importBroker(db, actor, id, list('2026-12-01', 50))).count).toBe(2);
    expect(await stock(BANK)).toMatchObject({
      units: 50 * SHARE,
      value: 20_525_00,
      priceDate: '2026-12-02',
      invested: 15_000_00,
      gain: 5_525_00,
      yearlyReturn: null,
    });
    expect(await stock(TECH)).toMatchObject({ units: 3 * SHARE, value: 0, invested: null });
    expect((await importBroker(db, actor, id, list('2026-12-01', 50))).count).toBe(0);
    // Twice on one day, with another number.
    await importBroker(db, actor, id, list('2026-12-01', 51));
    const last = await importBroker(db, actor, id, list('2026-12-02', 60, 0));
    expect(await stock(BANK)).toMatchObject({ units: 60 * SHARE, invested: 18_000_00 });
    expect(await stock(TECH)).toMatchObject({ units: 0 });
    await undoHoldingImport(db, actor, last.id);
    expect(await stock(BANK)).toMatchObject({ units: 51 * SHARE, invested: 15_300_00 });
    expect(await stock(TECH)).toMatchObject({ units: 3 * SHARE });
    // What the broker said about the cost no longer fits.
    const { id: holdingId } = (await stock(BANK))!;
    await addHandEntry(db, actor, { holdingId }, { type: 'buy', date: '2026-12-10', units: SHARE, price: 400 * SHARE });
    expect(await stock(BANK)).toMatchObject({ units: 52 * SHARE, invested: null });
    expect(accountId).toBeTruthy();
  });

  it('never takes something for sold that it could not read', async () => {
    const { actor, id } = await person('deepa');
    await importBroker(db, actor, id, list('2026-12-01', 50));
    const next = { ...list('2026-12-02', 50, 0), leftOut: ['TRIALTECH'] };
    expect((await previewBroker(db, actor, id, next)).items.map(item => item.isin)).toEqual([BANK]);
  });

  it('leaves trades alone, and lets a full list of them take over', async () => {
    const { actor, id, accountId, stock } = await person('esha');
    await importBroker(db, actor, id, list('2026-12-01', 50, 0));
    const text = `symbol,isin,trade_date,trade_type,quantity,price\nDEMOBANK,${BANK},2026-05-04,buy,50,310`;
    const { mapping, stocks } = await previewTrades(db, actor, { accountId, text, extras: [] });
    expect(stocks[0]!.problem).toBeNull();
    await importTrades(db, actor, { accountId, text, extras: [], mapping, keys: [stocks[0]!.key] });
    expect(await stock(BANK)).toMatchObject({ units: 50 * SHARE, invested: 15_500_00 });
    expect((await previewBroker(db, actor, id, list('2026-12-05', 60, 0))).items[0]).toMatchObject({
      status: 'differs',
    });
    await importBroker(db, actor, id, list('2026-12-05', 60, 0));
    expect(await stock(BANK)).toMatchObject({ units: 50 * SHARE, invested: 15_500_00 });
  });

  it('goes on from a demat statement, but never mixes two brokers', async () => {
    const { actor, id, accountId, stock } = await person('farah');
    const rows = [
      'DEMAT CAS AS ON 30-Nov-2026',
      'DEMAT ACCOUNT 5678',
      `${BANK} DEMO BANK LIMITED 1.00 50 410.50 20,525.00`,
    ];
    await importDemat(db, actor, { accountId, rows, ending: '5678' });
    await importBroker(db, actor, id, list('2026-12-01', 55, 0));
    expect(await stock(BANK)).toMatchObject({ name: 'DEMO BANK LIMITED', units: 55 * SHARE });
    await expect(connectBroker(db, cipher, actor, { broker: 'indmoney', accountId })).rejects.toThrow(
      'already connected'
    );
    await disconnectBroker(db, actor, id);
    const { id: second } = await connectBroker(db, cipher, actor, { broker: 'indmoney', accountId });
    await expect(previewBroker(db, actor, second, list('2026-12-02', 5))).rejects.toThrow(
      'already holds shares from Zerodha. Connect INDmoney to another investment account.'
    );
  });

  it('belongs to one person, and never to an assistant', async () => {
    const { id, actor, accountId } = await person('gita');
    const other = await createMember(db, admin, 'hema');
    for (const who of [other, admin]) {
      await expect(previewBroker(db, who, id, list('2026-12-01', 5))).rejects.toThrow('not connected');
      await expect(disconnectBroker(db, who, id)).rejects.toThrow('not connected');
      await expect(connectBroker(db, cipher, who, { broker: 'indmoney', accountId })).rejects.toThrow('not found');
      expect(await listBrokers(db, who)).toEqual([]);
    }
    const ai: Actor = { ...actor, via: 'ai' };
    await expect(listBrokers(db, ai)).rejects.toThrow('cannot do this');
    await expect(connectBroker(db, cipher, ai, { broker: 'indmoney', accountId })).rejects.toThrow('cannot do this');
  });

  it('can be turned off, and moves along with a new secret', async () => {
    const { actor, id } = await person('indu', 'upstox');
    await setFeature(db, admin, 'brokers', false);
    await expect(listBrokers(db, actor)).rejects.toThrow('turned off');
    await setFeature(db, admin, 'brokers', true);
    const next = 'next-secret-next-secret-next-secret';
    expect((await changeSecret(db, codeCipher, SECRET, next)).unreadable).toBe(0);
    const { url } = await brokerLogin(db, new FieldCipher(next), actor, id, { state: 's', returnTo: RETURN });
    expect(Object.fromEntries(new URL(url).searchParams)).toEqual({
      response_type: 'code',
      client_id: 'my-key',
      redirect_uri: RETURN,
      state: 's',
    });
  });
});
