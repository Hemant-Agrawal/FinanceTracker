import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import * as access from '@/core/access';
import type { Actor } from '@/core/actor';
import { parseCas } from '@/core/cas';
import { importCas, previewCas } from '@/core/cas-import';
import { setFeature } from '@/core/features';
import { listHoldingImports, undoHoldingImport as undoCas } from '@/core/holding-imports';
import { getPortfolio, listHoldingEntries } from '@/core/holdings';
import { addEntry, createAccount, listAccounts } from '@/core/ledger';
import { flowsOf, remainingCost, yearlyReturn, type ReturnEntry } from '@/core/returns';
import { createFamilySpace } from '@/core/spaces';
import { getToday } from '@/core/today';
import { parseFixed, valueOf } from '@/core/units';
import type { Database } from '@/db/client';
import { fundPrice, holding, holdingEntry } from '@/db/schema';
import { parsePrices, updatePrices } from '@/fund-prices';
import { APP_URL, createAdmin, createDatabase, createMember, privateSpace, tokenOf } from './helpers';

const SECRET = 'test-secret-test-secret-test-secret';

// Made-up statements, as lines of text in the layout of CAMS and KFintech.

const HEAD = (from: string, to: string) => ['Consolidated Account Statement', `${from} To ${to}`, 'Test Person'];
const fund = (opening: string, lines: string[], closing: string, price = '58.2500') => [
  'Example Mutual Fund',
  'Folio No: 10000001 / 23 PAN: AAAPA0000A KYC: OK PAN: OK',
  'Test Person',
  'EX01-Example Flexi Cap Fund - Direct Plan - Growth (Advisor: DIRECT) - ISIN: INF000X01AA1 Registrar : CAMS',
  'Nominee 1: Test Nominee Nominee 2: Nominee 3:',
  `Opening Unit Balance: ${opening}`,
  ...lines,
  `Closing Unit Balance: ${closing} NAV on 24-Dec-2026: INR ${price} Total Cost Value: 39,923.25 Market Value on 24-Dec-2026: INR 1.00`,
];
const APR = [
  '05-Apr-2026 Purchase - Systematic Instalment (1/36) 14,999.25 299.985 50.0000 299.985',
  '05-Apr-2026 *** Stamp Duty *** 0.75',
];
const MAY = [
  '05-May-2026 Purchase - Systematic Instalment (2/36) 14,999.25 291.248 51.5000 591.233',
  '05-May-2026 *** Stamp Duty *** 0.75',
];
const SEP = [
  '10-Sep-2026 Redemption less TDS, STT (5,500.00) (100.000) 55.0000 491.233',
  '10-Sep-2026 *** STT Paid *** 0.06',
];
const OCT = [
  '05-Oct-2026 Purchase - Systematic Instalment (7/36) - via 14,999.25 267.844 56.0000 759.077',
  'Internet',
  '05-Oct-2026 *** Stamp Duty *** 0.75',
];
const FULL = [...HEAD('01-Apr-2026', '24-Dec-2026'), ...fund('0.000', [...APR, ...MAY, ...SEP, ...OCT], '759.077')];

