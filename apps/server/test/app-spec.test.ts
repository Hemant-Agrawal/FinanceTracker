import { authPasskey } from '@/db/schema';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createOTP } from '@better-auth/utils/otp';
import { base32 } from '@better-auth/utils/base32';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { z } from 'zod';
import type { Gmail } from '@/core/gmail';
import { appSpec, OPERATIONS } from '@/http/app-spec';
import { SPEC_FILE, specText } from '../dev/api-spec';
import { routesOf, startServer, type Answer, type Person, type Server } from './server';

type Json = Record<string, unknown>;
const spec = appSpec();

/** Every part of the description that is an object, with the place it is in. */
function* objectsIn(value: unknown, place = ''): Generator<[string, Json]> {
  if (value === null || typeof value !== 'object') return;
  if (!Array.isArray(value)) yield [place, value as Json];
  for (const [key, item] of Object.entries(value)) yield* objectsIn(item, `${place}/${key}`);
}
const everything = [...objectsIn(spec)];

describe('the description of the app routes', () => {
  it('is up to date. If not, run: npm run api:spec', async () => {
    expect(await readFile(SPEC_FILE, 'utf8')).toBe(await specText());
  });

  it('uses only what OpenAPI 3.0 knows, and gives every object a name', () => {
    expect(spec.openapi).toMatch(/^3\.0\./);
    for (const [place, part] of everything) {
      for (const word of ['const', '$defs', 'prefixItems', 'propertyNames', 'anyOf', 'oneOf']) {
        expect(part, place).not.toHaveProperty(word);
      }
      if (typeof part.$ref === 'string') {
        // Anything next to a reference is ignored in 3.0.
        expect(Object.keys(part), place).toEqual(['$ref']);
        const [, , kind, name] = part.$ref.split('/');
        expect((spec.components as unknown as Record<string, Json>)[kind!], place).toHaveProperty([name!]);
      }
      if (part.type === 'object' && part.properties) expect(place).toMatch(/^\/components\/schemas\/\w+$/);
      if (Array.isArray(part.enum)) expect(place).toMatch(/^\/components\/schemas\/\w+$/);
      // Money is never a decimal, only a yearly return is, and a day never a moment in a timezone.
      if (!place.endsWith('/yearlyReturn')) expect(part.type, place).not.toBe('number');
      expect(['date', 'date-time'], place).not.toContain(part.format);
    }
    expect(new Set(OPERATIONS.map(({ id }) => id)).size).toBe(OPERATIONS.length);
  });
});

