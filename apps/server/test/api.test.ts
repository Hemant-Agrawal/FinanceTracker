import { randomUUID } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import express from 'express';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApiHandler } from '@/api/handler';
import { ROUTES } from '@/api/routes';
import type { Actor } from '@/core/actor';
import { addAttachment } from '@/core/attachments';
import { createApiKey, listApiKeys, removeApiKey } from '@/core/api-keys';
import { setFeature } from '@/core/features';
import { getEntry } from '@/core/edit';
import { createFamilySpace } from '@/core/spaces';
import type { Database } from '@/db/client';
import { apiKey, auditLog, authUser } from '@/db/schema';
import { APP_URL, createAdmin, createDatabase, createMember, openAccount, privateSpace } from './helpers';

let db: Database;
let admin: Actor;
let asha: Actor;
let own: string;
let bank: string;
let family: string;
let joint: string;
let reader: string;
let writer: string;
let server: Server;
let base: string;

beforeAll(async () => {
  ({ db } = await createDatabase());
  admin = await createAdmin(db);
  asha = await createMember(db, admin, 'asha');
  own = await privateSpace(db, asha);
  bank = await openAccount(db, asha, own, 'HDFC', 50_000_00);
  family = (await createFamilySpace(db, asha, 'Home')).id;
  joint = await openAccount(db, asha, family, 'Joint', 10_000_00);
  const make = async (access: 'read' | 'write') =>
    (await createApiKey(db, asha, APP_URL, { name: `My ${access}`, access, spaceIds: [own] })).token;
  reader = await make('read');
  writer = await make('write');
  const app = express();
  app.use(express.json());
  app.use(
    '/api/v1',
    createApiHandler(db, () => APP_URL)
  );
  server = app.listen(0, '127.0.0.1');
  await new Promise(done => server.once('listening', done));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;
});
afterAll(() => void server.close());

