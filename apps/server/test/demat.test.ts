import { beforeAll, describe, expect, it } from 'vitest';
import { setFeature } from '@/core/features';
import { importCas, previewCas } from '@/core/cas-import';
import { foliosOf, parseDemat } from '@/core/demat';
import { importDemat, previewDemat, readDemat } from '@/core/demat-import';
import type { Actor } from '@/core/actor';
import { undoHoldingImport } from '@/core/holding-imports';
import { getPortfolio } from '@/core/holdings';
import { createAccount } from '@/core/ledger';
import { importTrades, previewTrades } from '@/core/stock-import';
import type { Database } from '@/db/client';
import { createAdmin, createDatabase, createMember, privateSpace } from './helpers';

const SECRET = 'test-secret-test-secret-test-secret';
const SHARE = 10_000;

/** Made up, as the browser sends it. */
const statement = (day = '30-Nov-2026', bank = '50', value = '20,525.00') => [
  `DEMAT CAS AS ON ${day}`,
  'DEMAT ACCOUNT 5678',
  `INE000X01AA1 DEMO BANK LIMITED 1.00 ${bank} 410.50 ${value}`,
  'DEMOBANK.NSE',
  'INE000X01AC7 TRIAL TECHNOLOGIES 10.00 3 1,000.00 3,000.00',
  'TRIALTECH.NSE LIMITED',
  'DEMAT ACCOUNT 4321',
  'INF000X01AD8 EXAMPLE GOLD ETF 20.000 -- 5.000 15.000 62.1500 1,243.00',
  'INE000X01AE3 SUSPENDED LIMITED 100.000 -- -- 100.000 0.0000 0.00',
  'Mutual Fund Folios (F)',
  'INF000X01AA1 EXAMPLE FLEXI CAP FUND 10000001 759.077 52.5945 39,923.25 58.2500 44,216.24 4,292.99',
  'DIRECT PLAN GROWTH',
  'INE000X01AA1 DEMO BANK LIMITED',
  '05-Nov-2026 Purchase 40.000 10.000 0.000 50.000',
];

describe('reading a demat CAS', () => {
  it('finds units, prices and values, whatever stands between them', () => {
    const { date, demats, folios, unread } = parseDemat(statement());
    expect(date).toBe('2026-11-30');
    expect(demats).toEqual([
      {
        ending: '5678',
        holdings: [
          expect.objectContaining({
            isin: 'INE000X01AA1',
            name: 'DEMO BANK LIMITED',
            symbol: 'DEMOBANK',
            units: 50 * SHARE,
            price: 410_5000,
            value: 20_525_00,
          }),
          expect.objectContaining({ name: 'TRIAL TECHNOLOGIES', symbol: 'TRIALTECH', units: 3 * SHARE }),
        ],
      },
      // Pledged ones still belong to the person.
      { ending: '4321', holdings: [expect.objectContaining({ name: 'EXAMPLE GOLD ETF', units: 20 * SHARE })] },
    ]);
    expect(folios).toEqual([
      expect.objectContaining({
        folio: '10000001',
        name: 'EXAMPLE FLEXI CAP FUND DIRECT PLAN GROWTH',
        units: 7_590_770,
        price: 58_2500,
        cost: 39_923_25,
      }),
    ]);
    expect(unread).toEqual([{ isin: 'INE000X01AE3', name: 'SUSPENDED LIMITED' }]);
  });

  it('reads the rows of CDSL', () => {
    const { demats, folios } = parseDemat([
      'DEMAT CAS AS ON 30-Nov-2026',
      'DEMAT ACCOUNT 4321',
      // Shares that moved are listed first, and must not be taken for what is held.
      'INE000X01AA1 DEMO BANK LIMITED 2.000 2.000 -- 4.000',
      'INE000X01AA1 @ DEMO BANK LIMITED 4.000 -- -- -- 4.000 410.50 1,642.00',
      'INF000X01AD8 EXAMPLE GOLD ETF .196 -- -- -- .196 62.1500 12.18',
      'EX01 - Example Flexi Cap INF000X01AA1 910121125 82/0 DIRECT 759.077 58.2500 39,923.25 44,216.24 0.65 0.00 4,292.99 10.75',
      'Fund - Direct Growth',
    ]);
    expect(demats[0]!.holdings).toEqual([
      expect.objectContaining({ name: 'DEMO BANK LIMITED', units: 4 * SHARE, value: 1_642_00 }),
      expect.objectContaining({ name: 'EXAMPLE GOLD ETF', units: 1_960, value: 12_18 }),
    ]);
    expect(folios).toEqual([
      expect.objectContaining({
        folio: '91012112582/0',
        name: 'Example Flexi Cap Fund - Direct Growth',
        units: 7_590_770,
        price: 58_2500,
        value: 44_216_24,
        cost: 39_923_25,
      }),
    ]);
  });

  it('refuses numbers that do not add up', () => {
    const wrong = statement('30-Nov-2026', '50', '25,025.00');
    expect(parseDemat(wrong).unread).toContainEqual({ isin: 'INE000X01AA1', name: 'DEMO BANK LIMITED' });
    expect(() => parseDemat(['DEMAT CAS AS ON 30-Nov-2026', 'DEMAT ACCOUNT 5678'])).toThrow('No shares or funds');
    expect(() => foliosOf(statement().slice(0, 6))).toThrow('no fund folios');
  });
});