describe('reading a statement', () => {
  it('reads funds, lines and totals', () => {
    const { from, to, schemes } = parseCas(FULL);
    expect([from, to, schemes.length]).toEqual(['2026-04-01', '2026-12-24', 1]);
    expect(schemes[0]).toMatchObject({
      folio: '10000001/23',
      name: 'Example Flexi Cap Fund - Direct Plan - Growth',
      isin: 'INF000X01AA1',
      closing: 7_590_770,
      price: 582_500,
      cost: 39_923_25,
      problem: null,
    });
    expect(schemes[0]!.entries.map(entry => entry.type)).toEqual([
      'sip',
      'charge',
      'sip',
      'charge',
      'sell',
      'charge',
      'sip',
      'charge',
    ]);
    expect(schemes[0]!.entries[6]!.text).toBe('Purchase - Systematic Instalment (7/36) - via Internet');
    expect(JSON.stringify(schemes)).not.toMatch(/AAAPA0000A|Test Person|Nominee/);
  });

  it('notices a missing line, a wrong total and a fund that breaks off', () => {
    const problem = (rows: string[]) => parseCas(rows).schemes[0]!.problem;
    const head = HEAD('01-Apr-2026', '24-Dec-2026');
    expect(problem([...head, ...fund('0.000', [...APR, ...SEP], '491.233')])).toMatch(/do not add up on 2026-09-10/);
    expect(problem([...head, ...fund('0.000', APR, '300.985')])).toMatch(/closing balance/);
    expect(problem([...head, ...fund('0.000', APR, '299.985').slice(0, -1)])).toMatch(/closing balance/);
    const next = fund('0.000', APR, '299.985').map(row => row.replace('10000001 / 23', '77'));
    const cut = parseCas([...head, ...fund('0.000', APR, '299.985').slice(0, -1), ...next]);
    expect(cut.schemes.map(scheme => scheme.problem === null)).toEqual([false, true]);
  });

  it('handles reversals without brackets, payouts, bonus units and folios inside a description', () => {
    const { schemes } = parseCas([
      ...HEAD('01-Apr-2026', '24-Dec-2026'),
      ...fund(
        '0.000',
        [
          '05-Apr-2026 Purchase 1,000.00 100.000 10.0000 100.000',
          '06-Apr-2026 Purchase - Payment not received - Reversed 1,000.00 100.000 10.0000 0.000',
          '07-Apr-2026 Switch In - From Folio No 5555 2,000.00 200.000 10.0000 200.000',
          '08-Apr-2026 Bonus 20.000 220.000',
          '09-Apr-2026 IDCW Reinvestment @ Rs.1.50 per unit 300.00 30.000 10.0000 250.000',
          '10-Apr-2026 IDCW Paid @ Rs.0.50 per unit 125.00',
        ],
        '250.000'
      ),
    ]);
    expect(schemes[0]!.problem).toBeNull();
    expect(schemes[0]!.entries.map(entry => [entry.type, entry.units])).toEqual([
      ['buy', 1_000_000],
      ['reversal', -1_000_000],
      ['switch_in', 2_000_000],
      ['bonus', 200_000],
      ['reinvest', 300_000],
      ['payout', null],
    ]);
  });

  describe('layouts of real statements', () => {
    const ONE = '05-Apr-2026 Purchase 1,000.00 100.000 10.0000 100.000';
    const FOOTER = ['Closing Unit Balance: 100.000 NAV on 24-Dec-2026: INR 10.0000 Total Cost Value: 1,000.00'];
    const read = (header: string[], lines = [ONE], footer = FOOTER) =>
      parseCas([
        ...HEAD('01-Apr-2026', '24-Dec-2026'),
        'Folio No: 10000001 / 23 PAN: AAAPA0000A KYC: OK PAN: OK',
        'Test Person',
        ...header,
        'Opening Unit Balance: 0.000',
        ...lines,
        ...footer,
        'Folio No: 10000002',
      ]).schemes[0]!;
    const PLAIN = ['EX01-Example Fund - Growth - ISIN: INF000X01AA1(Advisor: DIRECT) Registrar : CAMS'];

    it('finds price and cost below the closing balance', () => {
      const footer = [
        'Closing Unit Balance: 100.000',
        'NAV on 24-Dec-2026: INR 10.0000',
        'Total Cost Value: 1,000.00',
        'Market Value on 24-Dec-2026: INR 1,000.00',
      ];
      expect(read(PLAIN, [ONE], footer)).toMatchObject({ price: 10_0000, cost: 1_000_00, problem: null });
    });

    it('keeps the name of the holder out, and the whole name of the fund', () => {
      const spaced = read(['127 EXGPG-Example Fund - Growth - ISIN: INF000X01AA1(Advisor: DIRECT) Registrar : CAMS']);
      expect(spaced.name).toBe('Example Fund - Growth');
      const unknown = read(['Example Fund - Growth - ISIN: INF000X01AA1 Registrar : CAMS']);
      expect(unknown.name).toBe('Example Fund - Growth');
      const middle = read([
        'EX01-Example Fund - IDCW - ISIN: INF000X01AA1 - Payout (Advisor: DIRECT) Registrar : CAMS',
      ]);
      expect(middle).toMatchObject({ name: 'Example Fund - IDCW - Payout', isin: 'INF000X01AA1' });
    });

    it('joins an ISIN that broke in two, but only when its check digit fits', () => {
      const broken = (end: string) =>
        read(['EX01-Example Fund - Growth - ISIN: INF000X Registrar : CAMS', `${end}(Advisor: DIRECT)`]);
      expect(broken('01AA3')).toMatchObject({ name: 'Example Fund - Growth', isin: 'INF000X01AA3', problem: null });
      expect(broken('01AA4').problem).toMatch(/no ISIN/);
    });

    it('knows a transfer plan of KFintech, and takes no balance for a payment', () => {
      const lines = [
        '05-Apr-2026 S T P In (1/12) 1,000.00 100.000 10.0000 100.000',
        '06-Apr-2026 ***Transmission of Units*** 100.000',
        '07-Apr-2026 ***Registration of Nominee***',
      ];
      expect(read(PLAIN, lines).entries.map(entry => entry.type)).toEqual(['switch_in']);
    });
  });

  it('refuses other files and summary statements', () => {
    expect(() => parseCas(['Some other PDF'])).toThrow(/does not look like/);
    expect(() => parseCas(HEAD('01-Apr-2026', '24-Dec-2026'))).toThrow(/detailed statement/);
  });
});

