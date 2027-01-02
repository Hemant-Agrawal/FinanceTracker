import { readFileSync } from 'node:fs';
import type { HandEntry, StockExtra } from '@richebutler/contract';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Actor } from '@/core/actor';
import { importCas } from '@/core/cas-import';
import { setFeature } from '@/core/features';
import { listHoldingImports, undoHoldingImport } from '@/core/holding-imports';
import { getPortfolio, listHoldingEntries } from '@/core/holdings';
import { createAccount, listAccounts } from '@/core/ledger';
import { remainingCost } from '@/core/returns';
import { parseCsv } from '@/core/statement';
import { addHandEntry, importTrades, previewTrades, removeHandEntry, setPrices } from '@/core/stock-import';
import { adjustPrice, replay, type StockEntry } from '@/core/stocks';
import { guessTradeMapping, readTrades } from '@/core/trades';
import type { Database } from '@/db/client';
import { fundPrice } from '@/db/schema';
import { updatePrices } from '@/fund-prices';
import { createAdmin, createDatabase, createMember, privateSpace } from './helpers';

const SHARE = 10_000;
const SAMPLE = readFileSync(new URL('../dev/sample-trades.csv', import.meta.url), 'utf8');
const read = (text: string) => {
  const lines = parseCsv(text);
  return readTrades(lines, guessTradeMapping(lines));
};

describe('reading trades', () => {
  it('reads a tradebook, joins a share whose ISIN changed, and leaves out futures', () => {
    const { stocks, leftOut } = read(SAMPLE);
    expect(leftOut).toBe(1);
    expect(stocks.map(item => [item.symbol, item.trades.length])).toEqual([
      ['DEMOBANK', 3],
      ['SAMPLEGOLD', 2],
      ['TRIALTECH', 2],
    ]);
    expect(stocks[0]!.trades[0]).toEqual({
      date: '2025-02-10',
      type: 'buy',
      units: 10 * SHARE,
      price: 1_500_0000,
      amount: 15_000_00,
      tradeId: '90001',
    });
  });

  it('reads other layouts', () => {
    const groww = read(`Name,Mr Test
Stock name,Symbol,ISIN,Type,Quantity,Value,Exchange,Exchange Order Id,Execution date and time,Order status
Demo Bank Ltd,DEMOBANK,INE000X01AA1,BUY,10,"15,000.50",NSE,1,10-02-2025 10:15 AM,Executed
Demo Bank Ltd,DEMOBANK,INE000X01AA1,BUY,10,"15,000.50",NSE,2,10-02-2025 10:16 AM,Rejected
`);
    expect(groww.leftOut).toBe(1);
    expect(groww.stocks[0]).toMatchObject({ symbol: 'DEMOBANK', isin: 'INE000X01AA1' });
    expect(groww.stocks[0]!.trades[0]).toMatchObject({ price: 1_500_0500, amount: 15_000_50 });

    const contract = read(`Trade Date;Scrip;Buy/Sell;Qty;Avg Rate;Brokerage
10/02/2025;INFY-EQ;B;10;1500.123456;20.00
11/02/2025;INFY.NS;S;4;1600;10
`);
    expect(contract.stocks).toHaveLength(1);
    expect(contract.stocks[0]!.trades).toMatchObject([
      { type: 'buy', price: 1_500_1235, amount: 15_021_24 },
      { type: 'sell', price: 1_600_0000, amount: 6_390_00 },
    ]);
    const signed = read('Date,Symbol,Quantity,Price\n2025-02-10,ABC,10,5\n2025-02-11,ABC,-3,6\n');
    expect(signed.stocks[0]!.trades.map(trade => trade.type)).toEqual(['buy', 'sell']);
    expect(() => read('a,b\n1,2\n')).toThrow(/column names/);
  });
});

