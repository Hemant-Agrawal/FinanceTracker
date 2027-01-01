import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ROUTES } from '@/api/routes';
import type { Database } from '@/db/client';
import { addressOf, fillSpace, type Example } from './household';
import { routesOf, startServer, type Call, type Person, type Server } from './server';

/*
 * Someone with a login changes the numbers in an address or a request to those of another person. Every address of the
 * app is tried, also ones added later, because the list comes from the server itself.
 */

type Household = Awaited<ReturnType<typeof fillSpace>>;
const UUID = /[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/g;
const SECRET = /privword|famword/i;

let server: Server;
let owner: Person;
let own: Household;
let family: Household;
let familyId: string;
let viewer: Person;
/** Everything the owner has, by row. */
let ownIds: Set<string>;
let familyIds: Set<string>;

/** Every row of the database as text, without what changes by itself. */
async function rowsOf(db: Database): Promise<Set<string>> {
  const tables = await db.execute<{ name: string }>(
    sql`select table_name as name from information_schema.tables where table_schema = 'public'`
  );
  const rows = tables.rows
    .filter(({ name }) => !['auth_rate_limit', 'auth_session', 'job_status'].includes(name))
    .map(async ({ name }) => {
      const found = await db.execute<{ row: string }>(sql.raw(`select to_jsonb(t)::text as row from "${name}" t`));
      return found.rows.map(({ row }) => `${name} ${row}`);
    });
  return new Set((await Promise.all(rows)).flat());
}
const without = (all: Set<string>, some: Set<string>) => [...all].filter(row => !some.has(row));
const idsIn = (rows: string[]) => new Set(rows.flatMap(row => /"id": "([0-9a-f-]{36})"/.exec(row)?.[1] ?? []));

async function connect(a: Person, b: Person): Promise<void> {
  await a.call('POST', '/api/connections', { email: b.email });
  const [asked] = (await b.call('GET', '/api/connections')).text.match(UUID)!;
  await b.call('POST', `/api/connections/${asked}`, { accept: true });
}

beforeAll(async () => {
  server = await startServer();
  owner = await server.join('owner');
  viewer = await server.join('viewer');
  await connect(owner, viewer);
  familyId = (await owner.call('POST', '/api/spaces', { name: 'Famword' })).body.id;
  await owner.call('POST', '/api/contacts/invite', { spaceId: familyId, role: 'viewer', userId: viewer.id });
  const [invitation] = (await viewer.call('GET', '/api/invitations')).body;
  await viewer.call('POST', `/api/invitations/${invitation.id}`, { accept: true });

  const before = await rowsOf(server.db);
  own = await fillSpace(server, owner, owner.spaceId, 'Privword');
  const between = await rowsOf(server.db);
  family = await fillSpace(server, owner, familyId, 'Famword');
  ownIds = idsIn(without(between, before)).add(owner.spaceId);
  familyIds = idsIn(without(await rowsOf(server.db), between)).add(familyId);
}, 60_000);
afterAll(() => server.app.close());

/** Requests that name a person or a space, next to those in the household. `NOBODY` is replaced by the other's ids. */
const NOBODY = crypto.randomUUID();
function moreExamples(me: Person, { ids }: Household): Example[] {
  const spend = { type: 'expense', category: 'Fuel', amount: 1, date: '2026-12-01', description: 'x' };
  return [
    { route: 'POST /api/invites', body: { target: { spaceId: NOBODY, role: 'viewer' } } },
    {
      route: 'POST /api/contacts/invite',
      body: { spaceId: ids.group, role: 'editor', personId: ids.friend, userId: NOBODY },
    },
    { route: 'POST /api/invitations/:id', params: [NOBODY], body: { accept: true } },
    { route: 'POST /api/connections/:id', params: [NOBODY], body: { accept: true } },
    { route: 'POST /api/spaces', body: { name: 'x', members: [{ userId: NOBODY, role: 'viewer' }] } },
    { route: 'PATCH /api/spaces/:id/members/:userId', params: [NOBODY, me.id], body: { role: 'owner' } },
    { route: 'PATCH /api/spaces/:id/members/:userId', params: [ids.group!, NOBODY], body: { role: 'owner' } },
    { route: 'DELETE /api/spaces/:id/members/:userId', params: [NOBODY, owner.id] },
    { route: 'PUT /api/transactions/:id/family', params: [ids.moreSpent!], body: { familyId: NOBODY } },
    { route: 'PUT /api/transactions/:id/family', params: [NOBODY], body: { familyId: ids.spaceId } },
    { route: 'POST /api/transactions', body: { ...spend, accountId: ids.bank, familyId: NOBODY } },
    // The id someone gives a new transaction, so that sending it twice adds it once.
    { route: 'POST /api/transactions', body: { ...spend, accountId: ids.bank, id: ids.spent } },
    { route: 'PATCH /api/notifications/:id', params: [NOBODY], body: { read: true } },
    { route: 'POST /api/splitting/groups', body: { name: 'x', people: ['y'], contactIds: [NOBODY] } },
    { route: 'POST /api/splitting/with', body: { people: [], contactIds: [NOBODY] } },
    {
      route: 'PUT /api/vault/:id/shares',
      params: [ids.item!],
      body: { shares: [{ userId: NOBODY, expiresAt: null }] },
    },
    { route: 'PUT /api/handover/trustees/:userId', params: [NOBODY], body: { waitDays: 7 } },
    { route: 'POST /api/handover/trustees/:userId/answer', params: [NOBODY], body: { allow: true } },
    { route: 'POST /api/api-keys', body: { name: 'x', access: 'write', spaceIds: [NOBODY] } },
    { route: 'GET /api/history', query: { space: NOBODY } },
    { route: 'GET /api/history', query: { subject: NOBODY } },
  ];
}

const replaceAt = (value: unknown, path: string[], by: string): unknown => {
  const [key, ...rest] = path;
  if (key === undefined) return by;
  const copy = (Array.isArray(value) ? [...value] : { ...(value as object) }) as Record<string, unknown>;
  copy[key] = replaceAt(copy[key], rest, by);
  return copy;
};
/** Where in a request an id stands. */
const idsWithin = (value: unknown, path: string[] = []): { path: string[]; id: string }[] => {
  if (typeof value === 'string') return value.length === 36 && value.match(UUID) ? [{ path, id: value }] : [];
  if (value === null || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, item]) => idsWithin(item, [...path, key]));
};