describe('numbers', () => {
  it('reads and multiplies without rounding errors', () => {
    expect(parseFixed('1,234.567', 4)).toBe(12_345_670);
    expect(parseFixed('(100.000)', 4)).toBe(-1_000_000);
    expect(parseFixed('1.23456', 4)).toBeNull();
    expect(parseFixed('abc', 2)).toBeNull();
    expect(valueOf(7_590_770, 582_500)).toBe(44_216_24);
    expect(valueOf(99_999_999_9999, 10_000_0000)).toBe(99_999_999_999_900);
  });

  const entry = (date: string, type: ReturnEntry['type'], units: number, amount: number): ReturnEntry => ({
    date,
    type,
    units,
    amount,
    text: '',
  });

  it('sells the oldest units first', () => {
    const history = [entry('2025-01-01', 'buy', 100, 1000), entry('2025-02-01', 'buy', 100, 2000)];
    expect(remainingCost([...history, entry('2025-03-01', 'sell', -150, -4000)])).toBe(1000);
    expect(remainingCost([...history, entry('2025-03-01', 'reversal', -100, -2000)])).toBe(1000);
    expect(remainingCost([entry('2025-01-01', 'opening', 100, 0), ...history])).toBeNull();
  });

  it('finds the yearly return', () => {
    const buy = flowsOf([entry('2025-01-01', 'buy', 100, 100_000)])!;
    expect(yearlyReturn(buy, 110_000, '2026-01-01')).toBe(10);
    expect(yearlyReturn(buy, 121_000, '2027-01-01')).toBe(10);
    expect(yearlyReturn(buy, 50_000, '2026-01-01')).toBe(-50);
    expect(yearlyReturn(buy, 110_000, '2025-02-01')).toBeNull();
    // Checked against the example in the documentation of Excel's XIRR, which gives 37.34%.
    const excel = [
      { date: '2008-01-01', amount: -10_000 },
      { date: '2008-03-01', amount: 2_750 },
      { date: '2008-10-30', amount: 4_250 },
      { date: '2009-02-15', amount: 3_250 },
      { date: '2009-04-01', amount: 2_750 },
    ];
    expect(yearlyReturn(excel, 0, '2009-04-01')).toBe(37.34);
  });
});

let db: Database;
let admin: Actor;

beforeAll(async () => {
  ({ db } = await createDatabase());
  admin = await createAdmin(db);
});

async function person(name: string) {
  const actor = await createMember(db, admin, name);
  const spaceId = await privateSpace(db, actor);
  const open = (accountName: string, kind: 'bank' | 'investment', openingBalance = 0) =>
    createAccount(db, actor, { spaceId, name: accountName, kind, holder: null, openingBalance, date: '2026-04-01' });
  const accountId = await open('Funds', 'investment', 10_000_00);
  const preview = (rows: string[], secret = SECRET) => previewCas(db, actor, secret, { accountId, rows });
  const run = (rows: string[], secret = SECRET) => importCas(db, actor, secret, { accountId, rows, indexes: [0] });
  const portfolio = () => getPortfolio(db, actor, 'all');
  const balance = async () => (await listAccounts(db, actor, 'all')).find(item => item.id === accountId)!.balance;
  return { actor, spaceId, accountId, open, preview, run, portfolio, balance };
}