describe('the app routes', () => {
  let server: Server;
  let friend: Person;
  /** Stands in for the text recognition, which is a program of its own. */
  const recognition = createServer((request, response) => {
    const page = { width: 100, height: 20, words: [] };
    response.end(JSON.stringify(request.url === '/ping' ? { name: 'richebutler-ml' } : page));
  });
  const line = { date: '2026-11-05', description: 'TEA STALL', direction: 'out', amount: '40.00', balance: null };
  /** One mail with a statement, from a Google that is made up. */
  const gmail: Gmail = {
    exchange: async () => ({ refreshToken: 'lasting', token: 'short' }),
    open: async () => 'short',
    addressOf: async () => 'me@example.test',
    list: async (_, search) => ({ ids: search.includes('filename:pdf') ? ['mail'] : [] }),
    get: async id => ({
      id,
      internalDate: String(Date.now()),
      payload: {
        mimeType: 'multipart/mixed',
        headers: [
          { name: 'From', value: 'eCAS@cdslstatement.com' },
          { name: 'Subject', value: 'Consolidated Account Statement' },
          {
            name: 'Authentication-Results',
            value: 'mx.google.com; dkim=pass header.i=@cdslstatement.com; dmarc=pass header.from=cdslstatement.com',
          },
        ],
        parts: [{ mimeType: 'application/pdf', filename: 'CAS.pdf', body: { attachmentId: 'file' } }],
      },
    }),
    file: async () => Buffer.from('%PDF-made up'),
    revoke: async () => {},
  };
  beforeAll(async () => {
    await new Promise<void>(done => recognition.listen(0, '127.0.0.1', done));
    const ML_URL = `http://127.0.0.1:${(recognition.address() as AddressInfo).port}`;
    server = await startServer(null, { ML_URL, askModel: async () => ({ transactions: [line] }), gmail });
    friend = await server.join('friend');
    await server.admin.call('POST', '/api/connections', { email: friend.email });
    const [asked] = (await friend.call('GET', '/api/connections')).body as { id: string }[];
    await friend.call('POST', `/api/connections/${asked!.id}`, { accept: true });
  });
  afterAll(async () => {
    recognition.close();
    await server.app.close();
  });

  const tried = new Set<string>();
  /** Checks an answer against the description, also for what it does not mention. */
  function check<T = Json>(id: string, { status, body }: Answer): T {
    tried.add(id);
    const operation = OPERATIONS.find(item => item.id === id)!;
    expect(status, id).toBe(operation.status);
    if (operation.answer) {
      const read = (operation.answer as z.ZodType).parse(body);
      // The login library answers more than the app uses.
      if (operation.tag !== 'Login' || id === 'getMe') expect(read, id).toEqual(body);
    }
    return body as T;
  }

  it('are the ones in the controllers, with the same checks', () => {
    const routes = routesOf(server.app);
    for (const { path, method, query, body } of OPERATIONS.filter(item => !item.path.startsWith('/api/auth/'))) {
      const name = `${method.toUpperCase()} ${path}`;
      const route = routes.find(item => item.name.replace(/:(\w+)/g, '{$1}') === name);
      expect(route, name).toBeDefined();
      expect(route!.query, name).toBe(query);
      expect(route!.body, name).toBe(body);
    }
  });

  it('answer as described', async () => {
    const { visitor, admin } = server;
    const today = new Date().toISOString().slice(0, 10);
    const { spaceId, call } = admin;
    check('getServerStatus', await visitor('GET', '/api/status'));
    const question = `user=${admin.id}&nonce=0123456789abcdef`;
    check('getHomeProof', await visitor('GET', `/api/home-proof?${question}`));
    check('getHomeKey', await call('GET', '/api/home-key'));
    check('getMe', await call('GET', '/api/me'));
    check('listCategories', await call('GET', `/api/spaces/${spaceId}/categories/all`));
    const names = check<{ expense: string[]; income: string[] }>(
      'listCategoryNames',
      await call('GET', `/api/spaces/${spaceId}/categories`)
    );

    const open = async (name: string, more: Json = {}) => {
      const body = { spaceId, name, kind: 'bank', openingBalance: 500_000, date: today, ...more };
      return check<{ id: string }>('addAccount', await call('POST', '/api/accounts', body)).id;
    };
    const bank = await open('Bank');
    const dollars = await open('Dollars', { currency: 'USD', rate: 92_900_000 });
    const accounts = check<Json[]>('listAccounts', await call('GET', '/api/accounts?space=all'));
    expect(accounts.find(account => account.id === dollars)!.foreign).toMatchObject({ currency: 'USD', decimals: 2 });

    const expense = { type: 'expense', accountId: bank, amount: 12_550, date: today, description: 'Lunch' };
    const parts = names.expense.slice(0, 2).map((category, index) => ({ category, amount: index ? 2_550 : 10_000 }));
    const add = async (body: Json) =>
      check<{ id: string }>('addTransaction', await call('POST', '/api/transactions', body)).id;
    const picture = Buffer.from('iVBORw0KGgoAAAANSUhEUg==', 'base64');
    expect((await call('PUT', '/api/me/picture', picture)).status).toBe(204);
    check('getPicture', await call('GET', `/api/pictures/${admin.id}`));
    const lunch = await add({ ...expense, category: names.expense[0] });
    await add({ ...expense, parts, tags: ['Trip'] });
    await add({ ...expense, accountId: dollars, category: names.expense[0] });
    await add({ ...expense, type: 'income', category: names.income[0] });
    await add({ ...expense, type: 'transfer', toAccountId: dollars, toAmount: 100 });
    expect(
      (await call('POST', `/api/transactions/${lunch}/refunds`, { amount: 50, date: today, accountId: bank })).status
    ).toBeLessThan(300);
    const bill = { name: 'Power', kind: 'bill', amount: 90_000, accountId: bank, category: names.expense[0] };
    const due = { ...bill, frequency: 'monthly', nextDue: today, remindDaysBefore: 3 };
    expect((await call('POST', '/api/bills', due)).status).toBeLessThan(300);

    check(
      'updateTransaction',
      await call('PUT', `/api/transactions/${lunch}`, { ...expense, category: names.expense[1] })
    );
    const list = check<{ rows: Json[]; total: number }>(
      'listTransactions',
      await call('GET', `/api/transactions?type=all&account=${bank}&account=${dollars}&review=false&pageSize=50`)
    );
    const tags = check<Json[]>('listTags', await call('GET', '/api/tags?space=all'));
    expect(tags).toMatchObject([{ name: 'Trip', count: 1 }]);
    for (const key of ['foreign', 'received', 'parts', 'refundOf']) {
      expect(
        list.rows.some(row => row[key]),
        key
      ).toBe(true);
    }
    const summary = check<{ dues: Json[]; recent: Json[] }>('getToday', await call('GET', `/api/today?today=${today}`));
    expect(summary.dues).toHaveLength(1);

    const budget = { spaceId, category: names.expense[0]!, amount: 100_000, carry: true };
    check('setBudget', await call('PUT', '/api/budgets', budget));
    check('setBudget', await call('PUT', '/api/budgets', { ...budget, category: null }));
    const [all, one] = check<Json[]>('listBudgets', await call('GET', `/api/budgets?today=${today}`));
    expect([all!.category, one!.category]).toEqual([null, budget.category]);
    check('removeBudget', await call('DELETE', `/api/budgets/${one!.id as string}`));
    const [year, month] = today.split('-').map(Number) as [number, number];
    const earlier = new Date(Date.UTC(year, month - 2, 15)).toISOString().slice(0, 10);
    await add({ ...expense, date: earlier, category: names.expense[0] });
    const usual = check<Json[]>(
      'listUsualSpending',
      await call('GET', `/api/budgets/usual?space=${spaceId}&today=${today}`)
    );
    expect(usual).toHaveLength(1);
    const worth = check<{ owned: Json[] }>('getNetWorth', await call('GET', '/api/net-worth?space=all'));
    expect(worth.owned).toMatchObject([{ key: 'cash', items: [{}, {}] }]);
    const points = check<Json[]>(
      'getNetWorthHistory',
      await call('GET', `/api/net-worth/history?today=${today}&range=1m`)
    );
    expect(points.length).toBeGreaterThan(1);

    check('listMembers', await call('GET', `/api/spaces/${spaceId}/members`));
    const rent = { ...due, name: 'Rent' };
    check('addBill', await call('POST', '/api/bills', rent));
    const bills = check<Json[]>('listBills', await call('GET', '/api/bills'));
    const rentId = bills.find(item => item.name === 'Rent')!.id as string;
    check('updateBill', await call('PUT', `/api/bills/${rentId}`, { ...rent, amount: 12_550 }));
    const matches = check<Json[]>('listBillMatches', await call('GET', `/api/bills/${rentId}/matches`));
    expect(matches.length).toBeGreaterThan(0);
    const payment = { dueDate: today, transactionId: matches[0]!.id };
    check('payBill', await call('POST', `/api/bills/${rentId}/pay`, payment));
    check('undoPayment', await call('POST', `/api/bills/${rentId}/undo`, { dueDate: today }));
    check(
      'payBill',
      await call('POST', `/api/bills/${rentId}/pay`, { dueDate: today, amount: 9_000, date: today, accountId: bank })
    );
    check('undoPayment', await call('POST', `/api/bills/${rentId}/undo`, { dueDate: today }));
    check('skipPayment', await call('POST', `/api/bills/${rentId}/skip`, { dueDate: today }));
    const [skipped] = check<Json[]>('listBills', await call('GET', '/api/bills')).filter(item => item.id === rentId);
    expect(skipped!.last).toEqual({ dueDate: today, status: 'skipped' });
    check('removeBill', await call('DELETE', `/api/bills/${rentId}`));
    check('restoreBill', await call('POST', `/api/bills/${rentId}/restore`));

    const goal = { name: 'Trip', target: 400_000, targetDate: null, accountIds: [] };
    check('addGoal', await call('POST', '/api/goals', { ...goal, spaceId }));
    const listGoals = async () => check<Json[]>('listGoals', await call('GET', `/api/goals?today=${today}`));
    const goalId = (await listGoals())[0]!.id as string;
    const entry = { date: today, person: 'Asha', amount: 5_000 };
    check('addGoalEntry', await call('POST', `/api/goals/${goalId}/entries`, entry));
    const [kept] = check<Json[]>('listGoalEntries', await call('GET', `/api/goals/${goalId}/entries`));
    check('removeGoalEntry', await call('DELETE', `/api/goals/${goalId}/entries/${kept!.id as string}`));
    check('updateGoal', await call('PUT', `/api/goals/${goalId}`, { ...goal, accountIds: [bank] }));
    expect(await listGoals()).toMatchObject([{ accounts: [{ name: 'Bank' }] }]);
    check('finishGoal', await call('PUT', `/api/goals/${goalId}/finished`, { finished: true }));

    const purchase = { accountId: bank, amount: 9_000_000, date: today, today };
    check('checkPurchase', await call('POST', '/api/calendar/purchase', purchase));
    await call('POST', '/api/bills', { ...due, name: 'Deposit for the flat', amount: 90_000_000 });
    const calendar = check<{ short: Json[]; items: Json[] }>(
      'getCalendar',
      await call('GET', `/api/calendar?month=${today.slice(0, 7)}&today=${today}`)
    );
    expect(calendar.short).toHaveLength(1);
    expect(calendar.items.length).toBeGreaterThan(1);
    const milestones = `/api/calendar/milestones?from=${earlier}&to=${today}&today=${today}`;
    expect(check<Json[]>('listMilestones', await call('GET', milestones)).length).toBeGreaterThan(0);
    check('removeGoal', await call('DELETE', `/api/goals/${goalId}`));

    const details = { maturesOn: null, maturityValue: null };
    const asset = { ...details, date: earlier, value: 10_000_000, invested: null };
    const addAsset = async (body: Json) =>
      check<{ accountId: string }>('addAsset', await call('POST', '/api/assets', body)).accountId;
    const deposit = await addAsset({ ...asset, kind: 'fd', target: { spaceId, name: 'Deposit' }, rate: 710 });
    const loanKind = { kind: 'home_loan', rate: 850, monthly: 1_000_000, provider: 'A bank' };
    const loan = await addAsset({ ...asset, ...loanKind, target: { spaceId, name: 'Home loan' } });
    const shares = await open('Shares', { kind: 'investment' });
    check('updateAsset', await call('PUT', `/api/assets/${deposit}`, { ...details, kind: 'fd', maturesOn: today }));
    const newValue = { date: today, value: 10_100_000, invested: 10_000_000 };
    check('setAssetValue', await call('POST', `/api/assets/${deposit}/values`, newValue));
    const values = check<Json[]>('listAssetValues', await call('GET', `/api/assets/${deposit}/values`));
    expect(values).toHaveLength(2);
    check('removeAssetValue', await call('DELETE', `/api/assets/${deposit}/values/${earlier}`));
    const close = { date: today, payout: { toAccountId: bank, amount: 10_100_000 } };
    check('closeAsset', await call('POST', `/api/assets/${deposit}/close`, close));
    check('reopenAsset', await call('POST', `/api/assets/${deposit}/reopen`));
    expect(check<Json[]>('listAssets', await call('GET', '/api/assets'))).toHaveLength(2);

    const bought = { type: 'buy', date: earlier, units: 100_000, price: 1_500_000 };
    const trade = { target: { accountId: shares, symbol: 'INFY' }, entry: bought };
    check('addHoldingEntry', await call('POST', '/api/investments/entries', trade));
    const { holdings } = check<{ holdings: Json[] }>('getPortfolio', await call('GET', '/api/investments'));
    const holdingId = holdings[0]!.id as string;
    for (const entry of [
      { type: 'split', date: today, from: 1, to: 5 },
      { type: 'payout', date: today, amount: 5_000 },
    ]) {
      check('addHoldingEntry', await call('POST', '/api/investments/entries', { target: { holdingId }, entry }));
    }
    check(
      'setPrices',
      await call('PUT', '/api/investments/prices', { date: today, prices: [{ holdingId, price: 400_000 }] })
    );
    check(
      'getHoldingTax',
      await call('GET', `/api/investments/holdings/${holdingId}/tax?today=${today}&kind=equity&incomeRate=3000&used=0`)
    );
    const entries = check<Json[]>('listHoldingEntries', await call('GET', `/api/investments/holdings/${holdingId}`));
    const split = entries.find(item => item.type === 'split')!.id as string;
    check('removeHoldingEntry', await call('DELETE', `/api/investments/holdings/${holdingId}/entries/${split}`));

    const paid = await add({ ...expense, category: names.expense[0] });
    const kind = (value: string | null) =>
      call('PUT', `/api/transactions/${paid}/loan-payment`, { loanId: loan, kind: value });
    check('setLoanPayment', await kind('emi'));
    const payments = check<Json[]>('listLoanPayments', await call('GET', `/api/loans/${loan}/payments`));
    expect(payments).toMatchObject([{ kind: 'emi' }]);
    check('setLoanPayment', await kind(null));
    const loans = check<{ loans: Json[] }>('listLoans', await call('GET', `/api/loans?today=${today}`));
    expect(loans.loans).toMatchObject([{ name: 'Home loan', plan: {} }]);
    const steps = check<Json[]>('listLoanSteps', await call('GET', `/api/loans/${loan}/steps?today=${today}`));
    expect(steps.length).toBeGreaterThan(5);
    const extra = { today, once: 1_000_000, afterMonths: 0, monthly: 0, keep: 'emi', feeRate: 0 };
    check('checkPrepayment', await call('POST', `/api/loans/${loan}/prepayment`, extra));
    check('removeAsset', await call('DELETE', `/api/assets/${deposit}`));
    const last = await add({ ...expense, category: names.expense[0] });
    check('deleteTransaction', await call('DELETE', `/api/transactions/${last}`));

    check('listCurrencies', await call('GET', '/api/currencies'));
    check('setAccountRate', await call('PUT', `/api/accounts/${dollars}/rate`, { rate: 93_000_000, date: today }));
    const { balance } = check<{ balance: number }>(
      'getAccountBalance',
      await call('GET', `/api/accounts/${bank}/balance?date=${today}`)
    );
    check('lockAccount', await call('PUT', `/api/accounts/${bank}/lock`, { date: today, balance }));
    check('unlockAccount', await call('DELETE', `/api/accounts/${bank}/lock`));
    check('setAccountEndings', await call('PUT', `/api/accounts/${bank}/endings`, { endings: ['1234'] }));
    const wallet = await open('Purse', { kind: 'cash' });
    check('setCash', await call('PUT', `/api/accounts/${wallet}/cash`, { balance: 20_000 }));

    const bankDetails = { kind: 'account', label: 'Bank', accountId: bank };
    const numbers = { accountNumber: '50100123456789', ifsc: 'HDFC0001234' };
    // What belongs to a card is never kept with an account, or the other way round.
    const saved = check<{ id: string }>(
      'addVaultItem',
      await call('POST', '/api/vault', { ...bankDetails, fields: { ...numbers, number: '4111 1111 1111 1111' } })
    );
    expect(check('revealVaultItem', await call('POST', `/api/vault/${saved.id}/reveal`))).toEqual(numbers);
    const card = { kind: 'card', label: 'Card', accountId: null, cardType: 'debit' };
    const cardFields = { number: '4111 1111 1111 1111', expiry: '08/29', ifsc: 'HDFC0001234' };
    const { id: cardId } = check<{ id: string }>(
      'addVaultItem',
      await call('POST', '/api/vault', { ...card, fields: cardFields })
    );
    expect((await call('POST', `/api/vault/${cardId}/reveal`)).body).toEqual({
      number: '4111111111111111',
      expiry: '08/29',
    });
    check('updateVaultItem', await call('PUT', `/api/vault/${cardId}`, { ...card, label: 'Blue', fields: cardFields }));
    expect(check<Json[]>('listContacts', await call('GET', '/api/contacts'))).toHaveLength(1);
    const expiresAt = new Date(Date.now() + 86_400_000).toISOString();
    const people = [{ userId: friend.id, expiresAt }];
    check('shareVaultItem', await call('PUT', `/api/vault/${cardId}/shares`, { shares: people }));
    const vault = check<Json[]>('listVault', await call('GET', '/api/vault'));
    expect(vault.find(item => item.id === cardId)).toMatchObject({ label: 'Blue', shares: [{ expiresAt }] });
    const access = check<Json[]>('listVaultAccess', await call('GET', `/api/vault/${cardId}/access`));
    expect(access.length).toBeGreaterThan(2);
    check('removeVaultItem', await call('DELETE', `/api/vault/${cardId}`));

    const visa = await open('Visa', { kind: 'card', openingBalance: 0 });
    const rule = { label: 'Dining', categories: [names.expense[0]], texts: ['Swiggy'], earn: 4, per: 10_000 };
    const plan = {
      kind: 'points',
      earn: 1,
      per: 10_000,
      statementDay: null,
      cap: null,
      pointValue: 2_500,
      validMonths: 24,
      rules: [{ ...rule, cap: 500, baseAfterCap: true }],
    };
    check('saveRewardPlan', await call('PUT', `/api/rewards/${visa}`, plan));
    const visit = { kind: 'lounge', label: '2 visits', spend: 5_000_000, period: 'quarter', worth: null };
    const terms = { statementDay: 15, annualFee: 50_000, feeDate: earlier, skipsUnrewarded: true, goals: [visit] };
    check('saveCardTerms', await call('PUT', `/api/rewards/${visa}/terms`, terms));
    await add({ ...expense, accountId: visa, amount: 100_000, category: names.expense[0] });
    const welcome = { date: today, kind: 'received', amount: 500, cycle: null, expiresOn: null };
    const { id: pointsId } = check<{ id: string }>(
      'addRewardEntry',
      await call('POST', `/api/rewards/${visa}/entries`, welcome)
    );
    check('listRewardEntries', await call('GET', `/api/rewards/${visa}/entries`));
    const cards = check<Json[]>('listRewards', await call('GET', `/api/rewards?today=${today}`));
    expect(cards.find(item => item.accountId === visa)).toMatchObject({
      now: { earned: 40 },
      points: { balance: 500, next: { amount: 500 } },
    });
    const overview = check<Json>('getCardOverview', await call('GET', `/api/rewards/${visa}/overview?today=${today}`));
    expect(overview).toMatchObject({ goals: [{ isReached: false }] });
    check('listRewardCycles', await call('GET', `/api/rewards/${visa}/cycles?today=${today}`));
    const best = `/api/rewards/best?today=${today}&amount=100000&category=${encodeURIComponent(names.expense[0]!)}`;
    expect(check<Json[]>('listBestCards', await call('GET', best))).toMatchObject([{ earned: 40, left: 460 }]);
    check('removeRewardEntry', await call('DELETE', `/api/rewards/entries/${pointsId}`));
    check('removeRewardPlan', await call('DELETE', `/api/rewards/${visa}`));

    // Mistakes are described too.
    for (const [status, answer] of [
      [400, await call('GET', '/api/today')],
      [401, await visitor('GET', '/api/me')],
      [404, await call('DELETE', `/api/transactions/${spaceId}`)],
    ] as const) {
      expect(answer.status).toBe(status);
      expect(answer.body).toEqual({ message: expect.any(String) });
    }
    // It asks for everything once, which is more than a hundred requests.
  }, 30_000);

  it('split with friends and family as described', async () => {
    const { spaceId, call } = server.admin;
    const today = new Date().toISOString().slice(0, 10);
    const made = (body: unknown) => (body as { id: string }).id;
    const account = { spaceId, name: 'Split bank', kind: 'bank', openingBalance: 500_000, date: today };
    const bank = made((await call('POST', '/api/accounts', account)).body);
    const people = { people: ['Ravi'], contactIds: [] };
    const trip = check<{ id: string }>(
      'addGroup',
      await call('POST', '/api/splitting/groups', { ...people, name: 'Goa' })
    ).id;
    const group = `/api/splitting/groups/${trip}`;
    const { id: extra } = check<{ id: string }>(
      'addGroupPerson',
      await call('POST', `${group}/people`, { name: 'Uma' })
    );
    check('removeGroupPerson', await call('DELETE', `${group}/people/${extra}`));
    type Group = { me: string; people: { id: string; name: string }[]; debts: Json[] };
    const { me, people: all } = check<Group>('getGroup', await call('GET', group));
    const ravi = all.find(person => person.id !== me)!.id;

    const dinner = { date: today, description: 'Dinner', amount: 90_000, category: 'Eating out', paidById: me };
    const parts = [
      { personId: me, value: 1 },
      { personId: ravi, value: 2 },
    ];
    const add = async (body: Json) =>
      check<{ id: string }>('addSharedEntry', await call('POST', `${group}/entries`, body)).id;
    const dinnerId = await add({ ...dinner, split: { type: 'equal', personIds: [me, ravi] }, accountId: bank });
    const changed = { ...dinner, split: { type: 'parts', parts }, accountId: null };
    check('updateSharedEntry', await call('PUT', `/api/splitting/entries/${dinnerId}`, changed));
    const tooMany = { type: 'parts', parts: [{ personId: me, value: 1001 }] };
    expect((await call('POST', `${group}/entries`, { ...dinner, split: tooMany, accountId: null })).status).toBe(400);
    const paid = await add({ date: today, amount: 10_000, fromId: ravi, toId: me, accountId: null });
    const money = `/api/splitting/entries/${paid}/money`;
    const income = {
      type: 'income',
      accountId: bank,
      amount: 10_000,
      date: today,
      description: 'UPI',
      category: 'Salary',
    };
    await call('POST', '/api/transactions', income);
    const matches = check<Json[]>('listMoneyMatches', await call('GET', `/api/splitting/entries/${paid}/matches`));
    expect(matches).toHaveLength(1);
    // A wrong transaction is a mistake, and never "no account".
    expect((await call('PUT', money, { transactionId: 'x' })).status).toBe(400);
    check('recordOwnMoney', await call('PUT', money, { transactionId: matches[0]!.id }));
    check('forgetOwnMoney', await call('DELETE', money));
    check('recordOwnMoney', await call('PUT', money, {}));
    const list = check<{ rows: Json[] }>('listSharedEntries', await call('GET', `${group}/entries?pageSize=5`));
    expect(list.rows).toHaveLength(2);
    expect(list.rows.find(row => row.id === paid)).toMatchObject({ money: 'done' });
    const friends = check<Json[]>('listFriends', await call('GET', '/api/splitting/friends'));
    expect(friends).toMatchObject([{ name: 'Ravi', balance: 50_000 }]);
    const between = `/api/splitting/between?friend=${encodeURIComponent(friends[0]!.key as string)}`;
    expect(check<{ rows: Json[] }>('listBetween', await call('GET', between)).rows).toHaveLength(2);
    check('deleteSharedEntry', await call('DELETE', `/api/splitting/entries/${dinnerId}`));
    check('restoreSharedEntry', await call('POST', `/api/splitting/entries/${dinnerId}/restore`));
    expect(check('listGroups', await call('GET', '/api/splitting/groups'))).toMatchObject([{ balance: 50_000 }]);

    const target = { spaceId: trip, role: 'editor' };
    check('addInvite', await call('POST', '/api/invites', { target: { ...target, personId: ravi } }));
    check('inviteContact', await call('POST', '/api/contacts/invite', { ...target, userId: friend.id }));
    const [asked] = (await friend.call('GET', '/api/invitations')).body as Json[];
    await friend.call('POST', `/api/invitations/${asked!.id as string}`, { accept: true });
    check('removeMember', await call('DELETE', `/api/spaces/${trip}/members/${friend.id}`));
    const { id: pair } = check<{ id: string }>('findGroupWith', await call('POST', '/api/splitting/with', people));
    check('deleteGroup', await call('DELETE', `/api/splitting/groups/${pair}`));

    const family = made((await call('POST', '/api/spaces', { name: 'Home', members: [] })).body);
    const shop = { ...income, type: 'expense', category: 'Groceries', description: 'Shop' };
    const shopId = made((await call('POST', '/api/transactions', shop)).body);
    check('shareWithFamily', await call('PUT', `/api/transactions/${shopId}/family`, { familyId: family }));
    check('takeBackFromFamily', await call('DELETE', `/api/transactions/${shopId}/family`));
  });

  it('connect people and share a family space as described', async () => {
    const { call } = server.admin;
    check('disconnect', await call('DELETE', `/api/contacts/${friend.id}`));
    check('askToConnect', await call('POST', '/api/connections', { email: friend.email }));
    const mine = check<Json[]>('listConnectionRequests', await call('GET', '/api/connections'));
    expect(mine).toMatchObject([{ isMine: true, name: null }]);
    check('takeBackConnection', await call('DELETE', `/api/connections/${mine[0]!.id as string}`));
    await call('POST', '/api/connections', { email: friend.email });
    const [asked] = check<Json[]>('listConnectionRequests', await friend.call('GET', '/api/connections'));
    check('answerConnection', await friend.call('POST', `/api/connections/${asked!.id as string}`, { accept: true }));

    const members = [{ userId: friend.id, role: 'viewer' }];
    const { id: family } = check<{ id: string }>(
      'addSpace',
      await call('POST', '/api/spaces', { name: 'Us', members })
    );
    const [invited] = check<Json[]>('listInvitations', await friend.call('GET', '/api/invitations'));
    expect(invited).toMatchObject({ spaceName: 'Us', kind: 'family' });
    check('answerInvitation', await friend.call('POST', `/api/invitations/${invited!.id as string}`, { accept: true }));
    const member = `/api/spaces/${family}/members/${friend.id}`;
    check('changeMemberRole', await call('PATCH', member, { role: 'editor' }));
    await call('DELETE', member);

    const link = (await call('POST', '/api/invites', { target: { spaceId: family, role: 'viewer' } })).body as Json;
    const token = (link.url as string).split('#')[1];
    expect(check('checkLink', await friend.call('POST', '/api/links/check', { token }))).toMatchObject({
      kind: 'invite',
    });
    check('acceptInvite', await friend.call('POST', '/api/links/accept', { token }));
  });

  it('hand over to family as described', async () => {
    const { call } = server.admin;
    const fields = { nominee: 'Ravi', papers: 'Blue folder' };
    const note = { id: null, accountId: null, title: 'Locker', fields };
    const { id } = check<{ id: string }>('saveHandoverNote', await call('PUT', '/api/handover/notes', note));
    check('saveHandoverPlan', await call('PUT', '/api/handover/plan', { letter: 'Call Ravi.', showAmounts: true }));
    const trustee = `/api/handover/trustees/${friend.id}`;
    check('saveTrustee', await call('PUT', trustee, { waitDays: 7 }));
    const mine = `/api/handover/from/${server.admin.id}`;
    check('askForHandover', await friend.call('POST', `${mine}/ask`));
    check('takeBackHandover', await friend.call('DELETE', `${mine}/ask`));
    await friend.call('POST', `${mine}/ask`);
    expect(check('getHandover', await call('GET', '/api/handover'))).toMatchObject({
      trustees: [{ state: 'waiting' }],
    });
    check('answerHandover', await call('POST', `${trustee}/answer`, { allow: true }));
    check('getHandover', await friend.call('GET', '/api/handover'));
    const content = check<{ items: Json[] }>('readHandover', await friend.call('POST', `${mine}/read`));
    expect(content.items).toContainEqual(expect.objectContaining({ noteId: id, name: 'Locker' }));
    check('previewHandover', await call('POST', '/api/handover/preview'));
    check('removeTrustee', await call('DELETE', trustee));
    check('removeHandoverNote', await call('DELETE', `/api/handover/notes/${id}`));
  });

  it('report, chart and check as described', async () => {
    const { call } = server.admin;
    const today = '2026-12-31';
    for (const period of ['month', 'fy', 'year']) {
      check('getReport', await call('GET', `/api/report?space=all&period=${period}&day=${today}&today=${today}`));
    }
    const card = {
      source: 'entries',
      measure: 'spent',
      group: 'month',
      split: 'category',
      look: 'columns',
      compare: true,
    };
    const page = { period: 'last_6_months', space: 'all', today, compare: true };
    check('getCardData', await call('POST', '/api/dashboards/card', { card, ...page }));
    const worth = { source: 'net_worth' };
    check('getCardData', await call('POST', '/api/dashboards/card', { card: worth, ...page, compare: false }));
    const place = { id: crypto.randomUUID(), x: 0, y: 0, w: 6, h: 7 };
    const made = { name: 'Mine', period: 'this_month', cards: [{ ...card, ...place }] };
    const { id } = check<{ id: string }>('addDashboard', await call('POST', '/api/dashboards', made));
    check('listDashboards', await call('GET', '/api/dashboards'));
    const saved = check<Json>('getDashboard', await call('GET', `/api/dashboards/${id}`));
    check('saveDashboard', await call('PUT', `/api/dashboards/${id}`, { ...saved, name: 'Ours' }));
    expect((await call('PUT', `/api/dashboards/${id}`, saved)).status).toBe(409);
    check('removeDashboard', await call('DELETE', `/api/dashboards/${id}`));

    const found = check<{ findings: Json[] }>(
      'getBankCheck',
      await call('GET', `/api/checks?space=all&today=${today}`)
    );
    expect(found.findings).toEqual(expect.any(Array));
    const { spaceId } = server.admin;
    check('setFindingDone', await call('PUT', '/api/checks/done', { spaceId, key: 'made-up', done: true }));
    const bank = { spaceId, name: 'Savings for the rate', kind: 'bank', openingBalance: 0, date: today };
    const account = (await call('POST', '/api/accounts', bank)).body as { id: string };
    check('setSavingsRate', await call('PUT', `/api/checks/rates/${account.id}`, { rate: 300 }));
    check('getBankCheck', await call('GET', `/api/checks?space=all&today=${today}`));
  });

  it('answer as described for what waits for a look, files, statements and their passwords', async () => {
    const { spaceId, call } = server.admin;
    const today = new Date().toISOString().slice(0, 10);
    const bank = { spaceId, name: 'Account to check', kind: 'bank', openingBalance: 0, date: today };
    const account = (await call('POST', '/api/accounts', bank)).body as { id: string };
    const text = `Date,Narration,Debit,Credit\n${today},EXAMPLE SHOP,100.00,\n${today},EXAMPLE CAFE,50.00,`;
    const seen = (await call('POST', '/api/imports/preview', { accountId: account.id, text })).body as {
      mapping: Json;
      rows: { line: number; suggestion: Json }[];
    };
    const choices = seen.rows.map(({ line, suggestion }) => ({
      line,
      action: 'add',
      target: suggestion,
      unsure: true,
    }));
    const sent = { accountId: account.id, text, mapping: seen.mapping, fileName: 'made-up.csv', keepBalance: true };
    const run = (await call('POST', '/api/imports', { ...sent, choices })).body as { batchId: string };
    const list = (await call('GET', `/api/transactions?account=${account.id}&review=true`)).body as {
      rows: { id: string }[];
    };
    expect(list.rows).toHaveLength(2);
    const [first] = list.rows;

    expect(check('countReview', await call('GET', '/api/review/count'))).toEqual({ count: 2 });
    check('confirmReview', await call('POST', `/api/review/${first!.id}`, { always: 'Example' }));
    check('confirmAll', await call('POST', '/api/review/all', { space: 'all' }));
    const key = (await call('POST', '/api/message-keys', { name: 'Phone' })).body as { token: string };
    for (const amount of ['70.00', '80.00']) {
      const message = await fetch(`${server.base}/bank-messages`, {
        method: 'POST',
        headers: { authorization: `Bearer ${key.token}`, 'content-type': 'text/plain' },
        body: `Rs.${amount} debited from A/c XX9999 on 26-12-26 to VPA tea@upi`,
      });
      expect(message.status).toBe(200);
    }
    const waiting = check<{ id: string }[]>('listWaitingMessages', await call('GET', '/api/messages'));
    expect(waiting).toHaveLength(2);
    check('ignoreMessage', await call('DELETE', `/api/messages/${waiting[0]!.id}`));
    const place = { accountId: account.id };
    check('placeMessage', await call('POST', `/api/messages/${waiting[1]!.id}/account`, place));

    const picture = Buffer.from('iVBORw0KGgoAAAANSUhEUg==', 'base64');
    const files = `/api/transactions/${first!.id}/files`;
    const file = check<{ id: string }>('addFile', await call('POST', `${files}?name=bill.png`, picture));
    expect(check<Json[]>('listFiles', await call('GET', files))).toHaveLength(1);
    check('readFile', await call('GET', `/api/files/${file.id}`));
    check('removeFile', await call('DELETE', `/api/files/${file.id}`));

    check('getStatementOf', await call('GET', `/api/transactions/${first!.id}/statement`));
    const where = `/api/statements?name=made-up.csv&import=${run.batchId}`;
    const kept = check<{ id: string }>('keepStatement', await call('POST', where, Buffer.from(text)));
    const from = check<Json>('getStatementOf', await call('GET', `/api/transactions/${first!.id}/statement`));
    expect(from.statement).toMatchObject({ id: kept.id, name: 'made-up.csv' });
    expect(check<Json[]>('listStatements', await call('GET', `/api/statements?account=${account.id}`))).toHaveLength(1);
    check('readStatement', await call('GET', `/api/statements/${kept.id}`));
    check('removeStatement', await call('DELETE', `/api/statements/${kept.id}`));

    const password = { label: 'Example card', password: 'made up', hint: null };
    const saved = check<{ id: string }>('saveFilePassword', await call('POST', '/api/file-passwords', password));
    check('listFilePasswords', await call('GET', '/api/file-passwords'));
    const opened = check<Json[]>('openFilePasswords', await call('POST', '/api/file-passwords/open'));
    expect(opened).toEqual([{ id: saved.id, password: 'made up' }]);
    check('removeFilePassword', await call('DELETE', `/api/file-passwords/${saved.id}`));
  });

  it('read and import statements as described', async () => {
    const { spaceId, call } = server.admin;
    expect(check('getFileReader', await call('GET', '/api/imports/reader'))).toEqual({ reader: null, canScan: true });
    const picture = Buffer.alloc(120).toString('base64');
    expect(check('scanPicture', await call('POST', '/api/imports/scan', { picture }))).toMatchObject({ words: [] });
    const model = { provider: 'compatible', address: 'http://localhost:11434/v1', model: 'made-up' };
    expect((await call('PUT', '/api/admin/reader', model)).status).toBe(204);
    const { reader } = check<{ reader: Json }>('getFileReader', await call('GET', '/api/imports/reader'));
    expect(reader).toMatchObject({ model: 'made-up', isLocal: true });

    const bank = { spaceId, name: 'Account to import', kind: 'bank', openingBalance: 100000, date: '2026-12-10' };
    const { id: accountId } = (await call('POST', '/api/accounts', bank)).body as { id: string };
    const read = await call('POST', '/api/imports/read', { accountId, text: '05/11/2026 TEA STALL 40.00' });
    expect(check<{ rows: Json[] }>('readPart', read).rows).toEqual([line]);

    await call('POST', '/api/transactions', {
      id: crypto.randomUUID(),
      type: 'expense',
      date: '2026-12-12',
      description: 'Cafe',
      amount: 5000,
      accountId,
      category: 'Eating out',
    });
    const text = [
      'Date,Narration,Debit,Credit,Balance',
      '05/12/2026,UPI TEA STALL,40.00,,1000.00',
      '12/12/2026,UPI CAFE,50.00,,950.00',
    ].join('\n');
    type Seen = { mapping: Json; rows: { line: number; status: string; similar: { transactionId: string } | null }[] };
    const seen = check<Seen>('previewImport', await call('POST', '/api/imports/preview', { accountId, text }));
    expect(seen).toMatchObject({ mapping: { dateOrder: 'dmy' }, check: { bank: 95000 }, balanceDate: '2026-12-10' });
    expect(seen.rows.map(({ status }) => status)).toEqual(['new', 'similar']);
    const [fresh, known] = seen.rows;
    const run = await call('POST', '/api/imports', {
      accountId,
      text,
      mapping: seen.mapping,
      fileName: 'made-up.csv',
      keepBalance: true,
      choices: [
        { line: fresh!.line, action: 'add', target: { category: 'Eating out' } },
        { line: known!.line, action: 'same', transactionId: known!.similar!.transactionId },
      ],
    });
    const done = check<{ batchId: string }>('runImport', run);
    expect(done).toMatchObject({ added: 1, linked: 1 });
    expect(check<Json[]>('listImports', await call('GET', '/api/imports'))[0]).toMatchObject({
      added: 1,
      canUndo: true,
    });
    const typed = { spaceId, kind: 'expense', text: 'UPI TEA STALL' };
    check('suggestCategory', await call('POST', '/api/imports/suggest', typed));
    check('undoImport', await call('DELETE', `/api/imports/${done.batchId}`));
  });

  it('read and import files of investments as described', async () => {
    const { spaceId, call } = server.admin;
    const add = async (name: string) => {
      const account = { spaceId, name, kind: 'investment', openingBalance: 0, date: '2026-04-01' };
      return ((await call('POST', '/api/accounts', account)).body as { id: string }).id;
    };
    const funds = await add('Funds from a file');
    const shares = await add('Shares from a file');
    const broker = await add('Trades from a file');
    const undo = async (id: string) =>
      check('undoHoldingImport', await call('DELETE', `/api/investments/imports/${id}`));

    const cas = [
      'Consolidated Account Statement',
      '01-Apr-2026 To 24-Dec-2026',
      'Folio No: 10000001 / 23',
      'EX01-Example Flexi Cap Fund - Direct Plan - Growth (Advisor: DIRECT) - ISIN: INF000X01AA1 Registrar : CAMS',
      'Opening Unit Balance: 0.000',
      '05-Apr-2026 Purchase 15,000.00 300.000 50.0000 300.000',
      'Closing Unit Balance: 300.000 NAV on 24-Dec-2026: INR 58.2500 Total Cost Value: 15,000.00 Market Value on 24-Dec-2026: INR 17,475.00',
    ];
    const ofFunds = { accountId: funds, rows: cas };
    const seen = check<{ schemes: Json[] }>(
      'previewCas',
      await call('POST', '/api/investments/statements/preview', ofFunds)
    );
    expect(seen.schemes).toMatchObject([{ index: 0, problem: null, value: 17_475_00, newEntries: 1 }]);
    const got = await call('POST', '/api/investments/statements', { ...ofFunds, indexes: [0] });
    const { id: casId } = check<{ id: string }>('importCas', got);
    expect(check<Json[]>('listCasImports', await call('GET', '/api/investments/statements'))).toHaveLength(1);
    await undo(casId);

    const rows = [
      'DEMAT CAS AS ON 30-Nov-2026',
      'DEMAT ACCOUNT 5678',
      'INE000X01AA1 DEMO BANK LIMITED 1.00 10 410.50 4,105.00',
      'DEMOBANK.NSE',
    ];
    const all = check('readDemat', await call('POST', '/api/investments/statements/demat/read', { rows }));
    expect(all).toMatchObject({ date: '2026-11-30', demats: [{ ending: '5678', count: 1 }], folios: { count: 0 } });
    const ofShares = { accountId: shares, rows, ending: '5678' };
    const look = await call('POST', '/api/investments/statements/demat/preview', ofShares);
    expect(check<{ items: Json[] }>('previewDemat', look).items).toMatchObject([{ status: 'new', units: 10_0000 }]);
    const demat = check<{ id: string }>(
      'importDemat',
      await call('POST', '/api/investments/statements/demat', ofShares)
    );
    await undo(demat.id);

    const text = 'Symbol,Trade Date,Trade Type,Quantity,Price\nTCS,2026-12-01,buy,2,100\nTCS,2026-12-02,sell,4,110\n';
    type Seen = { mapping: Json; stocks: { key: string; problem: string | null }[] };
    const trades = { accountId: broker, text, extras: [] as Json[] };
    const before = check<Seen>('previewTrades', await call('POST', '/api/investments/trades/preview', trades));
    const { key, problem } = before.stocks[0]!;
    expect(problem).not.toBeNull();
    trades.extras = [{ key, entry: { type: 'buy', date: '2026-11-02', units: 10_0000, price: 90_0000 } }];
    const after = check<Seen>('previewTrades', await call('POST', '/api/investments/trades/preview', trades));
    expect(after.stocks).toMatchObject([{ problem: null, units: 8_0000 }]);
    const run = await call('POST', '/api/investments/trades', { ...trades, mapping: after.mapping, keys: [key] });
    const done = check<{ id: string }>('importTrades', run);
    expect(check<Json[]>('listTradeImports', await call('GET', '/api/investments/trades'))[0]).toMatchObject({
      id: done.id,
      canUndo: true,
    });
    await undo(done.id);
  });

  it('sort money into categories, by rules and tags, as described', async () => {
    const { spaceId, call } = server.admin;
    const path = `/api/spaces/${spaceId}/categories`;
    const pets = { kind: 'expense', name: 'Pets', icon: 'paw' };
    const { id } = check<{ id: string }>('addCategory', await call('POST', path, pets));
    check('changeCategory', await call('PATCH', `${path}/${id}`, { name: 'Animals', hidden: true }));
    const all = check<Json[]>('listCategories', await call('GET', `${path}/all`));
    expect(all.find(item => item.id === id)).toMatchObject({ name: 'Animals', hidden: true, icon: 'paw' });
    check('removeCategory', await call('DELETE', `${path}/${id}`));

    const given = { spaceId, kind: 'expense', text: 'Kumar Stores', category: 'Groceries', rename: 'Vegetables' };
    const rule = check<{ id: string }>('addRule', await call('POST', '/api/rules', given));
    const rules = check<Json[]>('listRules', await call('GET', '/api/rules?space=all'));
    expect(rules).toContainEqual({ id: rule.id, ...given });
    const trial = await call('POST', `/api/rules/${rule.id}/apply`, { trial: true });
    expect(check('applyRule', trial)).toEqual({ count: 0 });
    check('removeRule', await call('DELETE', `/api/rules/${rule.id}`));

    const account = { spaceId, name: 'For tags', kind: 'cash', openingBalance: 0, date: '2026-12-01' };
    const { id: accountId } = (await call('POST', '/api/accounts', account)).body as { id: string };
    await call('POST', '/api/transactions', {
      id: crypto.randomUUID(),
      type: 'expense',
      date: '2026-12-12',
      description: 'Train',
      amount: 5000,
      accountId,
      category: 'Travel',
      tags: ['Made-up trip'],
    });
    const find = async (name: string) =>
      check<{ id: string; name: string }[]>('listTags', await call('GET', '/api/tags?space=all')).find(
        tag => tag.name === name
      );
    const tag = await find('Made-up trip');
    check('renameTag', await call('PATCH', `/api/tags/${tag!.id}`, { name: 'Made-up tour' }));
    expect(await find('Made-up tour')).toBeDefined();
    check('removeTag', await call('DELETE', `/api/tags/${tag!.id}`));
    expect(await find('Made-up tour')).toBeUndefined();
  });

  it('make keys for phones as described', async () => {
    const { call } = server.admin;
    const made = check<{ id: string }>('addMessageKey', await call('POST', '/api/message-keys', { name: 'Old phone' }));
    const keys = check<Json[]>('listMessageKeys', await call('GET', '/api/message-keys'));
    expect(keys.find(key => key.id === made.id)).toMatchObject({ name: 'Old phone', lastUsedAt: null });
    check('removeMessageKey', await call('DELETE', `/api/message-keys/${made.id}`));
  });

  it('tell someone what happened and who changed what, as described', async () => {
    const { call } = server.admin;
    const path = '/api/notifications';
    const page = check<{ rows: { id: string; read: boolean }[] }>('listNotifications', await call('GET', path));
    expect(page.rows.length).toBeGreaterThan(0);
    const { id, read } = page.rows[0]!;
    check('markNotification', await call('PATCH', `${path}/${id}`, { read: !read }));
    check('readAllNotifications', await call('POST', `${path}/read-all`));
    expect(check('countUnread', await call('GET', `${path}/unread`))).toEqual({ count: 0 });
    check('muteNotifications', await call('PUT', `${path}/muted`, { muted: ['people'] }));
    const reminders = { timezone: 'Asia/Kolkata', hour: 9, email: false, showAmounts: false };
    check('setReminders', await call('PUT', '/api/me/reminders', reminders));
    expect((await call('GET', '/api/me')).body).toMatchObject({ muted: ['people'], reminders });
    await call('PUT', `${path}/muted`, { muted: [] });

    const changes = check<{ rows: Json[]; total: number }>('listChanges', await call('GET', '/api/history'));
    expect(changes.rows.length).toBeGreaterThan(0);
  });

  it('let assistants and programs in as described', async () => {
    const { spaceId, call } = server.admin;
    const account = { spaceId, name: 'For assistants', kind: 'cash', openingBalance: 0, date: '2026-12-01' };
    await call('POST', '/api/accounts', account);
    const path = '/api/assistants';
    const given = { name: 'Claude', access: 'propose', spaceIds: [spaceId] };
    const made = check<{ id: string; token: string }>('connectAssistant', await call('POST', path, given));
    const ask = (description: string) =>
      server.callWith({
        authorization: `Bearer ${made.token}`,
        accept: 'application/json, text/event-stream',
      })('POST', '/mcp', {
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: {
          name: 'add_transaction',
          arguments: {
            type: 'expense',
            account: 'For assistants',
            amount: '5',
            description,
            category: 'Fuel',
            date: '2026-12-02',
          },
        },
      });
    await ask('Petrol');
    expect(check('countAiRequests', await call('GET', `${path}/waiting`))).toEqual({ count: 1 });
    const [request] = check<{ id: string }[]>('listAiRequests', await call('GET', `${path}/requests`));
    check('decideAiRequest', await call('POST', `${path}/requests/${request!.id}/decide`, { approve: true }));
    check('undoAiRequest', await call('POST', `${path}/requests/${request!.id}/undo`));
    expect(check<Json[]>('listAssistants', await call('GET', path))[0]).toMatchObject({ name: 'Claude' });
    check('disconnectAssistant', await call('DELETE', `${path}/${made.id}`));

    const program = { name: 'Made-up program', access: 'read', spaceIds: [spaceId] };
    const key = check<{ id: string }>('addApiKey', await call('POST', '/api/api-keys', program));
    expect(check<Json[]>('listApiKeys', await call('GET', '/api/api-keys'))[0]).toMatchObject({ access: 'read' });
    check('removeApiKey', await call('DELETE', `/api/api-keys/${key.id}`));
  });

  it('change a profile and hand out the data, as described', async () => {
    const { name, call } = server.admin;
    check('saveProfile', await call('PUT', '/api/me/profile', { name, country: 'IN', currency: 'INR' }));
    const picture = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
    check('setPicture', await call('PUT', '/api/me/picture', picture));
    expect(check('listPictures', await call('GET', '/api/pictures'))).toMatchObject([{ userId: server.admin.id }]);
    check('removePicture', await call('DELETE', '/api/me/picture'));
    const table = await call('GET', '/api/export/transactions.csv');
    check('exportTransactions', table);
    expect(table.text.split('\n').length).toBeGreaterThan(2);
    check('exportEverything', await call('GET', '/api/export/everything.json?today=2026-12-31'));
  });

  it('bring in a file of Wallet as described', async () => {
    const { spaceId, call } = server.admin;
    const text = [
      'account;category;currency;amount;ref_currency_amount;type;payment_type;payment_type_local;note;date;gps_latitude;gps_longitude;gps_accuracy_in_meters;warranty_in_month;transfer;payee;labels;envelope_id;custom_category',
      'Old purse;Groceries;INR;-120.50;-120.50;Expenses;CASH;Cash;;2026-11-05 10:00:00;;;;0;false;Kumar Stores;;1000;false',
    ].join('\n');
    const given = { spaceId, text };
    type Seen = { accounts: { key: string }[]; categories: { key: string; name: string }[] };
    const seen = check<Seen>('readWallet', await call('POST', '/api/imports/wallet/read', given));
    expect(seen).toMatchObject({ rows: 1, accounts: [{ name: 'Old purse', total: -12050, suggestion: null }] });
    const to = { create: { name: 'Old purse', kind: 'cash', balance: 50000 } };
    const choices = {
      ...given,
      accounts: seen.accounts.map(({ key }) => ({ key, to })),
      categories: seen.categories.map(({ key, name }) => ({ key, name })),
    };
    const look = await call('POST', '/api/imports/wallet/check', choices);
    expect(check('checkWallet', look)).toMatchObject({
      ...{ added: 1, imported: 0, similar: [] },
      accounts: [{ key: seen.accounts[0]!.key, added: 1 }],
    });
    const run = await call('POST', '/api/imports/wallet', { ...choices, fileName: 'wallet.csv', addAnyway: [] });
    const done = check<{ batchId: string }>('importWallet', run);
    expect(done).toMatchObject({ added: 1 });
    expect((await call('DELETE', `/api/imports/${done.batchId}`)).status).toBe(204);
  });

  it('read shares from a broker as described', async () => {
    const { spaceId, call } = server.admin;
    const account = { spaceId, name: 'At a broker', kind: 'investment', openingBalance: 0, date: '2026-04-01' };
    const { id: accountId } = (await call('POST', '/api/accounts', account)).body as { id: string };
    const keys = { broker: 'zerodha', accountId, key: 'made-up', secret: 'made-up' };
    const { id } = check<{ id: string }>('connectBroker', await call('POST', '/api/brokers', keys));
    const list = check<Json[]>('listBrokers', await call('GET', '/api/brokers'));
    expect(list).toMatchObject([{ id, broker: 'zerodha', account: 'At a broker', lastReadAt: null }]);
    const state = '0123456789abcdef';
    const login = check<{ url: string }>('startBrokerLogin', await call('POST', `/api/brokers/${id}/login`, { state }));
    expect(login.url).toContain(state);
    const reading = check('readBroker', await call('POST', `/api/brokers/${id}/read`, { pass: 'code' }));
    const look = await call('POST', `/api/brokers/${id}/preview`, reading);
    expect(check<{ items: Json[] }>('previewBroker', look).items).toMatchObject([{ status: 'new', units: 5_0000 }]);
    const done = check<{ id: string }>('importBroker', await call('POST', `/api/brokers/${id}/import`, reading));
    expect((await call('DELETE', `/api/investments/imports/${done.id}`)).status).toBe(204);
    check('disconnectBroker', await call('DELETE', `/api/brokers/${id}`));
  });

  it('connect Gmail and read its statements as described', async () => {
    const { call } = server.admin;
    expect(check('getGmail', await call('GET', '/api/gmail'))).toEqual({ connection: null });
    const client = { clientId: 'made-up.apps.googleusercontent.com', clientSecret: 'very-secret-client' };
    const { url } = check<{ url: string }>('startGmail', await call('POST', '/api/gmail', client));
    const address = `http://127.0.0.1:47227/?state=${new URL(url).searchParams.get('state')}&code=abc`;
    check('finishGmail', await call('POST', '/api/gmail/finish', { address }));
    expect(check('getGmail', await call('GET', '/api/gmail'))).toMatchObject({ connection: { problem: null } });
    check('syncGmail', await call('POST', '/api/gmail/sync'));
    const list = check<{ id: string }[]>('listMailedStatements', await call('GET', '/api/gmail/statements'));
    expect(list).toMatchObject([{ sender: 'cdslstatement.com', status: 'found', doubts: [] }]);
    const path = `/api/gmail/statements/${list[0]!.id}`;
    const file = await call('GET', `${path}/file`);
    check('fetchMailedStatement', file);
    expect(file.text).toBe('%PDF-made up');
    const rows = [
      'DEMAT CAS AS ON 30-Nov-2026',
      'DEMAT ACCOUNT 5678',
      'INE000X01AA1 DEMO BANK LIMITED 1.00 10 410.50 4,105.00',
      'DEMOBANK.NSE',
    ];
    const reading = check('readMailedStatement', await call('POST', `${path}/read`, { rows }));
    expect(reading).toMatchObject({ status: 'held', imports: [] });
    check('closeMailedStatement', await call('POST', `${path}/close`, { imported: false }));
    check('removeGmail', await call('DELETE', '/api/gmail'));
  });

  it('sign in and out as described, also with a code', async () => {
    const withCookies = async (cookie: string, path: string, body?: Json, method = 'POST') => {
      const response = await fetch(server.base + path, {
        method,
        headers: { origin: 'http://localhost:3000', cookie, ...(body && { 'content-type': 'application/json' }) },
        body: body && JSON.stringify(body),
      });
      const cookies = response.headers.getSetCookie().map(item => item.split(';')[0]);
      const text = await response.text();
      return { status: response.status, text, body: text ? JSON.parse(text) : null, ms: 0, cookie: cookies.join('; ') };
    };
    const { email, password } = friend;
    const signIn = () => withCookies('', '/api/auth/sign-in/email', { email, password });

    const plain = await signIn();
    expect(check('signIn', plain).twoFactorRedirect).toBeUndefined();
    expect(plain.cookie).toContain(`${spec.components.securitySchemes.session.name}=`);
    const setup = await withCookies(plain.cookie, '/api/auth/two-factor/enable', { password });
    check('startTwoFactor', setup);
    const key = new URL(setup.body.totpURI).searchParams.get('secret')!;
    const code = await createOTP(new TextDecoder().decode(base32.decode(key))).totp();
    await withCookies(plain.cookie, '/api/auth/two-factor/verify-totp', { code });

    const half = await signIn();
    expect(check('signIn', half).twoFactorRedirect).toBe(true);
    const wrong = await withCookies(half.cookie, '/api/auth/two-factor/verify-totp', { code: '000000' });
    expect(wrong.status).toBe(401);
    expect(wrong.body.message).toEqual(expect.any(String));
    check('verifyTwoFactorCode', await withCookies(half.cookie, '/api/auth/two-factor/verify-totp', { code }));

    const again = await signIn();
    const backup = { code: setup.body.backupCodes[0], trustDevice: false };
    const full = await withCookies(again.cookie, '/api/auth/two-factor/verify-backup-code', backup);
    check('verifyBackupCode', full);
    const auth = (path: string, body?: Json) =>
      withCookies(full.cookie, `/api/auth/${path}`, body, body ? 'POST' : 'GET');
    check('newBackupCodes', await auth('two-factor/generate-backup-codes', { password }));
    expect(check<Json[]>('listLogins', await auth('list-sessions')).length).toBeGreaterThan(1);
    check('endOtherLogins', await withCookies(full.cookie, '/api/auth/revoke-other-sessions'));
    expect(check('listLogins', await auth('list-sessions'))).toHaveLength(1);
    await server.db.insert(authPasskey).values({
      id: 'made-up',
      userId: friend.id,
      name: 'Phone',
      publicKey: 'made-up',
      credentialID: 'made-up',
      counter: 0,
      deviceType: 'multiDevice',
      backedUp: true,
    });
    expect(check('listPasskeys', await auth('passkey/list-user-passkeys'))).toMatchObject([{ name: 'Phone' }]);
    check('removePasskey', await auth('passkey/delete-passkey', { id: 'made-up', password }));
    const stopped = await auth('two-factor/disable', { password });
    check('stopTwoFactor', stopped);
    const change = { currentPassword: password, newPassword: 'another made-up one', revokeOtherSessions: true };
    const changed = await withCookies(stopped.cookie || full.cookie, '/api/auth/change-password', change);
    check('changePassword', changed);
    expect(changed.cookie).toContain(`${spec.components.securitySchemes.session.name}=`);
    // Without a body, as a generated client sends it.
    check('signOut', await withCookies(changed.cookie, '/api/auth/sign-out'));
    expect((await server.callWith({ cookie: changed.cookie })('GET', '/api/me')).status).toBe(401);
  });

  it('were all tried here', () => {
    expect(OPERATIONS.map(({ id }) => id).filter(id => !tried.has(id))).toEqual([]);
  });
});