async function call(path: string, token: string | null, method = 'GET', body?: unknown) {
  const response = await fetch(base + path, {
    method,
    headers: { ...(token && { authorization: `Bearer ${token}` }), 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

const lunch = () => ({
  type: 'expense',
  accountId: bank,
  amount: 250_00,
  category: 'Eating out',
  date: '2026-12-20',
  description: 'Lunch',
});

describe('the API', () => {
  it('opens nothing without a key', async () => {
    for (const { method, path } of ROUTES) {
      const at = path.replace('{id}', randomUUID());
      for (const token of [null, 'rb_wrong']) {
        expect((await call(at, token, method.toUpperCase(), method === 'get' ? undefined : {})).status, path).toBe(401);
      }
    }
    expect((await call('/people', reader)).status).toBe(404);
  });

  it('answers every address that reads', async () => {
    for (const { path } of ROUTES.filter(item => item.method === 'get' && !item.path.includes('{id}'))) {
      const query =
        path === '/categories' ? `?space=${own}` : path === '/reports/totals' ? '?from=2026-01-01&to=2026-12-31' : '';
      expect((await call(path + query, reader)).status, path).toBe(200);
    }
    const card = { card: { measure: 'spent', group: 'month' }, period: 'last_6_months' };
    expect((await call('/reports/card', reader, 'POST', card)).body.labels).toHaveLength(6);
  });

  it('writes down, changes, deletes and restores', async () => {
    expect((await call('/transactions', reader, 'POST', lunch())).status).toBe(403);
    const id = randomUUID();
    expect(await call('/transactions', writer, 'POST', { ...lunch(), id })).toEqual({ status: 200, body: { id } });
    // Sent again, for example after a lost connection.
    await call('/transactions', writer, 'POST', { ...lunch(), id });
    expect((await call('/transactions?search=lunch', reader)).body.total).toBe(1);
    // Someone who sees "Eating out" as "Essen gehen" searches for that.
    expect((await call('/transactions?search=essen', reader)).body.total).toBe(0);
    const named = await call('/transactions?search=essen&searchCategories=Fuel,Eating%20out', reader);
    expect(named.body.total).toBe(1);
    expect((await call(`/transactions/${id}`, writer, 'PUT', { ...lunch(), amount: 300_00 })).status).toBe(204);
    expect((await getEntry(db, asha, id)).amount).toBe(300_00);
    expect((await call(`/transactions/${id}`, reader, 'DELETE')).status).toBe(403);
    expect((await call(`/transactions/${id}`, writer, 'DELETE')).status).toBe(204);
    expect((await call('/transactions?search=lunch', reader)).body.total).toBe(0);
    expect((await call(`/transactions/${id}/restore`, writer, 'POST')).status).toBe(204);
    const log = await db.select().from(auditLog).where(eq(auditLog.subjectId, id));
    expect(new Set(log.map(row => row.via))).toEqual(new Set(['api']));
  });

  it('knows tags and files', async () => {
    const { id } = (await call('/transactions', writer, 'POST', { ...lunch(), tags: ['Trip'] })).body;
    expect((await call('/tags', reader)).body).toMatchObject([{ name: 'Trip', count: 1 }]);
    expect((await call(`/transactions/${id}/tags`, writer, 'PUT', { tags: ['Work'] })).status).toBe(204);
    expect((await call('/transactions?tag=work', reader)).body.total).toBe(1);
    const data = Buffer.concat([Buffer.from('255044462d', 'hex'), Buffer.from('1.7 test')]);
    await addAttachment(db, asha, id, { name: 'bill "1".pdf', data });
    const [file] = (await call(`/transactions/${id}/files`, reader)).body;
    const response = await fetch(`${base}/files/${file.id}`, { headers: { authorization: `Bearer ${reader}` } });
    expect(Buffer.from(await response.arrayBuffer()).equals(data)).toBe(true);
    expect(response.headers.get('content-type')).toBe('application/pdf');
    expect(response.headers.get('content-disposition')).toMatch(/^attachment; /);
    await call(`/transactions/${id}`, writer, 'DELETE');
    expect((await call(`/files/${file.id}`, reader)).status).toBe(404);
  });

  it('stays in the spaces that were chosen', async () => {
    expect((await call('/spaces', reader)).body.map((item: { name: string }) => item.name)).toEqual(['Private']);
    expect((await call(`/accounts?space=${family}`, reader)).status).toBe(404);
    expect((await call('/accounts', reader)).body.map((item: { name: string }) => item.name)).toEqual(['HDFC', 'Cash']);
    expect((await call('/transactions', writer, 'POST', { ...lunch(), accountId: joint })).status).toBe(404);
    const moved = { type: 'transfer', accountId: bank, toAccountId: joint, amount: 100, date: '2026-12-20' };
    expect((await call('/transactions', writer, 'POST', { ...moved, description: 'x' })).status).toBe(404);
  });

  it('says what is wrong with a request', async () => {
    expect((await call('/transactions', writer, 'POST', { ...lunch(), amount: -5 })).body.message).toMatch(/^amount: /);
    expect((await call('/transactions/nonsense', reader)).status).toBe(400);
    expect((await call('/categories', reader)).status).toBe(400);
  });

  it('describes itself', async () => {
    const { status, body } = await call('/openapi.json', null);
    expect(status).toBe(200);
    expect(Object.keys(body.paths)).toEqual([...new Set(ROUTES.map(item => item.path))]);
    expect(body.paths['/transactions'].post.requestBody.content['application/json'].schema.required).toEqual([
      'type',
      'accountId',
      'amount',
      'date',
      'description',
    ]);
    expect(JSON.stringify(body)).not.toMatch(/asha|HDFC/i);
  });
});

describe('keys', () => {
  it('are stored as a fingerprint, and belong to one person', async () => {
    const rows = await db.select().from(apiKey);
    expect(JSON.stringify(rows)).not.toContain(reader);
    const other = await createMember(db, admin, 'other');
    expect(await listApiKeys(db, other)).toEqual([]);
    await expect(removeApiKey(db, other, rows[0]!.id)).rejects.toMatchObject({ kind: 'missing' });
    const wish = { name: 'x', access: 'read' as const, spaceIds: [own] };
    await expect(createApiKey(db, other, APP_URL, wish)).rejects.toMatchObject({ kind: 'missing' });
    // A key cannot make another one.
    await expect(createApiKey(db, { ...asha, via: 'api' }, APP_URL, wish)).rejects.toMatchObject({ kind: 'forbidden' });
  });

  it('stop working when they are removed, turned off, or their person is blocked', async () => {
    const status = async () => (await call('/spaces', reader)).status;
    await db.update(authUser).set({ blockedAt: new Date() }).where(eq(authUser.id, asha.userId));
    expect(await status()).toBe(401);
    await db.update(authUser).set({ blockedAt: null }).where(eq(authUser.id, asha.userId));
    await setFeature(db, admin, 'api', false);
    expect(await status()).toBe(401);
    await setFeature(db, admin, 'api', true);
    expect(await status()).toBe(200);
    const own = (await listApiKeys(db, asha)).find(item => item.access === 'read')!;
    await removeApiKey(db, asha, own.id);
    expect(await status()).toBe(401);
  });

  it('are slowed down when they ask too much', async () => {
    const statuses = new Set<number>();
    for (let round = 0; round < 25; round++) {
      const answers = await Promise.all(Array.from({ length: 10 }, () => call('/spaces', writer)));
      answers.forEach(item => statuses.add(item.status));
    }
    // A new minute can begin in between, which only lets more through at first.
    expect(statuses.has(200)).toBe(true);
    expect(statuses.has(429)).toBe(true);
  });
});
