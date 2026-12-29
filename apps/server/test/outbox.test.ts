import { createServer, type AddressInfo, type Server } from 'node:net';
import { afterEach, beforeAll, beforeEach, expect, it } from 'vitest';
import { readConfig } from '@/config';
import { emailOutbox } from '@/db/schema';
import type { Database } from '@/db/client';
import { createMailer } from '@/email';
import { queueEmail, sendQueued } from '@/outbox';
import { createDatabase } from './helpers';

const NOW = new Date('2026-12-30T10:00:00Z');
const minutes = (count: number) => new Date(NOW.getTime() + count * 60_000);
let db: Database;
let server: Server | undefined;

beforeAll(async () => void ({ db } = await createDatabase()));
beforeEach(async () => {
  await db.delete(emailOutbox);
  for (const name of ['a', 'b', 'c']) {
    await queueEmail(db, { to: `${name}@example.test`, subject: 'Rent is due', text: 'Tomorrow' });
  }
  await db.update(emailOutbox).set({ sendAfter: NOW });
});
afterEach(() => void server?.close());

const waiting = () => db.select().from(emailOutbox).orderBy(emailOutbox.to);
const problem = (code: string) => Object.assign(new Error(code), { code });
const mailerFor = (port: number) =>
  createMailer(
    readConfig({
      DATABASE_URL: 'postgres://x',
      APP_SECRET: 'x'.repeat(32),
      APP_URL: 'http://localhost:3000',
      SMTP_URL: `smtp://me:wrong@127.0.0.1:${port}`,
      SMTP_FROM: 'money@example.test',
    })
  )!;

it('asks a server that is down only once, and tries everything again later', async () => {
  let tries = 0;
  const send = async () => {
    tries++;
    throw problem('ETIMEDOUT');
  };
  await expect(sendQueued(db, send, NOW)).rejects.toThrow('could not be sent');
  expect(tries).toBe(1);
  expect((await waiting()).map(item => [item.attempts, item.sendAfter])).toEqual(Array(3).fill([1, minutes(2)]));
  await sendQueued(db, send, minutes(1));
  expect(tries).toBe(1);

  const sent: string[] = [];
  await sendQueued(db, async email => void sent.push(...email.to), minutes(2));
  expect(sent.sort()).toEqual(['a@example.test', 'b@example.test', 'c@example.test']);
  expect(await waiting()).toEqual([]);
});

it('sends the others when one address is refused, and gives that one up after eight tries', async () => {
  const send = async ({ to }: { to: string[] }) => {
    if (to[0] === 'a@example.test') throw problem('EENVELOPE');
  };
  let now = NOW;
  for (let round = 1; round <= 8; round++) {
    await expect(sendQueued(db, send, now)).rejects.toThrow('1 emails could not be sent');
    const [left, ...others] = await waiting();
    expect(others).toEqual([]);
    expect(left?.attempts).toBe(round < 8 ? round : undefined);
    if (left) now = left.sendAfter;
  }
});

it('keeps the emails when nothing listens, or the login is refused', async () => {
  // A port that was just closed, so nothing answers there.
  const closed = createServer();
  await new Promise<void>(resolve => closed.listen(0, '127.0.0.1', resolve));
  const { port } = closed.address() as AddressInfo;
  await new Promise(resolve => closed.close(resolve));
  await expect(sendQueued(db, mailerFor(port), NOW)).rejects.toThrow();
  expect((await waiting()).map(item => item.attempts)).toEqual([1, 1, 1]);

  let logins = 0;
  server = createServer(socket => {
    socket.write('220 test\r\n');
    socket.on('data', chunk => {
      const line = String(chunk);
      if (line.startsWith('EHLO')) return void socket.write('250-test\r\n250 AUTH PLAIN\r\n');
      if (line.startsWith('AUTH')) logins++;
      socket.write('535 wrong password\r\n');
    });
    socket.on('error', () => {});
  });
  await new Promise<void>(resolve => server!.listen(0, '127.0.0.1', resolve));
  await expect(sendQueued(db, mailerFor((server.address() as AddressInfo).port), minutes(2))).rejects.toThrow();
  expect(logins).toBe(1);
  expect((await waiting()).map(item => item.attempts)).toEqual([2, 2, 2]);
});
