import { gzipSync } from 'node:zlib';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { cleaned } from '@/core/clean-text';
import { authRateLimit } from '@/db/schema';
import { addressOf, fillSpace, type Example } from './household';
import { routesOf, startServer, type Person, type Server } from './server';

/*
 * What careless people, broken programs and attackers send. Nothing may crash the server, and every refusal has to say
 * what is wrong in words someone without a technical background understands.
 */

let server: Server;
let person: Person;
let examples: Example[];
let token: string;
beforeAll(async () => {
  server = await startServer();
  person = await server.join('careless');
  const { examples: all, tokens } = await fillSpace(server, person, person.spaceId, 'Thing');
  // Without what is removed: the next tries need it.
  examples = all.filter(({ route }) => !route.startsWith('DELETE'));
  token = tokens!.api;
}, 30_000);
afterAll(() => server.app.close());

const LONG = 'W'.repeat(50_000);
const NONSENSE: unknown[] = [
  undefined,
  null,
  '',
  '   ',
  'abc',
  '12,34abc',
  '-1',
  '१२३४',
  '\u0000',
  'a\u0000b',
  '\ud800',
  "'; DROP TABLE posting;--",
  LONG,
  '0001-01-01',
  '1726-01-01',
  '9999-12-31',
  '2026-02-30',
  '31/12/2026',
  -1,
  0.5,
  1e308,
  2 ** 53,
  true,
  [],
  {},
  [null],
];
const IMPOSSIBLE_DAYS = ['0001-01-01', '1726-01-01', '9999-12-31', '2026-02-30', '31/12/2026', 'abc', '-1', '१२३४'];
const TECHNICAL = /\b(expected|received|undefined|null|string|JSON|token|regex|pattern|union|NaN|Invalid)\b/;

const places = (value: unknown, path: string[] = []): string[][] =>
  value !== null && typeof value === 'object'
    ? [...(path.length ? [path] : []), ...Object.entries(value).flatMap(([key, item]) => places(item, [...path, key]))]
    : [path];
const at = (value: unknown, path: string[]): unknown =>
  path.reduce<unknown>((inner, key) => (inner as Record<string, unknown>)[key], value);
const put = (value: unknown, [key, ...rest]: string[], next: unknown): unknown => {
  if (key === undefined) return next;
  const copy = (Array.isArray(value) ? [...value] : { ...(value as object) }) as Record<string, unknown>;
  copy[key] = put(copy[key], rest, next);
  return copy;
};
const inParts = async <T>(items: T[], run: (item: T) => Promise<void>) => {
  for (let from = 0; from < items.length; from += 20) await Promise.all(items.slice(from, from + 20).map(run));
};

it('survives nonsense in every field of every form', { timeout: 60_000 }, async () => {
  const problems = new Set<string>();
  const tries = examples.flatMap(example =>
    places(example.body ?? {})
      .filter(path => path.length > 0)
      .flatMap(path => NONSENSE.map(value => ({ example, path, value })))
  );
  await inParts(tries, async ({ example, path, value }) => {
    const { method, url } = addressOf(example);
    const answer = await person.call(method, url, put(example.body, path, value));
    const where = `${example.route} ${path.join('.')} = ${JSON.stringify(value)?.slice(0, 30)}: ${answer.text.slice(0, 120)}`;
    if (answer.status >= 500) problems.add(`crashed ${where}`);
    const isDay = /^\d{4}-\d\d-\d\d$/.test(String(at(example.body, path)));
    if (isDay && answer.status < 300 && IMPOSSIBLE_DAYS.includes(value as string))
      problems.add(`took the day ${where}`);
    if (answer.status >= 400 && TECHNICAL.test(answer.body.message)) problems.add(`unclear ${where}`);
  });
  expect(tries.length).toBeGreaterThan(5000);
  expect([...problems]).toEqual([]);
});

it('survives nonsense in addresses and what follows them', { timeout: 60_000 }, async () => {
  const words = ['%00', 'a%00b', '%ED%A0%80', '%', '-1', '1e999', '1726-01-01', '9999-12-31', 'x'.repeat(3000), '😀'];
  const urls = routesOf(server.app).flatMap(({ method, path, query }) => {
    const fields = query ? ['space', 'today', 'day', 'month', 'from', 'page', 'pageSize', 'search', 'subject'] : [];
    return words.flatMap(word => [
      ...(path.includes(':') ? [{ method, url: path.replace(/:\w+/g, word) }] : []),
      ...fields.map(field => ({ method, url: `${path}?today=2026-12-28&${field}=${word}` })),
    ]);
  });
  const crashed: string[] = [];
  await inParts(urls, async ({ method, url }) => {
    const answer = await person.call(method, url, method === 'GET' ? undefined : {});
    if (answer.status >= 500 || answer.ms > 5000) crashed.push(`${answer.status} ${method} ${url.slice(0, 120)}`);
  });
  expect(crashed).toEqual([]);
});