describe('importing a demat CAS', () => {
  let db: Database;
  let admin: Actor;
  beforeAll(async () => {
    ({ db } = await createDatabase());
    admin = await createAdmin(db);
    await setFeature(db, admin, 'investments', true);
  });

  async function person(name: string) {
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
    const input = (rows: string[]) => ({ accountId, rows, ending: '5678' });
    const stock = async (isin: string) =>
      (await getPortfolio(db, actor, 'all')).holdings.find(item => item.isin === isin && item.accountId === accountId);
    return { actor, open, accountId, input, stock };
  }
  const BANK = 'INE000X01AA1';
  const trades = (rows: string[]) => ['symbol,isin,trade_date,trade_type,quantity,price', ...rows].join('\n');

  it('adds what is new, and follows the next statement', async () => {
    const { actor, input, stock } = await person('asha');
    expect(await readDemat(db, actor, statement())).toEqual({
      date: '2026-11-30',
      demats: [
        { ending: '5678', count: 2, value: 23_525_00 },
        { ending: '4321', count: 1, value: 1_243_00 },
      ],
      folios: { count: 1, value: 44_216_24 },
      unread: ['SUSPENDED LIMITED'],
    });
    expect((await previewDemat(db, actor, input(statement()))).items.map(item => item.status)).toEqual(['new', 'new']);
    const first = await importDemat(db, actor, input(statement()));
    expect(first.count).toBe(2);
    // What was paid is not in the statement, so there is no gain either.
    expect(await stock(BANK)).toMatchObject({
      name: 'DEMO BANK LIMITED',
      units: 50 * SHARE,
      value: 20_525_00,
      invested: null,
      gain: null,
    });
    expect((await importDemat(db, actor, input(statement()))).count).toBe(0);

    // Ten more a month later, and the other stock is gone.
    const next = statement('20-Dec-2026', '60', '24,630.00').filter(row => !/TRIAL/.test(row));
    expect((await previewDemat(db, actor, input(next))).items).toMatchObject([
      { isin: BANK, status: 'changed', before: 50 * SHARE, units: 60 * SHARE },
      { isin: 'INE000X01AC7', status: 'changed', before: 3 * SHARE, units: 0 },
    ]);
    const second = await importDemat(db, actor, input(next));
    expect(await stock(BANK)).toMatchObject({ units: 60 * SHARE });
    expect(await stock('INE000X01AC7')).toMatchObject({ units: 0 });
    await undoHoldingImport(db, actor, second.id);
    expect(await stock(BANK)).toMatchObject({ units: 50 * SHARE });
    expect(await stock('INE000X01AC7')).toMatchObject({ units: 3 * SHARE });
  });

  it('never mixes two demat accounts', async () => {
    const { actor, input, stock } = await person('hari');
    await importDemat(db, actor, input(statement()));
    const second = { ...input(statement()), ending: '4321' };
    await expect(previewDemat(db, actor, second)).rejects.toThrow('holds the demat account ending 5678');
    await expect(importDemat(db, actor, second)).rejects.toThrow('Use another investment account');
    expect(await stock(BANK)).toMatchObject({ units: 50 * SHARE });
  });

  it('lets the full list of trades take the place of a plain count', async () => {
    const { actor, accountId, input, stock } = await person('dev');
    await importDemat(db, actor, input(statement()));
    const look = (text: string) => previewTrades(db, actor, { accountId, text, extras: [] });
    const part = trades([`DEMOBANK,${BANK},2026-05-04,buy,40,300`]);
    expect((await look(part)).stocks[0]!.problem).toMatch(/has 50 on 2026-11-30, but these trades lead to 40/);

    const full = trades([
      `DEMOBANK,${BANK},2026-05-04,buy,40,300`,
      `DEMOBANK,${BANK},2026-11-05,buy,10,400`,
      `DEMOBANK,${BANK},2026-12-10,buy,5,420`,
    ]);
    const { mapping, stocks } = await look(full);
    expect(stocks[0]).toMatchObject({ units: 55 * SHARE, problem: null });
    const { id } = await importTrades(db, actor, {
      accountId,
      text: full,
      mapping,
      extras: [],
      keys: [stocks[0]!.key],
    });
    expect(await stock(BANK)).toMatchObject({ units: 55 * SHARE, invested: 18_100_00 });
    // The statement still agrees with the trades, and a wrong one does not overwrite them.
    expect((await previewDemat(db, actor, input(statement()))).items[0]!.status).toBe('same');
    const wrong = input(statement('30-Nov-2026', '60', '24,630.00'));
    expect((await previewDemat(db, actor, wrong)).items[0]!.status).toBe('differs');
    await importDemat(db, actor, wrong).then(done => undoHoldingImport(db, actor, done.id));
    expect(await stock(BANK)).toMatchObject({ units: 55 * SHARE });

    await undoHoldingImport(db, actor, id);
    expect(await stock(BANK)).toMatchObject({ units: 50 * SHARE, invested: null });
  });

  it('adds the folios to an account for funds, once', async () => {
    const { actor, open } = await person('esha');
    const input = { accountId: await open('Funds'), rows: statement() };
    expect(await previewCas(db, actor, SECRET, input)).toMatchObject({
      from: '2026-11-30',
      to: '2026-11-30',
      schemes: [{ newEntries: 1, problem: null, folio: '0001' }],
    });
    await importCas(db, actor, SECRET, { ...input, indexes: [0] });
    const [fund] = (await getPortfolio(db, actor, 'all')).holdings;
    expect(fund).toMatchObject({ units: 7_590_770, value: 44_216_24, invested: 39_923_25 });
    expect((await previewCas(db, actor, SECRET, input)).schemes[0]).toMatchObject({ newEntries: 0, problem: null });

    // The detailed statement with all purchases then explains those units.
    const detailed = [
      '01-Apr-2026 To 24-Dec-2026',
      'Folio No: 10000001',
      'EX01-Example Flexi Cap Fund - ISIN: INF000X01AA1',
      'Opening Unit Balance: 0.000',
      '05-Apr-2026 Purchase 39,923.25 759.077 52.5945 759.077',
      'Closing Unit Balance: 759.077 NAV on 24-Dec-2026: INR 60.0000 Total Cost Value: 39,923.25',
    ];
    const full = { ...input, rows: detailed };
    expect((await previewCas(db, actor, SECRET, full)).schemes[0]).toMatchObject({ newEntries: 1, problem: null });
    await importCas(db, actor, SECRET, { ...full, indexes: [0] });
    expect((await getPortfolio(db, actor, 'all')).holdings[0]).toMatchObject({ units: 7_590_770, value: 45_544_62 });
  });

  it('is not for others, for AI assistants, or an account that is not there', async () => {
    const { actor, input } = await person('farah');
    const stranger = await createMember(db, admin, 'gita');
    await expect(previewDemat(db, stranger, input(statement()))).rejects.toThrow('not found');
    await expect(readDemat(db, { ...actor, via: 'ai' }, statement())).rejects.toThrow('AI');
    await expect(previewDemat(db, actor, { ...input(statement()), ending: '9999' })).rejects.toThrow('not in this');
  });
});
