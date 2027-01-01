import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, expect, it } from 'vitest';
import type { HistoryItem } from '@richebutler/contract';
import { auditLog, authUser, historyDetail, space } from '@/db/schema';
import { addressOf, fillSpace } from './household';
import { startServer, type Person, type Server } from './server';

let server: Server;
let asha: Person;
beforeAll(async () => {
  server = await startServer();
  asha = await server.join('asha');
}, 30_000);
afterAll(() => server.app.close());

const history = async (person: Person, query = ''): Promise<HistoryItem[]> =>
  (await person.call('GET', `/api/history?pageSize=500&${query}`)).body.rows;
const newAccount = async (person: Person, name: string, more = {}) =>
  (
    await person.call('POST', '/api/accounts', {
      spaceId: person.spaceId,
      name,
      kind: 'bank',
      openingBalance: 100_000,
      date: '2026-11-01',
      ...more,
    })
  ).body.id as string;

it('keeps the old and the new value of a transaction, in names', async () => {
  const bank = await newAccount(asha, 'HDFC');
  await newAccount(asha, 'Wallet', { kind: 'cash' });
  const lunch = { type: 'expense', accountId: bank, category: 'Fuel', amount: 90_000, date: '2026-12-01' };
  const { id } = (await asha.call('POST', '/api/transactions', { ...lunch, description: 'Lunch' })).body;
  const change = { ...lunch, category: 'Eating out', amount: 95_000, description: 'Lunch', tags: ['office'] };
  await asha.call('PUT', `/api/transactions/${id}`, change);
  await asha.call('DELETE', `/api/transactions/${id}`);
  await asha.call('POST', `/api/transactions/${id}/restore`);

  const lines = await history(asha, `subject=${id}`);
  expect(lines.map(line => [line.action, line.name, line.who, line.via])).toEqual(
    ['restore', 'delete', 'update', 'add'].map(what => [`transaction.${what}`, 'Lunch', asha.name, 'app'])
  );
  expect(lines[2]!.changes).toEqual([
    { field: 'amount', from: 90_000, to: 95_000 },
    { field: 'category', from: ['Fuel'], to: ['Eating out'] },
    { field: 'tags', from: [], to: ['office'] },
  ]);
  // The permanent log itself holds no amounts.
  const [logged] = await server.db.select().from(auditLog).where(eq(auditLog.id, lines[2]!.id));
  expect(logged!.detail).toEqual({ changed: 'amount, category, tags' });
});

it('writes amounts of another currency with that currency', async () => {
  const dollars = await newAccount(asha, 'Dollars', { currency: 'USD', rate: 85_000_000 });
  const hotel = { type: 'expense', accountId: dollars, category: 'Travel', date: '2026-12-01', description: 'Hotel' };
  const { id } = (await asha.call('POST', '/api/transactions', { ...hotel, amount: 500 })).body;
  await asha.call('PUT', `/api/transactions/${id}`, { ...hotel, amount: 700 });
  const [line] = await history(asha, `subject=${id}`);
  expect(line!.changes).toEqual([{ field: 'amount', from: 500, to: 700, currency: 'USD' }]);
});

it('can be searched, narrowed down, and read on where a list ended', async () => {
  const bank = await newAccount(asha, 'Zebra Bank');
  const spend = { type: 'expense', accountId: bank, category: 'Fuel', amount: 90_000, date: '2026-12-01' };
  for (const description of ['Zebra petrol', 'Zebra diesel']) {
    await asha.call('POST', '/api/transactions', { ...spend, description });
  }
  const names = async (query: string) => (await history(asha, query)).map(line => line.name);
  const zebra = (query: string) => names(`search=zebra&${query}`);
  expect(await names('search=A%20PETR')).toEqual(['Zebra petrol']);
  expect(await names('search=100%25')).toEqual([]);
  expect(await names('search=nothing&searchActions=account.create')).toContain('Zebra Bank');
  expect(await zebra('area=transaction')).toEqual(['Zebra diesel', 'Zebra petrol']);
  expect(await zebra('area=transaction&area=account')).toEqual(['Zebra diesel', 'Zebra petrol', 'Zebra Bank']);
  expect(await zebra('via=ai')).toEqual([]);
  const hourAgo = new Date(Date.now() - 3_600_000).toISOString();
  expect(await zebra(`until=${hourAgo}`)).toEqual([]);
  expect(await zebra(`from=${hourAgo}`)).toHaveLength(3);

  // An account alone, or with everything booked on it.
  expect(await names(`subject=${bank}`)).toEqual(['Zebra Bank']);
  expect(await names(`subject=${bank}&entries=true`)).toEqual(['Zebra diesel', 'Zebra petrol', 'Zebra Bank']);

  const [newest, ...older] = await history(asha, 'search=zebra');
  const page = (await asha.call('GET', `/api/history?search=zebra&before=${newest!.id}`)).body;
  expect(page.rows).toEqual(older);
  // How many there are does not change while reading on.
  expect(page.total).toBe(3);
});