it('refuses requests that are broken as a whole', async () => {
  const send = async (path: string, body: string | Uint8Array, headers: Record<string, string> = {}) => {
    const call = server.callWith({ authorization: `Bearer ${token}`, 'content-type': 'application/json', ...headers });
    return call('POST', path, body);
  };
  const deep = `{"text":${'['.repeat(40_000)}${']'.repeat(40_000)}}`;
  for (const path of ['/api/setup', '/api/v1/transactions', '/bank-messages', '/mcp']) {
    for (const body of ['{', '"x"', 'null', '[]', deep, new Uint8Array([123, 34, 255, 254, 34, 58, 49, 125])]) {
      const answer = await send(path, body);
      expect(answer.status, `${path} ${String(body).slice(0, 20)}`).toBeGreaterThanOrEqual(400);
      expect(answer.status, `${path} ${String(body).slice(0, 20)}`).toBeLessThan(500);
    }
    expect((await send(path, JSON.stringify({ a: LONG.repeat(3) }))).status).toBe(413);
    expect((await send(path, '{}', { 'content-encoding': 'gzip' })).status).toBe(400);
    // Small to send, large once it is unpacked.
    const bomb = gzipSync(JSON.stringify({ a: 'x'.repeat(5_000_000) }));
    expect((await send(path, bomb, { 'content-encoding': 'gzip' })).status).toBe(413);
  }
});

it('answers only the login addresses the app uses', async () => {
  await server.db.delete(authRateLimit);
  for (const path of [
    'update-user',
    'delete-user',
    'change-email',
    'sign-up/email',
    'revoke-session',
    'list-accounts',
  ]) {
    expect((await person.call('POST', `/api/auth/${path}`, { name: '', role: 'admin' })).status, path).toBe(404);
  }
  expect((await person.call('GET', '/api/me')).body).toMatchObject({ name: person.name, role: 'member' });
});

it('says what is wrong with a date', async () => {
  const { id } = (
    await person.call('POST', '/api/accounts', {
      spaceId: person.spaceId,
      name: 'Dates',
      kind: 'bank',
      date: '2026-01-01',
    })
  ).body;
  const spend = { type: 'expense', accountId: id, category: 'Fuel', amount: 5, description: 'x' };
  const say = async (date: string) => (await person.call('POST', '/api/transactions', { ...spend, date })).body.message;
  expect(await say('1726-01-01')).toBe('Choose a year between 1900 and 2199.');
  expect(await say('2106-01-01')).toBe('This date is more than a year ahead. Check the year.');
  expect(await say('letters')).toBe('Use a date like 2026-12-25.');
  expect(await say('')).toBe('Use a date like 2026-12-25.');
  const bill = { name: 'Rent', kind: 'bill', amount: 5, accountId: id, category: 'Home', frequency: 'weekly' };
  const old = await person.call('POST', '/api/bills', { ...bill, nextDue: '1950-01-01', remindDaysBefore: 3 });
  expect(old.body.message).toBe('This date is more than 10 years ago. Check the year.');
});

it('says what is wrong with a phone number, an account number and a UPI ID', async () => {
  const save = async (fields: Record<string, string>) => {
    const body = { kind: 'account', label: 'Bank', accountId: null, fields };
    return (await person.call('POST', '/api/vault', body)).body.message;
  };
  // An account has to be chosen first, so the fields of a wrong one are checked before that.
  for (const phone of ['abc', '98765 4321O', '12', '1'.repeat(40)])
    expect(await save({ phone })).toMatch(/digits only/);
  for (const accountNumber of ['abc', '😀', '1']) expect(await save({ accountNumber })).toMatch(/typing mistake/);
  for (const upiId of ['asha', 'asha @bank', '@']) expect(await save({ upiId })).toMatch(/name@bank/);
  for (const phone of ['+91 98765 43210', '022-2345 6789']) expect(await save({ phone })).toMatch(/Choose the account/);
});

it('takes out what nobody can see, and keeps what languages need', () => {
  expect(cleaned({ name: ' a\u0000b\u200b\u202ec ', list: ['\u200d', '\ufeff'] })).toEqual({
    name: ' abc ',
    list: ['', ''],
  });
  for (const text of ['क्\u200dष', '👨\u200d👩\u200d👧', 'Zoë – ₹5\n\tnext']) expect(cleaned(text)).toBe(text);
  expect(cleaned('\ud800x')).toBe('\ufffdx');
  expect(cleaned({ password: 'a\u200bb' })).toEqual({ password: 'a\u200bb' });
});