describe('importing a statement', () => {
  it('shows it first, then saves value, cost and return', async () => {
    const { actor, preview, run, portfolio, balance } = await person('asha');
    expect(await preview(FULL)).toMatchObject({
      from: '2026-04-01',
      schemes: [{ folio: '0001', newEntries: 8, before: null, after: 7_590_770, value: 44_216_24, problem: null }],
    });
    expect((await portfolio()).holdings).toEqual([]);
    expect(await run(FULL)).toMatchObject({ funds: 1, entries: 8 });
    const { holdings, ...total } = await portfolio();
    // First SIP: 199.985 of 299.985 units are left. The other two are complete.
    const cost = 14_999_25 - Math.round((14_999_25 * 100) / 299.985) + 2 * 14_999_25;
    expect(holdings[0]).toMatchObject({ units: 7_590_770, value: 44_216_24, invested: cost, gain: 44_216_24 - cost });
    expect(total).toMatchObject({ value: 44_216_24, invested: cost, dailyPrices: true });
    expect(total.yearlyReturn).toBeGreaterThan(10);
    expect(await balance()).toBe(44_216_24);
    expect((await getToday(db, actor, 'all', '2026-12-26')).netWorth).toBe(44_216_24);
    expect((await listHoldingEntries(db, actor, holdings[0]!.id))[0]).toMatchObject({ date: '2026-10-05' });
  });

  it('never stores the folio number', async () => {
    const stored = JSON.stringify([await db.select().from(holding), await db.select().from(holdingEntry)]);
    expect(stored).not.toContain('10000001');
  });

  it('adds nothing twice, also when statements overlap', async () => {
    const { preview, run, portfolio } = await person('bala');
    await run([...HEAD('01-Apr-2026', '30-Jun-2026'), ...fund('0.000', [...APR, ...MAY], '591.233')]);
    const change = { before: 5_912_330, after: 7_590_770 };
    expect((await preview(FULL)).schemes[0]).toMatchObject({ newEntries: 4, problem: null, ...change });
    await run(FULL);
    expect((await preview(FULL)).schemes[0]).toMatchObject({ newEntries: 0, problem: null });
    await run(FULL);
    // An old statement again, after newer lines are there.
    const old = [...HEAD('01-Apr-2026', '30-Jun-2026'), ...fund('0.000', [...APR, ...MAY], '591.233', '1.0000')];
    expect((await preview(old)).schemes[0]).toMatchObject({ before: 7_590_770, after: 7_590_770, problem: null });
    await run(old);
    const { holdings } = await portfolio();
    expect(holdings).toHaveLength(1);
    expect(holdings[0]).toMatchObject({ units: 7_590_770, price: 582_500, statementTo: '2026-12-24' });
  });

  it('stops when months are missing in between', async () => {
    const { preview, run } = await person('chitra');
    await run([...HEAD('01-Apr-2026', '30-Apr-2026'), ...fund('0.000', APR, '299.985')]);
    const later = [...HEAD('01-Sep-2026', '24-Dec-2026'), ...fund('591.233', [...SEP, ...OCT], '759.077')];
    expect((await preview(later)).schemes[0]!.problem).toMatch(/months may be missing/);
    await expect(run(later)).rejects.toThrow(/months may be missing/);
  });

  it('starts from a balance, and fills in the past later', async () => {
    const { actor, preview, run, portfolio } = await person('deepa');
    await run([...HEAD('01-Sep-2026', '24-Dec-2026'), ...fund('591.233', [...SEP, ...OCT], '759.077')]);
    let [item] = (await portfolio()).holdings;
    expect(item).toMatchObject({ units: 7_590_770, invested: 39_923_25, yearlyReturn: null });

    const april = [...HEAD('01-Apr-2026', '30-Apr-2026'), ...fund('0.000', APR, '299.985')];
    expect((await preview(april)).schemes[0]!.problem).toMatch(/months may be missing/);

    const { id } = await run([...HEAD('01-Apr-2026', '30-Jun-2026'), ...fund('0.000', [...APR, ...MAY], '591.233')]);
    [item] = (await portfolio()).holdings;
    expect(item!.units).toBe(7_590_770);
    expect(item!.yearlyReturn).not.toBeNull();

    await undoCas(db, actor, id);
    [item] = (await portfolio()).holdings;
    expect(item).toMatchObject({ units: 7_590_770, invested: 39_923_25, yearlyReturn: null });
  });

  it('undoes the newest statement only, back to the balance before', async () => {
    const { actor, run, balance } = await person('esha');
    const first = await run([...HEAD('01-Apr-2026', '30-Apr-2026'), ...fund('0.000', APR, '299.985', '50.0000')]);
    const before = await balance();
    const second = await run(FULL);
    expect((await listHoldingImports(db, actor, 'fund')).map(item => item.canUndo)).toEqual([true, false]);
    await expect(undoCas(db, actor, first.id)).rejects.toThrow(/later imports/);
    await undoCas(db, actor, second.id);
    expect(await balance()).toBe(before);
    await undoCas(db, actor, first.id);
    expect(await balance()).toBe(10_000_00);
  });

  it('recognises a folio after the server secret changed', async () => {
    const { run, preview, portfolio } = await person('farah');
    await run(FULL);
    const other = 'another-secret-another-secret-another';
    expect((await preview(FULL, other)).schemes[0]).toMatchObject({ newEntries: 0, problem: null });
    await run(FULL, other);
    expect((await portfolio()).holdings).toHaveLength(1);
  });

  it('does not count the same folio in two accounts', async () => {
    const { actor, run, open } = await person('gita');
    await run(FULL);
    const second = await open('Other funds', 'investment');
    const { schemes } = await previewCas(db, actor, SECRET, { accountId: second, rows: FULL });
    expect(schemes[0]!.problem).toMatch(/already in another account/);
  });

  it('counts money added after the statement until the next one', async () => {
    const { actor, accountId, open, run, balance } = await person('hari');
    const bank = await open('Bank', 'bank', 50_000_00);
    const move = (date: string) =>
      addEntry(db, actor, {
        type: 'transfer',
        accountId: bank,
        toAccountId: accountId,
        amount: 5_000_00,
        date,
        description: 'SIP',
      });
    await move('2026-10-05');
    await run(FULL);
    expect(await balance()).toBe(44_216_24);
    await move('2026-12-25');
    expect(await balance()).toBe(49_216_24);
  });

  it('is only for editors of the space, in an investment account, and never for an assistant', async () => {
    const { actor, accountId, run, open } = await person('indu');
    const { id } = await run(FULL);
    const [item] = (await getPortfolio(db, actor, 'all')).holdings;
    const stranger = await createMember(db, admin, 'stranger');
    const input = { accountId, rows: FULL };
    await expect(previewCas(db, stranger, SECRET, input)).rejects.toMatchObject({ kind: 'missing' });
    await expect(listHoldingEntries(db, stranger, item!.id)).rejects.toMatchObject({ kind: 'missing' });
    await expect(undoCas(db, stranger, id)).rejects.toMatchObject({ kind: 'missing' });
    // A server admin is a stranger here too.
    await expect(listHoldingEntries(db, admin, item!.id)).rejects.toMatchObject({ kind: 'missing' });
    expect((await getPortfolio(db, stranger, 'all')).holdings).toEqual([]);
    await expect(previewCas(db, { ...actor, via: 'ai' }, SECRET, input)).rejects.toMatchObject({ kind: 'forbidden' });
    const bank = await open('Bank', 'bank');
    await expect(previewCas(db, actor, SECRET, { accountId: bank, rows: FULL })).rejects.toThrow(/investment account/);

    const family = await createFamilySpace(db, actor, 'Family');
    const shared = await createAccount(db, actor, {
      spaceId: family.id,
      name: 'Family funds',
      kind: 'investment',
      holder: null,
      openingBalance: 0,
      date: '2026-04-01',
    });
    const done = await importCas(db, actor, SECRET, { accountId: shared, rows: FULL, indexes: [0] });
    const invite = await access.createInvite(db, actor, APP_URL, { spaceId: family.id, role: 'viewer' });
    await access.acceptInvite(db, stranger, tokenOf(invite.url));
    expect((await getPortfolio(db, stranger, 'all')).holdings).toHaveLength(1);
    await expect(undoCas(db, stranger, done.id)).rejects.toMatchObject({ kind: 'forbidden' });
    expect((await listHoldingImports(db, stranger, 'fund'))[0]!.canUndo).toBe(false);
  });
});