describe('splits and bonuses', () => {
  let position = 0;
  const row = (date: string, type: StockEntry['type'], shares: number, rupees = 0, ratio?: [number, number]) => ({
    date,
    type,
    position: position++,
    text: '',
    units: ratio ? null : shares * SHARE,
    amount: ratio ? null : rupees * 100,
    price: ratio || !shares ? null : Math.round((rupees * SHARE) / Math.abs(shares)),
    ratioFrom: ratio?.[0] ?? null,
    ratioTo: ratio?.[1] ?? null,
  });

  it('counts by date, whatever the order they were added in', () => {
    const history = [
      row('2025-08-01', 'sell', -40, 4000),
      row('2025-05-01', 'split', 0, 0, [1, 5]),
      row('2025-01-01', 'buy', 10, 5000),
    ];
    const { entries, units, problem } = replay(history);
    expect([units, problem]).toEqual([10 * SHARE, null]);
    expect(entries.map(entry => entry.units)).toEqual([10 * SHARE, 40 * SHARE, -40 * SHARE]);
    expect(remainingCost(entries)).toBe(1000_00);
    expect(replay([history[0]!, history[2]!]).problem).toMatch(/2025-08-01/);
  });

  it('gives only whole bonus shares, at no cost, and can also combine shares', () => {
    const bonus = replay([row('2025-01-01', 'buy', 5, 500), row('2025-02-01', 'bonus', 0, 0, [2, 1])]);
    expect(bonus.units).toBe(7 * SHARE);
    expect(remainingCost(bonus.entries)).toBe(500_00);
    // The oldest five carried all of the cost, so the two that are left were free.
    const after = replay([
      ...bonus.entries.slice(0, 1),
      row('2025-02-01', 'bonus', 0, 0, [2, 1]),
      row('2025-03-01', 'sell', -5, 900),
    ]);
    expect(remainingCost(after.entries)).toBe(0);
    expect(replay([row('2025-01-01', 'buy', 25, 500), row('2025-02-01', 'split', 0, 0, [10, 1])]).units).toBe(
      2 * SHARE
    );
  });

  it('adjusts prices from before a split only', () => {
    const history = [row('2025-05-01', 'split', 0, 0, [1, 5]), row('2025-06-01', 'bonus', 0, 0, [1, 1])];
    expect(adjustPrice(1000_0000, '2025-04-30', history)).toBe(100_0000);
    expect(adjustPrice(1000_0000, '2025-05-01', history)).toBe(500_0000);
    expect(adjustPrice(1000_0000, '2025-06-01', history)).toBe(1000_0000);
  });

  it('sells shares bought the same day before older ones', () => {
    const { entries } = replay([
      row('2025-01-01', 'buy', 10, 1000),
      row('2025-02-01', 'sell', -10, 2100),
      row('2025-02-01', 'buy', 10, 2000),
    ]);
    expect(remainingCost(entries)).toBe(1000_00);
  });
});

let db: Database;
let admin: Actor;

beforeAll(async () => {
  ({ db } = await createDatabase());
  admin = await createAdmin(db);
});

const SPLIT: HandEntry = { type: 'split', date: '2026-01-15', from: 1, to: 5 };

async function person(name: string) {
  const actor = await createMember(db, admin, name);
  const spaceId = await privateSpace(db, actor);
  const open = (accountName: string) =>
    createAccount(db, actor, {
      spaceId,
      name: accountName,
      kind: 'investment',
      holder: null,
      openingBalance: 0,
      date: '2025-01-01',
    });
  const accountId = await open('Demat');
  const preview = (text: string, extras: StockExtra[] = []) => previewTrades(db, actor, { accountId, text, extras });
  const run = async (text: string, extras: StockExtra[] = [], keys?: string[]) => {
    const { mapping, stocks } = await preview(text, extras);
    return importTrades(db, actor, { accountId, text, mapping, extras, keys: keys ?? stocks.map(item => item.key) });
  };
  const stock = async (symbol: string) =>
    (await getPortfolio(db, actor, 'all')).holdings.find(item => item.name === symbol)!;
  const add = (symbol: string, entry: HandEntry) => addHandEntry(db, actor, { accountId, symbol }, entry);
  const balance = async () => (await listAccounts(db, actor, 'all')).find(item => item.id === accountId)!.balance;
  return { actor, accountId, open, preview, run, stock, add, balance };
}

const FIX: StockExtra[] = [{ key: 'INE000X01AA1', entry: SPLIT }];