it('leaves a line for every change that can be made', { timeout: 60_000 }, async () => {
  const person = await server.join('everything');
  const { examples } = await fillSpace(server, person, person.spaceId, 'Thing');
  // They work something out, or change only how a page of one's own looks. Gmail is connected by its second step only.
  const NOTHING_CHANGES =
    /preview|brokers\/:id\/login|suggest|dashboards|calendar\/purchase|prepayment|review\/all|entries\/:id\/money|transactions\/:id\/tags|gmail$|passwords\/open/;
  const last = async () =>
    (await server.db.execute<{ id: string }>(sql`select max(id) as id from audit_log`)).rows[0]!.id;
  for (const example of examples.filter(({ route }) => !route.startsWith('GET'))) {
    const { method, url } = addressOf(example);
    const before = await last();
    const answer = await person.call(method, url, example.body);
    expect(answer.status, `${example.route}: ${answer.text}`).toBeLessThan(300);
    if (!NOTHING_CHANGES.test(example.route)) expect(await last(), example.route).not.toBe(before);
  }
  const lines = await history(person);
  // Also what is gone still has its name.
  for (const action of ['goal.delete', 'budget.remove', 'rule.remove', 'tag.remove']) {
    expect(lines.find(line => line.action === action)?.name, action).toMatch(/thing/i);
  }
  const changes = Object.fromEntries(lines.map(line => [line.action, line.changes.map(change => change.field)]));
  expect(changes).toMatchObject({
    'goal.change': ['name', 'target', 'targetDate'],
    'category.change': ['name'],
    'account.rate': ['exchangeRate', 'rateDate'],
    'account.lock': ['lockedUntil'],
    'holding.price': ['price', 'priceDate'],
  });
});

it('shows a family the same lines, and nobody anything else', async () => {
  const [ravi, meera] = [await server.join('ravi'), await server.join('meera')];
  await asha.call('POST', '/api/connections', { email: ravi.email });
  const waiting = await ravi.call('GET', '/api/connections');
  await ravi.call('POST', `/api/connections/${/"id":"([\w-]{36})"/.exec(waiting.text)![1]}`, { accept: true });
  const { id: home } = (await asha.call('POST', '/api/spaces', { name: 'Home' })).body;
  await asha.call('POST', '/api/contacts/invite', { spaceId: home, role: 'viewer', userId: ravi.id });
  const [invitation] = (await ravi.call('GET', '/api/invitations')).body;
  await ravi.call('POST', `/api/invitations/${invitation.id}`, { accept: true });
  await asha.call('POST', '/api/goals', { spaceId: home, name: 'Car', target: 5, targetDate: null, accountIds: [] });
  await asha.call('PATCH', `/api/spaces/${home}/members/${ravi.id}`, { role: 'editor' });

  const seen = await history(ravi, `space=${home}`);
  expect(seen).toEqual(await history(asha, `space=${home}`));
  expect(seen.slice(0, 2)).toMatchObject([
    { action: 'member.role', name: ravi.name, changes: [{ field: 'role', from: 'viewer', to: 'editor' }] },
    { action: 'goal.add', name: 'Car', who: asha.name, spaceName: 'Home' },
  ]);
  expect((await meera.call('GET', `/api/history?space=${home}`)).status).toBe(404);
  expect(JSON.stringify(await history(meera))).not.toMatch(/Car|Lunch|asha/);
  // What belongs to no space is only for the person it is about.
  expect((await history(ravi)).filter(line => !line.spaceName && line.who === asha.name)).toEqual([]);
});

it('notes logins, and shows an admin the server but no money', async () => {
  expect((await history(asha)).filter(line => line.action === 'user.login')).toHaveLength(1);
  await server.admin.call('PUT', '/api/admin/features/goals', { enabled: true });
  const { rows } = (await server.admin.call('GET', '/api/admin/history?pageSize=500')).body as { rows: HistoryItem[] };
  expect(rows[0]).toMatchObject({ action: 'feature.change', who: server.admin.name });
  expect(rows.some(line => line.action === 'user.join')).toBe(true);
  expect(rows.filter(line => !/^(user|feature|server|reset|backup|secret|reader)\./.test(line.action))).toEqual([]);
  expect(rows.filter(line => line.action === 'user.login')).toEqual([]);
  expect((await asha.call('GET', '/api/admin/history')).status).toBe(403);
});

it('cannot be changed, and goes only with its space', async () => {
  const refused = async (run: Promise<unknown>) =>
    expect(String((await run.catch((error: Error) => error.cause))?.valueOf())).toMatch(/cannot be changed/);
  await refused(server.db.update(historyDetail).set({ name: 'x' }));
  await refused(server.db.delete(historyDetail));
  await refused(server.db.execute(sql`truncate history_detail`));

  const group = (await asha.call('POST', '/api/splitting/groups', { name: 'Trip', people: ['Meera'] })).body.id;
  const person = (await asha.call('POST', `/api/splitting/groups/${group}/people`, { name: 'Sam' })).body.id;
  const details = () => server.db.$count(historyDetail, eq(historyDetail.spaceId, group));
  expect(await details()).toBeGreaterThan(0);
  await server.db.delete(space).where(eq(space.id, group));
  expect(await details()).toBe(0);
  expect(await server.db.$count(auditLog, eq(auditLog.subjectId, person))).toBe(1);
  expect(await server.db.$count(authUser)).toBeGreaterThan(3);
});