describe('daily prices', () => {
  // The first line and the layout are AMFI's. The funds are made up.
  const list = (
    date: string,
    price: string
  ) => `Scheme Code;ISIN Div Payout/ ISIN Growth;ISIN Div Reinvestment;Scheme Name;Plan;Option;Net Asset Value;Date

Open Ended Schemes(Equity Scheme - Flexi Cap Fund)

Example Mutual Fund
100001;INF000X01AA1;-;Example Flexi Cap Fund;Direct Plan;Growth;${price};${date}
100002;INF000X01AB9;INF000X01AC7;Example Liquid Fund;Direct Plan;IDCW;1012.34567;${date}
100003;INF000X01AD5;-;Closed Fund;;;0.0000;${date}
100004;INF000X01AE3;-;No Price Fund;;;N.A.;${date}
`;

  it('finds wanted funds by either ISIN, and skips empty prices', () => {
    const wanted = new Set(['INF000X01AC7', 'INF000X01AD5', 'INF000X01AE3']);
    expect(parsePrices(list('24-Dec-2026', '1'), wanted)).toEqual([
      { isin: 'INF000X01AC7', date: '2026-12-24', price: 10_123_457 },
    ]);
    expect(() => parsePrices('<html>Down for maintenance</html>', wanted)).toThrow(/new layout/);
  });

  it('downloads only when turned on, once a day, and uses the newest price', async () => {
    const { run, portfolio } = await person('jaya');
    await run(FULL);
    let downloads = 0;
    const update = (day: string, price: string) =>
      updatePrices(
        db,
        async () => {
          downloads++;
          return list(day, price);
        },
        new Date(`${day.replace('Dec', '12').split('-').reverse().join('-')}T20:00:00Z`)
      );
    await setFeature(db, admin, 'fund_prices', false);
    await update('25-Dec-2026', '60.0000');
    expect(downloads).toBe(0);
    await setFeature(db, admin, 'fund_prices', true);
    await update('23-Dec-2026', '99.0000');
    expect((await portfolio()).holdings[0]).toMatchObject({ price: 582_500, priceDate: '2026-12-24' });
    await update('25-Dec-2026', '60.0000');
    await update('25-Dec-2026', '61.0000');
    expect(downloads).toBe(2);
    expect((await portfolio()).holdings[0]).toMatchObject({ price: 600_000, priceDate: '2026-12-25' });
    // Only funds that people hold are kept.
    expect(await db.select().from(fundPrice).where(eq(fundPrice.isin, 'INF000X01AB9'))).toEqual([]);
  });
});