describe('importing trades', () => {
  it('stops a stock that sold more than it had, until the split is added', async () => {
    const { preview, run, stock, balance } = await person('asha');
    const before = await preview(SAMPLE);
    expect(before.stocks.map(item => item.problem === null)).toEqual([false, true, true]);
    await expect(run(SAMPLE)).rejects.toThrow(/DEMOBANK: More was sold by 2026-08-03/);
    expect((await preview(SAMPLE, FIX)).stocks[0]).toMatchObject({ units: 35 * SHARE, newTrades: 3, before: null });
    expect(await run(SAMPLE, FIX)).toMatchObject({ stocks: 3, trades: 7 });

    const bank = await stock('DEMOBANK');
    // 50 shares at 300 and 25 at 360. The 40 oldest are sold.
    expect(bank).toMatchObject({ kind: 'stock', units: 35 * SHARE, invested: 12_000_00, price: 410_5000 });
    expect(bank).toMatchObject({ isin: 'INE000X01AB9', value: 14_367_50, gain: 2_367_50, canEdit: true });
    expect(bank.yearlyReturn).toBeGreaterThan(0);
    expect(await stock('TRIALTECH')).toMatchObject({ units: 0, value: 0 });
    expect(await balance()).toBe(14_367_50 + 150 * 81_10);
  });

  it('adds nothing twice, with or without trade numbers, and keeps equal trades apart', async () => {
    const { preview, run, stock } = await person('bala');
    await run(SAMPLE, FIX);
    expect((await preview(SAMPLE)).stocks.map(item => [item.newTrades, item.problem])).toEqual([
      [0, null],
      [0, null],
      [0, null],
    ]);
    const plain = 'Date,Symbol,Side,Quantity,Price\n';
    const same = '2025-03-05,SAMPLEGOLD,buy,100,72.35\n';
    // The same trade in a file without trade numbers.
    expect((await preview(plain + same)).stocks[0]!.newTrades).toBe(0);
    expect((await preview(plain + same + same)).stocks[0]).toMatchObject({
      newTrades: 1,
      before: 150 * SHARE,
      units: 250 * SHARE,
    });
    await run(plain + same + same);
    await run(plain + same + same);
    expect((await stock('SAMPLEGOLD')).units).toBe(250 * SHARE);
    // Two trades with their own numbers are two trades, even when they look the same.
    const twice =
      SAMPLE.split('\n')[0] +
      '\nTWICE,,2025-01-02,NSE,EQ,EQ,buy,false,1,10,1\nTWICE,,2025-01-02,NSE,EQ,EQ,buy,false,1,10,2\n';
    expect(await run(twice)).toMatchObject({ trades: 2 });
  });

  it('undoes the newest import, but not under a sale added by hand', async () => {
    const { actor, run, add, stock, balance } = await person('chitra');
    await add('OWN', { type: 'buy', date: '2025-01-05', units: 10 * SHARE, price: 100_0000 });
    const { id } = await run(SAMPLE, FIX);
    const own = await balance();
    const sold = await add('SAMPLEGOLD', { type: 'sell', date: '2026-12-01', units: 10 * SHARE, price: 90_0000 });
    await expect(undoHoldingImport(db, actor, id)).rejects.toThrow(/Remove that sale first/);
    expect((await listHoldingImports(db, actor, 'stock'))[0]).toMatchObject({ id, canUndo: true });
    const [entry] = await listHoldingEntries(db, actor, sold.holdingId);
    expect(entry).toMatchObject({ type: 'sell', byHand: true });
    await removeHandEntry(db, actor, sold.holdingId, entry!.id);
    expect(await balance()).toBe(own);
    await undoHoldingImport(db, actor, id);
    expect(await balance()).toBe(1_000_00);
    expect(await stock('DEMOBANK')).toBeUndefined();
    expect(await listHoldingImports(db, actor, 'stock')).toEqual([]);
  });
});