/** The same request once for each id in it, with that one replaced by the matching one of someone else. */
function forged(example: Example, mine: Household, theirs: string[], matching: Record<string, string>): Example[] {
  const instead = (id: string) => {
    if (id === NOBODY) return theirs;
    const kind = Object.keys(mine.ids).find(key => mine.ids[key] === id);
    return kind && matching[kind] ? [matching[kind]] : [];
  };
  return idsWithin(example).flatMap(({ path, id }) =>
    instead(id).map(other => replaceAt(example, path, other) as Example)
  );
}

interface Attack {
  me: Person;
  mine: Household;
  theirs: Household[];
  /** What this person may see all the same. */
  mayRead?: Set<string>;
  secret?: RegExp;
}

/** Returns every request that got through or showed something, and every row that is not as it was. */
async function attack({ me, mine, theirs, mayRead = new Set(), secret = SECRET }: Attack): Promise<string[]> {
  const problems: string[] = [];
  const before = await rowsOf(server.db);
  const watched = new Set([...ownIds, ...familyIds, ...(mayRead.size ? [] : [owner.id])]);
  const known = [...mine.examples, ...moreExamples(me, mine)];
  const requests = theirs.flatMap(({ ids }) => {
    const all = [...new Set([...Object.values(ids), owner.id])];
    return known.flatMap(example => forged(example, mine, all, ids));
  });
  const everything = { space: 'all', today: '2026-12-28', day: '2026-12-28', month: '2026-12', amount: '100' };
  for (const route of routesOf(server.app)) {
    const holders = route.path.match(/:\w+/g)?.length ?? 0;
    if (holders === 0) {
      if (route.method === 'GET') requests.push({ route: route.name, query: { ...everything, pageSize: '500' } });
      continue;
    }
    // Addresses without an example get every id there is, with nothing sent along.
    if (known.some(example => example.route === route.name)) continue;
    for (const id of watched) requests.push({ route: route.name, params: Array(holders).fill(id), body: {} });
  }

  const run = async (example: Example) => {
    const { method, url } = addressOf(example);
    const answer = await me.call(method, url, method === 'GET' ? undefined : example.body);
    const sent = JSON.stringify(example);
    const line = `${answer.status} ${method} ${url} ${JSON.stringify(example.body ?? '')}`;
    if (answer.status >= 500) problems.push(`crashed: ${line}`);
    const shown = (answer.text.match(UUID) ?? []).filter(id => watched.has(id) && !mayRead.has(id));
    if (secret.test(answer.text) || shown.some(id => !sent.includes(id))) problems.push(`leaked: ${line}`);
  };
  for (let at = 0; at < requests.length; at += 20) await Promise.all(requests.slice(at, at + 20).map(run));

  const after = await rowsOf(server.db);
  // A dashboard is private to its owner, and an account named in it only counts for who may see that account.
  const touched = (row: string) => !/^dashboard /.test(row) && (row.match(UUID) ?? []).some(id => watched.has(id));
  problems.push(
    ...without(before, after)
      .filter(touched)
      .map(row => `changed: ${row}`)
  );
  problems.push(
    ...without(after, before)
      .filter(touched)
      .map(row => `added: ${row}`)
  );
  expect(requests.length).toBeGreaterThan(300);
  return problems;
}