describe('importing without an account', () => {
  const names = async (actor: Actor) =>
    (await listAccounts(db, actor, 'all')).filter(item => item.kind === 'investment').map(item => item.name);

  it('makes one with the import, and none while looking', async () => {
    const actor = await createMember(db, admin, 'nisha');
    const spaceId = await privateSpace(db, actor);
    const newAccount = { spaceId, name: 'Mutual funds', holder: null };
    const input = { newAccount, rows: FULL };
    expect((await previewCas(db, actor, SECRET, input)).schemes[0]).toMatchObject({ newEntries: 8, problem: null });
    expect(await names(actor)).toEqual([]);
    await importCas(db, actor, SECRET, { ...input, indexes: [0] });
    const made = (await listAccounts(db, actor, 'all')).find(item => item.kind === 'investment')!;
    const { value } = await getPortfolio(db, actor, 'all');
    expect(value).toBeGreaterThan(0);
    expect(made).toMatchObject({ name: 'Mutual funds', holds: 'fund', balance: value });
    expect((await getToday(db, actor, 'all', '2026-12-26')).netWorth).toBe(value);

    // The same folio cannot end up in a second account, so nothing counts twice.
    const again = await previewCas(db, actor, SECRET, input);
    expect(again.schemes[0]!.problem).toMatch('already in another account');
    await expect(importCas(db, actor, SECRET, { ...input, indexes: [0] })).rejects.toThrow('already in another');
    expect(await names(actor)).toEqual(['Mutual funds']);
  });

  it('gives a taken name a number, and wants exactly one place', async () => {
    const { actor, spaceId, accountId, open } = await person('omkar');
    await open('Mutual funds', 'investment');
    const newAccount = { spaceId, name: 'Mutual funds', holder: 'Papa' };
    await importCas(db, actor, SECRET, { newAccount, rows: FULL, indexes: [0] });
    expect(await names(actor)).toContain('Mutual funds 2');
    for (const place of [{}, { accountId, newAccount }])
      await expect(previewCas(db, actor, SECRET, { ...place, rows: FULL })).rejects.toThrow('Choose an account');
    const stranger = await createMember(db, admin, 'ravi');
    await expect(previewCas(db, stranger, SECRET, { newAccount, rows: FULL })).rejects.toMatchObject({
      kind: 'missing',
    });
  });
});