describe('changes by hand', () => {
  it('adds purchases, splits and dividends, and refuses what cannot be', async () => {
    const { actor, add, stock } = await person('deepa');
    await expect(add('NEW', SPLIT)).rejects.toThrow(/Add a purchase first/);
    await add('new ', { type: 'buy', date: '2025-01-01', units: 10 * SHARE, price: 100_0000 });
    await expect(add('NEW', { type: 'sell', date: '2024-12-31', units: SHARE, price: 1_0000 })).rejects.toThrow(
      /more than there was/
    );
    await expect(add('NEW', { type: 'buy', date: '2099-01-01', units: SHARE, price: 1_0000 })).rejects.toThrow(
      /future/
    );
    await add('NEW', { ...SPLIT, date: '2025-06-01' });
    // A price from before the split counts for a fifth.
    expect(await stock('NEW')).toMatchObject({ units: 50 * SHARE, price: 20_0000, value: 1_000_00 });
    await add('NEW', { type: 'payout', date: '2026-01-01', amount: 100_00 });
    await setPrices(db, actor, '2026-01-01', [{ holdingId: (await stock('NEW')).id, price: 20_0000 }]);
    // Same value after a year, but 10% came out as a dividend.
    expect(await stock('NEW')).toMatchObject({ gain: 0, yearlyReturn: 10 });

    const [, , bought] = await listHoldingEntries(db, actor, (await stock('NEW')).id);
    await add('NEW', { type: 'sell', date: '2026-02-01', units: 50 * SHARE, price: 21_0000 });
    await expect(removeHandEntry(db, actor, (await stock('NEW')).id, bought!.id)).rejects.toThrow(/Remove that sale/);
  });

  it('uses the newest of typed, traded and listed prices, and downloads prices of ETFs only', async () => {
    const { actor, run, stock } = await person('esha');
    await run(SAMPLE, FIX);
    const { id: holdingId } = await stock('SAMPLEGOLD');
    await setPrices(db, actor, '2025-09-04', [{ holdingId, price: 1_0000 }]);
    expect(await stock('SAMPLEGOLD')).toMatchObject({ price: 81_1000, priceDate: '2025-09-05' });
    await setPrices(db, actor, '2026-12-20', [{ holdingId, price: 95_0000 }]);
    expect(await stock('SAMPLEGOLD')).toMatchObject({ price: 95_0000, value: 14_250_00 });
    await setFeature(db, admin, 'fund_prices', true);
    const list = `Scheme Code;ISIN Growth;ISIN Reinvestment;Scheme Name;Net Asset Value;Date
1;INF000Y01AC7;-;Sample Gold ETF;96.5000;24-Dec-2026
2;;;A line without an ISIN;11.0000;24-Dec-2026
`;
    await updatePrices(db, async () => list);
    expect(await stock('SAMPLEGOLD')).toMatchObject({ price: 96_5000, priceDate: '2026-12-24' });
    expect(await db.select().from(fundPrice)).toHaveLength(1);
  });

  it('keeps funds and stocks in separate accounts, and everyone else out', async () => {
    const { actor, accountId, open, run, stock } = await person('farah');
    await run(SAMPLE, FIX);
    const rows = [
      '01-Apr-2026 To 30-Apr-2026',
      'Folio No: 5550001',
      'EX01-Example Fund - ISIN: INF000X01AA1',
      'Opening Unit Balance: 0.000',
      '05-Apr-2026 Purchase 1,000.00 100.000 10.0000 100.000',
      'Closing Unit Balance: 100.000 NAV on 30-Apr-2026: INR 11.0000',
    ];
    const cas = (id: string) => importCas(db, actor, 'secret', { accountId: id, rows, indexes: [0] });
    await expect(cas(accountId)).rejects.toThrow(/holds stocks/);
    const funds = await open('Funds');
    await cas(funds);
    await expect(previewTrades(db, actor, { accountId: funds, text: SAMPLE, extras: [] })).rejects.toThrow(
      /mutual funds/
    );

    const { id: holdingId } = await stock('SAMPLEGOLD');
    const [entry] = await listHoldingEntries(db, actor, holdingId);
    const stranger = await createMember(db, admin, 'stranger');
    const buy: HandEntry = { type: 'buy', date: '2026-01-01', units: SHARE, price: SHARE };
    for (const other of [stranger, admin]) {
      await expect(addHandEntry(db, other, { holdingId }, buy)).rejects.toMatchObject({ kind: 'missing' });
      await expect(removeHandEntry(db, other, holdingId, entry!.id)).rejects.toMatchObject({ kind: 'missing' });
      await expect(setPrices(db, other, '2026-01-01', [{ holdingId, price: 1 }])).rejects.toMatchObject({
        kind: 'missing',
      });
    }
    // Imported trades stay as the broker reported them.
    await expect(removeHandEntry(db, actor, holdingId, entry!.id)).rejects.toMatchObject({ kind: 'missing' });
    const assistant: Actor = { ...actor, via: 'ai' };
    await expect(addHandEntry(db, assistant, { holdingId }, buy)).rejects.toMatchObject({ kind: 'forbidden' });
    await expect(setPrices(db, assistant, '2026-01-01', [{ holdingId, price: 1 }])).rejects.toMatchObject({
      kind: 'forbidden',
    });
  });
});