describe('with the numbers of someone else', () => {
  it('a stranger sees and changes nothing', { timeout: 60_000 }, async () => {
    const me = await server.join('stranger');
    const mine = await fillSpace(server, me, me.spaceId, 'Mine');
    expect(await attack({ me, mine, theirs: [own, family] })).toEqual([]);
  });

  it('the admin of the server does not either', { timeout: 60_000 }, async () => {
    const me = server.admin;
    const mine = await fillSpace(server, me, me.spaceId, 'Boss');
    const problems = await attack({ me, mine, theirs: [own, family] });
    // Admins manage logins, so they see who there is, and may block them. Never their money.
    expect(
      problems.filter(line => !/\/api\/(admin|history)|^(changed|added): (auth_user|audit_log) /.test(line))
    ).toEqual([]);
    await me.call('PUT', `/api/admin/people/${owner.id}/blocked`, { blocked: false });
  });

  it('someone who may only look at a family space changes nothing there', { timeout: 60_000 }, async () => {
    const mine = await fillSpace(server, viewer, viewer.spaceId, 'Looks');
    const mayRead = new Set([...familyIds, owner.id]);
    const problems = await attack({ me: viewer, mine, theirs: [family], mayRead, secret: /privword/i });
    // Their own notes, keys and assistants may name an account they can see.
    const OWN = /^added: (vault_item|handover_note|api_key|ai_connection|audit_log) /;
    expect(problems.filter(line => !OWN.test(line))).toEqual([]);
  });
});

describe('a key for programs, or an assistant', () => {
  const WORD = /hiddenword|privword|famword/i;
  let me: Person;
  let mine: Household;
  let hidden: Household;

  beforeAll(async () => {
    me = await server.join('keeper');
    mine = await fillSpace(server, me, me.spaceId, 'Mine');
    const { id } = (await me.call('POST', '/api/spaces', { name: 'Hiddenword' })).body;
    hidden = await fillSpace(server, me, id, 'Hiddenword');
  }, 60_000);

  it('opens only the spaces it was made for', async () => {
    const { token } = (await me.call('POST', '/api/api-keys', { name: 'k', access: 'write', spaceIds: [me.spaceId] }))
      .body;
    const program: Call = server.callWith({ authorization: `Bearer ${token}` });
    for (const { ids } of [hidden, own]) {
      for (const { method, path } of ROUTES) {
        const url = `/api/v1${path.replace('{id}', path.startsWith('/files') ? ids.file! : ids.spent!)}`;
        const query = `?space=${ids.spaceId}&from=2026-12-01&to=2026-12-31&period=this_month`;
        const body = { type: 'expense', accountId: ids.bank, category: 'Fuel', amount: 1, date: '2026-12-01' };
        const answer = await program(method, url + query, method === 'get' ? undefined : { ...body, description: 'x' });
        expect(answer.text, url).not.toMatch(WORD);
        if (path.includes('{id}')) expect(answer.status, url).toBeGreaterThanOrEqual(400);
      }
    }
    expect((await program('GET', '/api/v1/transactions')).text).toMatch(/mine/i);
  });

  it('finds nothing by the ids of other spaces', async () => {
    const { token } = (await me.call('POST', '/api/assistants', { name: 'a', access: 'mixed', spaceIds: [me.spaceId] }))
      .body;
    const headers = { authorization: `Bearer ${token}`, accept: 'application/json, text/event-stream' };
    const ask = async (method: string, params: unknown) =>
      (await server.callWith(headers)('POST', '/mcp', { jsonrpc: '2.0', id: 1, method, params })).body.result;
    const { tools } = (await ask('tools/list', {})) as {
      tools: { name: string; inputSchema: { properties: Record<string, { format?: string }> } }[];
    };
    const byId = tools.flatMap(({ name, inputSchema }) =>
      Object.entries(inputSchema.properties).flatMap(([field, { format }]) =>
        format === 'uuid' ? [{ name, field }] : []
      )
    );
    expect(byId.length).toBeGreaterThan(5);
    for (const { name, field } of byId) {
      for (const { ids } of [hidden, own]) {
        for (const id of [ids.spent, ids.rent, ids.goal, ids.file]) {
          const answer = await ask('tools/call', { name, arguments: { [field]: id } });
          expect(answer.isError, `${name} ${field}`).toBe(true);
          expect(JSON.stringify(answer)).not.toMatch(WORD);
        }
      }
    }
    for (const { name } of tools.filter(tool => /^(list|get|search|check)/.test(tool.name))) {
      expect(JSON.stringify(await ask('tools/call', { name, arguments: {} })), name).not.toMatch(WORD);
    }
  });

  it('works for its owner, so the refusals above say something', async () => {
    for (const example of mine.examples) {
      const { method, url } = addressOf(example);
      const answer = await me.call(method, url, example.body);
      expect(answer.status, `${example.route}: ${answer.text}`).toBeLessThan(300);
    }
  });
});

it('opens nothing without a login', async () => {
  const PUBLIC = [
    'GET /api/status',
    'GET /api/home-proof',
    'POST /api/setup',
    'POST /api/links/check',
    'POST /api/join',
    'POST /api/reset',
    'POST /api/forgot',
  ];
  for (const { name, method, path } of routesOf(server.app)) {
    const answer = await server.visitor(
      method,
      path.replace(/:\w+/g, own.ids.bank!),
      method === 'GET' ? undefined : {}
    );
    if (PUBLIC.includes(name)) expect(answer.text).not.toMatch(SECRET);
    else expect(answer.status, name).toBe(401);
  }
});
