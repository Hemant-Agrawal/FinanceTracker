import type { Answer, Person, Server } from './server';

/** What someone sends for one address, with ids of their own. */
export interface Example {
  route: string;
  /** For each part of the address that is a placeholder. */
  params?: string[];
  body?: unknown;
  query?: Record<string, string>;
}

/** The address of an example, with everything filled in. */
export function addressOf({ route, params = [], query }: Example): { method: string; url: string } {
  const [method, path] = route.split(' ') as [string, string];
  let next = 0;
  const url = path.replace(/:\w+/g, () => encodeURIComponent(params[next++]!));
  return { method, url: query ? `${url}?${new URLSearchParams(query)}` : url };
}

const DAY = '2026-12-01';
const TODAY = '2026-12-28';

/** Fills a space with one of everything the app can keep. Every text holds `word`, so a leak is easy to find. */
export async function fillSpace(server: Server, person: Person, spaceId: string, word: string) {
  const { call } = person;
  const add = async (path: string, body: unknown, method = 'POST'): Promise<Answer['body']> => {
    const answer = await call(method, path, body);
    if (answer.status > 299) throw new Error(`${method} ${path}: ${answer.status} ${answer.text}`);
    return answer.body;
  };
  const idOf = async (path: string, body: unknown) => (await add(path, body)).id as string;
  const isPrivate = spaceId === person.spaceId;

  const account = (name: string, kind: string, more = {}) =>
    idOf('/api/accounts', { spaceId, name: `${word} ${name}`, kind, holder: word, date: '2026-01-01', ...more });
  const bank = await account('Bank', 'bank', { openingBalance: 50_000_000 });
  const second = await account('Second', 'bank', { openingBalance: 100 });
  const dollars = await account('Dollars', 'bank', { currency: 'USD', rate: 85_000_000, openingBalance: 500 });
  const card = await account('Card', 'card');
  const purse = await account('Purse', 'cash');
  const stocks = await account('Stocks', 'investment');
  const demat = await account('Demat', 'investment');
  const category = await idOf(`/api/spaces/${spaceId}/categories`, { kind: 'expense', name: `${word} Things` });
  const spend = (description: string, more = {}) =>
    idOf('/api/transactions', {
      type: 'expense',
      accountId: bank,
      category: `${word} Things`,
      amount: 90_000,
      date: DAY,
      description: `${word} ${description}`,
      tags: [word.toLowerCase()],
      ...more,
    });
  const spent = await spend('Shop');
  const moreSpent = await spend('Other');
  const dinner = await spend('Dinner');
  const back = { type: 'income', category: 'Salary', amount: 10 };
  const refund = await spend('Money back', back);
  const tags = await add(`/api/tags?space=${spaceId}`, undefined, 'GET');
  const tag = tags.find((item: { name: string }) => item.name === word.toLowerCase()).id as string;
  const file = (await call('POST', `/api/transactions/${spent}/files?name=${word}.pdf`, `%PDF-1.4 ${word}`)).body.id;
  const bill = (name: string) => ({
    name: `${word} ${name}`,
    kind: 'bill',
    amount: 100,
    accountId: bank,
    category: 'Home',
    frequency: 'weekly',
    nextDue: DAY,
    remindDaysBefore: 3,
  });
  const rent = await idOf('/api/bills', bill('Rent'));
  const gym = await idOf('/api/bills', bill('Gym'));
  const asset = (name: string, more = {}) => ({
    target: { spaceId, name: `${word} ${name}`, holder: word },
    kind: 'fd',
    maturesOn: '2027-06-01',
    maturityValue: 500,
    provider: word,
    rate: 700,
    monthly: null,
    date: DAY,
    value: 400,
    invested: null,
    ...more,
  });
  const LOAN = { kind: 'home_loan', maturesOn: null, maturityValue: null, rate: 850, monthly: 2_603_500 };
  const idOfAsset = async (body: unknown) => {
    const answer = await add('/api/assets', body);
    return (answer.accountId ?? answer.id) as string;
  };
  const deposit = await idOfAsset(asset('Deposit'));
  const loan = await idOfAsset(asset('Loan', { ...LOAN, value: 300_000_000 }));
  const goal = await idOf('/api/goals', {
    spaceId,
    name: `${word} Trip`,
    target: 100_000,
    targetDate: '2027-12-01',
    accountIds: [second],
  });
  await add(`/api/goals/${goal}/entries`, { date: DAY, person: word, amount: 5 });
  const goalEntry = (await add(`/api/goals/${goal}/entries`, undefined, 'GET'))[0].id as string;
  await add('/api/budgets', { spaceId, category: `${word} Things`, amount: 5000 }, 'PUT');
  const budgets = await add(`/api/budgets?space=${spaceId}&today=${TODAY}`, undefined, 'GET');
  const budget = JSON.stringify(budgets).match(/"id":"([0-9a-f-]{36})"/)![1]!;
  const rule = await idOf('/api/rules', { spaceId, kind: 'expense', text: `${word} shop`, category: 'Home' });
  await add('/api/investments/entries', {
    target: { accountId: stocks, symbol: `${word.slice(0, 6)}X` },
    entry: { type: 'buy', date: DAY, units: 10_000, price: 10_000 },
  });
  const investments = await add(`/api/investments?space=${spaceId}`, undefined, 'GET');
  const holding = investments.holdings.find((item: { accountId?: string }) => item).id as string;
  const holdingEntry = (await add(`/api/investments/holdings/${holding}`, undefined, 'GET'))[0].id as string;
  const REWARDS = { kind: 'cashback', earn: 100, per: 10_000, statementDay: null, cap: null, pointValue: null };
  const plan = {
    ...REWARDS,
    validMonths: null,
    rules: [{ label: word, categories: ['Fuel'], texts: [word], cap: null, baseAfterCap: true, earn: 1, per: 100 }],
  };
  await add(`/api/rewards/${card}`, plan, 'PUT');
  const reward = { date: DAY, kind: 'received', amount: 5, cycle: '2026-11-30', expiresOn: null };
  await add(`/api/rewards/${card}/entries`, reward);
  const rewardEntry = (await add(`/api/rewards/${card}/entries`, undefined, 'GET'))[0].id as string;

  const text = (words: string) => `Date,Narration,Amount\n05/12/2026,${words},-10\n`;
  const { mapping } = await add('/api/imports/preview', { accountId: second, text: text(word) });
  const importOf = (words: string) => ({
    accountId: second,
    text: text(words),
    mapping,
    fileName: `${word}.csv`,
    keepBalance: false,
    choices: [{ line: 2, action: 'add', target: { category: 'Home' } }],
  });
  await add('/api/imports', importOf(`${word} imported`));
  const imports = await add('/api/imports', undefined, 'GET');
  const batch = imports.find((item: { fileName: string }) => item.fileName === `${word}.csv`).id as string;

  const original = (await call('POST', `/api/statements?name=${word}.csv&import=${batch}`, text(`${word} imported`)))
    .body.id as string;

  const ids: Record<string, string> = {
    spaceId,
    bank,
    second,
    dollars,
    card,
    stocks,
    category,
    spent,
    moreSpent,
    dinner,
    refund,
    tag,
    file,
    rent,
    gym,
    deposit,
    loan,
    goal,
    goalEntry,
    budget,
    rule,
    holding,
    holdingEntry,
    rewardEntry,
    batch,
    original,
  };
  const query = { space: spaceId, today: TODAY };
  const today = { today: TODAY };
  const examples: Example[] = [
    { route: 'GET /api/spaces/:id/members', params: [spaceId] },
    { route: 'GET /api/spaces/:id/categories', params: [spaceId] },
    { route: 'GET /api/spaces/:id/categories/all', params: [spaceId] },
    { route: 'GET /api/today', query },
    { route: 'GET /api/accounts', query: { space: spaceId } },
    { route: 'GET /api/report', query: { ...query, day: DAY } },
    { route: 'GET /api/transactions', query: { space: spaceId } },
    { route: 'GET /api/bills', query },
    { route: 'GET /api/bills/:id/matches', params: [rent] },
    { route: 'GET /api/investments', query: { space: spaceId } },
    { route: 'GET /api/investments/holdings/:id', params: [holding] },
    { route: 'GET /api/investments/holdings/:id/tax', params: [holding], query: today },
    { route: 'GET /api/assets', query },
    { route: 'GET /api/assets/:id/values', params: [loan] },
    { route: 'GET /api/goals', query },
    { route: 'GET /api/goals/:id/entries', params: [goal] },
    { route: 'GET /api/budgets', query },
    { route: 'GET /api/budgets/usual', query },
    { route: 'GET /api/net-worth', query: { space: spaceId } },
    { route: 'GET /api/net-worth/history', query },
    { route: 'GET /api/net-worth/history', query: { ...today, range: '1y', holding } },
    { route: 'GET /api/net-worth/history', query: { ...today, range: 'all', account: loan } },
    { route: 'GET /api/rewards', query },
    { route: 'GET /api/rewards/best', query: { ...query, amount: '100' } },
    { route: 'GET /api/rewards/:id/overview', params: [card], query: today },
    { route: 'GET /api/rewards/:id/cycles', params: [card], query: today },
    { route: 'GET /api/rewards/:id/entries', params: [card] },
    { route: 'GET /api/calendar', query: { ...query, month: '2026-12' } },
    { route: 'GET /api/calendar/milestones', query: { ...query, from: '2026-12-01', to: '2026-12-31' } },
    { route: 'GET /api/loans', query },
    { route: 'GET /api/loans/:id/steps', params: [loan], query: today },
    { route: 'GET /api/loans/:id/payments', params: [loan] },
    { route: 'GET /api/checks', query },
    { route: 'GET /api/rules', query: { space: spaceId } },
    { route: 'GET /api/tags', query: { space: spaceId } },
    { route: 'GET /api/bank-balances' },
    { route: 'GET /api/accounts/:id/balance', params: [bank], query: { date: DAY } },
    { route: 'GET /api/transactions/:id', params: [spent] },
    { route: 'GET /api/transactions/:id/files', params: [spent] },
    { route: 'GET /api/files/:id', params: [file] },
    { route: 'GET /api/statements', query: { account: second } },
    { route: 'GET /api/statements/:id', params: [original] },
    { route: 'GET /api/transactions/:id/statement', params: [spent] },

    {
      route: 'POST /api/accounts',
      body: { spaceId, name: `${word} New`, kind: 'bank', holder: null, date: DAY, openingBalance: 5 },
    },
    { route: 'PUT /api/accounts/:id/rate', params: [dollars], body: { rate: 80_000_000, date: DAY } },
    {
      route: 'POST /api/transactions',
      body: { type: 'expense', accountId: bank, category: 'Fuel', amount: 1, date: DAY, description: word },
    },
    {
      route: 'POST /api/transactions',
      body: { type: 'transfer', accountId: bank, toAccountId: second, amount: 1, date: DAY, description: word },
    },
    {
      route: 'PUT /api/transactions/:id',
      params: [moreSpent],
      body: { type: 'expense', accountId: bank, category: 'Fuel', amount: 2, date: DAY, description: word },
    },
    { route: 'POST /api/bills', body: bill('New') },
    { route: 'POST /api/bills', body: { ...bill('SIP'), kind: 'sip', category: undefined, toAccountId: stocks } },
    { route: 'PUT /api/bills/:id', params: [gym], body: bill('Gym 2') },
    {
      route: 'POST /api/bills/:id/pay',
      params: [rent],
      body: { dueDate: DAY, amount: 100, date: DAY, accountId: bank },
    },
    { route: 'POST /api/bills/:id/pay', params: [gym], body: { dueDate: DAY, transactionId: moreSpent } },
    { route: 'POST /api/bills/:id/skip', params: [rent], body: { dueDate: '2026-12-08' } },
    { route: 'POST /api/bills/:id/undo', params: [rent], body: { dueDate: '2026-12-08' } },
    { route: 'POST /api/imports/preview', body: { accountId: second, text: text('x') } },
    { route: 'POST /api/imports', body: importOf('another') },
    { route: 'POST /api/imports/suggest', body: { spaceId, kind: 'expense', text: `${word} shop` } },
    {
      route: 'POST /api/investments/trades/preview',
      body: {
        accountId: stocks,
        text: 'Symbol,Trade Date,Trade Type,Quantity,Price\nTCS,2026-12-01,buy,1,100\n',
        extras: [],
      },
    },
    {
      route: 'POST /api/investments/entries',
      body: { target: { holdingId: holding }, entry: { type: 'payout', date: DAY, amount: 5 } },
    },
    {
      route: 'POST /api/investments/entries',
      body: {
        target: { accountId: stocks, symbol: 'TCS' },
        entry: { type: 'buy', date: DAY, units: 10_000, price: 100 },
      },
    },
    {
      route: 'PUT /api/investments/prices',
      body: { date: TODAY, prices: [{ holdingId: holding, price: 20_000 }] },
    },
    { route: 'POST /api/assets', body: asset('New') },
    { route: 'PUT /api/assets/:id', params: [loan], body: { ...LOAN, provider: word } },
    { route: 'POST /api/assets/:id/values', params: [loan], body: { date: '2026-12-10', value: 9, invested: null } },
    { route: 'DELETE /api/assets/:id/values/:date', params: [loan, '2026-12-10'] },
    {
      route: 'POST /api/assets/:id/close',
      params: [deposit],
      body: { date: '2026-12-20', payout: { toAccountId: bank, amount: 100 } },
    },
    { route: 'POST /api/assets/:id/reopen', params: [deposit] },
    { route: 'POST /api/goals', body: { spaceId, name: word, target: 5, targetDate: null, accountIds: [bank] } },
    {
      route: 'PUT /api/goals/:id',
      params: [goal],
      body: { name: word, target: 7, targetDate: null, accountIds: [second] },
    },
    { route: 'POST /api/goals/:id/entries', params: [goal], body: { date: DAY, person: word, amount: 50 } },
    { route: 'DELETE /api/goals/:id/entries/:entryId', params: [goal, goalEntry] },
    { route: 'PUT /api/goals/:id/finished', params: [goal], body: { finished: true } },
    { route: 'PUT /api/budgets', body: { spaceId, category: null, amount: 5 } },
    { route: 'PUT /api/rewards/:id', params: [card], body: plan },
    {
      route: 'PUT /api/rewards/:id/terms',
      params: [card],
      body: {
        statementDay: null,
        annualFee: 500_00,
        feeDate: DAY,
        skipsUnrewarded: true,
        goals: [{ kind: 'lounge', label: `${word} lounge`, spend: 1000_00, period: 'quarter', worth: null }],
      },
    },
    { route: 'POST /api/rewards/:id/entries', params: [card], body: reward },
    { route: 'DELETE /api/rewards/entries/:id', params: [rewardEntry] },
    { route: 'POST /api/spaces/:id/categories', params: [spaceId], body: { kind: 'expense', name: `${word} More` } },
    {
      route: 'PATCH /api/spaces/:id/categories/:categoryId',
      params: [spaceId, category],
      body: { name: `${word} Renamed` },
    },
    {
      route: 'POST /api/calendar/purchase',
      body: { accountId: bank, amount: 5, date: TODAY, months: 1, today: TODAY },
    },
    {
      route: 'POST /api/loans/:id/prepayment',
      params: [loan],
      body: { today: TODAY, once: 100_000, afterMonths: 0, monthly: 0, keep: 'end', feeRate: 0 },
    },
    { route: 'PUT /api/checks/done', body: { spaceId, key: `fee:${word}`, done: true } },
    { route: 'PUT /api/checks/rates/:id', params: [bank], body: { rate: 300 } },
    { route: 'POST /api/rules', body: { spaceId, kind: 'expense', text: `${word} two`, category: 'Home' } },
    { route: 'POST /api/rules/:id/apply', params: [rule], body: { trial: false } },
    { route: 'POST /api/review/:id', params: [spent], body: { description: `${word} seen` } },
    { route: 'POST /api/review/all', query: { space: spaceId }, body: { space: spaceId } },
    { route: 'POST /api/transactions/:id/refunds', params: [spent], body: { amount: 1, date: DAY, accountId: bank } },
    { route: 'PUT /api/transactions/:id/refund-of', params: [refund], body: { expenseId: spent } },
    { route: 'DELETE /api/transactions/:id/refund-of', params: [refund] },
    { route: 'PUT /api/transactions/:id/loan-payment', params: [spent], body: { loanId: loan, kind: 'emi' } },
    { route: 'PUT /api/transactions/:id/tags', params: [spent], body: { tags: [word.toLowerCase()] } },
    { route: 'PATCH /api/tags/:id', params: [tag], body: { name: `${word.toLowerCase()}-2` } },
    { route: 'PUT /api/accounts/:id/cash', params: [purse], body: { balance: 700 } },
    { route: 'PUT /api/accounts/:id/endings', params: [bank], body: { endings: ['1234'] } },
    { route: 'PUT /api/accounts/:id/lock', params: [dollars], body: { date: '2026-02-01', balance: 500 } },
    { route: 'DELETE /api/accounts/:id/lock', params: [dollars] },
    {
      route: 'POST /api/dashboards/card',
      body: {
        card: {
          source: 'entries',
          measure: 'spent',
          group: 'category',
          accounts: [bank],
        },
        period: 'last_12_months',
        space: spaceId,
        today: TODAY,
        compare: false,
      },
    },

    { route: 'POST /api/statements', query: { name: `${word}.csv`, account: second }, body: `${word} again` },
    { route: 'DELETE /api/statements/:id', params: [original] },
    { route: 'DELETE /api/files/:id', params: [file] },
    { route: 'DELETE /api/tags/:id', params: [tag] },
    { route: 'DELETE /api/transactions/:id', params: [refund] },
    { route: 'POST /api/transactions/:id/restore', params: [refund] },
    { route: 'DELETE /api/bills/:id', params: [gym] },
    { route: 'POST /api/bills/:id/restore', params: [gym] },
    { route: 'DELETE /api/budgets/:id', params: [budget] },
    { route: 'DELETE /api/rules/:id', params: [rule] },
    { route: 'DELETE /api/rewards/:id', params: [card] },
    { route: 'DELETE /api/goals/:id', params: [goal] },
    { route: 'DELETE /api/imports/:id', params: [batch] },
    { route: 'DELETE /api/investments/holdings/:id/entries/:entryId', params: [holding, holdingEntry] },
    { route: 'DELETE /api/assets/:id', params: [deposit] },
  ];
  if (!isPrivate) return { ids, examples };

  // What belongs to one person, whatever the space.
  const vault = {
    kind: 'account',
    label: `${word} login`,
    accountId: bank,
    fields: { accountNumber: '99887766', note: `${word} secret` },
  };
  const item = await idOf('/api/vault', vault);
  const broker = { broker: 'upstox', accountId: demat, key: `${word} key`, secret: `${word} secret` };
  const connected = await idOf('/api/brokers', broker);
  const listed = {
    date: DAY,
    holdings: [{ isin: 'INE000X01AA1', symbol: 'DEMOBANK', units: 50_000, cost: 500, price: 1_200_000 }],
    leftOut: [],
  };
  const filePassword = await idOf('/api/file-passwords', {
    label: `${word} bank`,
    password: word,
    hint: `${word} hint`,
  });
  await add('/api/handover/plan', { letter: `${word} letter`, showAmounts: true }, 'PUT');
  const note = { id: null, accountId: null, title: `${word} Locker`, fields: { papers: word } };
  await add('/api/handover/notes', note, 'PUT');
  const handover = await add('/api/handover', undefined, 'GET');
  const noteId = handover.items.find((one: { name: string }) => one.name === `${word} Locker`).noteId as string;
  const cards = [{ id: crypto.randomUUID(), title: word, x: 0, y: 0, w: 4, h: 4, look: 'bars', accounts: [bank] }];
  const board = { name: `${word} board`, spaceId, period: 'this_month', width: 'normal', spacing: 'normal', cards };
  const dashboardAnswer = await call('POST', '/api/dashboards', board);
  if (dashboardAnswer.status > 299) throw new Error(`dashboard: ${dashboardAnswer.text}`);
  const dashboard = dashboardAnswer.body.id as string;
  const assistant = (await add('/api/assistants', { name: `${word} AI`, access: 'propose', spaceIds: [spaceId] })) as {
    id: string;
    token: string;
  };
  const apiKey = (await add('/api/api-keys', {
    name: `${word} key`,
    access: 'write',
    spaceIds: [spaceId],
  })) as { id: string; token: string };
  const phone = (await add('/api/message-keys', { name: `${word} phone` })) as { id: string; token: string };
  const group = await idOf('/api/splitting/groups', { name: `${word} Goa`, people: [`${word} Meera`] });
  const empty = await idOf('/api/splitting/groups', { name: `${word} Empty`, people: [`${word} Ravi`] });
  const peopleOf = async (id: string) =>
    (await add(`/api/splitting/groups/${id}`, undefined, 'GET')).people as { id: string; userId: string | null }[];
  const self = (await peopleOf(group)).find(one => one.userId)!.id;
  const friend = (await peopleOf(group)).find(one => !one.userId)!.id;
  const unused = (await peopleOf(empty)).find(one => !one.userId)!.id;
  const shared = {
    date: DAY,
    description: `${word} dinner`,
    amount: 900,
    category: 'Travel',
    paidById: self,
    split: { type: 'equal', personIds: [self, friend] },
    accountId: bank,
  };
  const entry = await idOf(`/api/splitting/groups/${group}/entries`, shared);
  Object.assign(ids, {
    userId: person.id,
    item,
    noteId,
    filePassword,
    dashboard,
    assistant: assistant.id,
    apiKey: apiKey.id,
    phone: phone.id,
    group,
    empty,
    friend,
    self,
    entry,
  });
  await server.callWith({ authorization: `Bearer ${phone.token}` })(
    'POST',
    '/bank-messages',
    `Rs 5 debited from A/c XX7777 on 01-12-2026 to ${word}`
  );
  const waiting = await add('/api/messages', undefined, 'GET');
  ids.message = waiting.find((one: { payee?: string }) => JSON.stringify(one).includes(word)).id;
  await server.callWith({
    authorization: `Bearer ${assistant.token}`,
    accept: 'application/json, text/event-stream',
  })('POST', '/mcp', {
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/call',
    params: {
      name: 'add_transaction',
      arguments: {
        type: 'expense',
        account: `${word} Bank`,
        amount: '5',
        description: word,
        category: 'Fuel',
        date: DAY,
      },
    },
  });
  ids.request = (await add('/api/assistants/requests', undefined, 'GET'))[0].id;
  const payment = { date: DAY, amount: 5, fromId: friend, toId: self, accountId: null };
  examples.push(
    { route: 'GET /api/splitting/between', query: { friend: `${word} meera`.toLowerCase() } },
    { route: 'GET /api/splitting/groups/:id', params: [group] },
    { route: 'GET /api/splitting/groups/:id/entries', params: [group] },
    { route: 'POST /api/splitting/groups/:id/people', params: [group], body: { name: `${word} Ravi` } },
    { route: 'POST /api/splitting/groups/:id/entries', params: [group], body: shared },
    {
      route: 'POST /api/splitting/groups/:id/entries',
      params: [group],
      body: { ...shared, amount: 90_000, transactionId: dinner },
    },
    { route: 'POST /api/splitting/groups/:id/entries', params: [group], body: payment },
    { route: 'PUT /api/splitting/entries/:id', params: [entry], body: { ...shared, amount: 1000 } },
    { route: 'GET /api/splitting/entries/:id/matches', params: [entry] },
    { route: 'PUT /api/splitting/entries/:id/money', params: [entry], body: { accountId: second } },
    { route: 'DELETE /api/splitting/entries/:id/money', params: [entry] },
    { route: 'DELETE /api/splitting/entries/:id', params: [entry] },
    { route: 'POST /api/splitting/entries/:id/restore', params: [entry] },
    { route: 'GET /api/dashboards/:id', params: [dashboard] },
    { route: 'PUT /api/dashboards/:id', params: [dashboard], body: { ...board, version: 1 } },
    { route: 'GET /api/brokers' },
    { route: 'POST /api/brokers/:id/login', params: [connected], body: { state: 'x'.repeat(20) } },
    { route: 'POST /api/brokers/:id/read', params: [connected], body: { pass: 'code' } },
    { route: 'POST /api/brokers/:id/preview', params: [connected], body: listed },
    { route: 'POST /api/brokers/:id/import', params: [connected], body: listed },
    { route: 'DELETE /api/brokers/:id', params: [connected] },
    { route: 'POST /api/brokers', body: broker },
    { route: 'POST /api/vault', body: { ...vault, accountId: second } },
    { route: 'PUT /api/vault/:id', params: [item], body: vault },
    { route: 'POST /api/vault/:id/reveal', params: [item] },
    { route: 'GET /api/vault/:id/access', params: [item] },
    { route: 'PUT /api/handover/notes', body: { ...note, id: noteId } },
    { route: 'PUT /api/handover/notes', body: { ...note, accountId: bank, title: '' } },
    { route: 'POST /api/assistants', body: { name: word, access: 'read', spaceIds: [spaceId] } },
    { route: 'POST /api/assistants/requests/:id/decide', params: [ids.request!], body: { approve: true } },
    { route: 'POST /api/assistants/requests/:id/undo', params: [ids.request!] },
    {
      route: 'POST /api/gmail',
      body: { clientId: '123-abc.apps.googleusercontent.com', clientSecret: `${word}-client-secret` },
    },
    { route: 'DELETE /api/dashboards/:id', params: [dashboard] },
    { route: 'POST /api/file-passwords', body: { label: `${word} card`, password: word, hint: null } },
    { route: 'POST /api/file-passwords/open' },
    { route: 'DELETE /api/file-passwords/:id', params: [filePassword] },
    { route: 'DELETE /api/vault/:id', params: [item] },
    { route: 'DELETE /api/handover/notes/:id', params: [noteId] },
    { route: 'DELETE /api/assistants/:id', params: [assistant.id] },
    { route: 'DELETE /api/api-keys/:id', params: [apiKey.id] },
    { route: 'DELETE /api/message-keys/:id', params: [phone.id] },
    { route: 'DELETE /api/splitting/groups/:id/people/:personId', params: [empty, unused] },
    { route: 'DELETE /api/splitting/groups/:id', params: [empty] },
    { route: 'POST /api/messages/:id/account', params: [ids.message!], body: { accountId: bank } }
  );
  return { ids, examples, tokens: { assistant: assistant.token, api: apiKey.token, phone: phone.token } };
}
