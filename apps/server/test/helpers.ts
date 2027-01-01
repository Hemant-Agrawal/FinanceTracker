import { randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { inject } from 'vitest';
import * as access from '@/core/access';
import type { Actor } from '@/core/actor';
import type { LoadMail } from '@/core/email-settings';
import { createAccount } from '@/core/ledger';
import { listSpaces } from '@/core/spaces';
import { connect, runMigrations, type Database } from '@/db/client';
import type { SendEmail } from '@/email';

export const APP_URL = 'http://localhost:3000';
/** Email that goes to `send`, or none at all. */
export const mailBy =
  (send: SendEmail | null): LoadMail =>
  async () =>
    send && { send, appUrl: APP_URL };
export const noMail = mailBy(null);
export const fakeHash = async (password: string) => `hashed:${password}`;

/** A new empty database for each test file, so files can run at the same time. */
export async function createDatabase() {
  const name = `test_${randomUUID().replaceAll('-', '')}`;
  const admin = new Client({ connectionString: `${inject('postgresUrl')}/postgres` });
  await admin.connect();
  await admin.query(`CREATE DATABASE ${name}`);
  await admin.end();
  const url = `${inject('postgresUrl')}/${name}`;
  await runMigrations(url);
  return { url, ...connect(url) };
}

let serial = 0;
export const newUser = (name: string) => ({
  name,
  email: `${name}${++serial}@example.test`,
  password: 'correct horse battery',
});
export const tokenOf = (url: string) => new URL(url).hash.slice(1);

export async function userIdByEmail(db: Database, email: string): Promise<string> {
  const user = await db.query.authUser.findFirst({ where: (table, { eq }) => eq(table.email, email.toLowerCase()) });
  if (!user) throw new Error(`No test user ${email}`);
  return user.id;
}

export async function createAdmin(db: Database): Promise<Actor> {
  const user = newUser('admin');
  await access.createFirstAdmin(db, user, fakeHash);
  return { userId: await userIdByEmail(db, user.email), via: 'app' };
}

export async function createMember(db: Database, admin: Actor, name: string): Promise<Actor> {
  const invite = await access.createInvite(db, admin, APP_URL);
  const user = newUser(name);
  await access.joinWithInvite(db, tokenOf(invite.url), user, fakeHash);
  return { userId: await userIdByEmail(db, user.email), via: 'app' };
}

export async function privateSpace(db: Database, actor: Actor): Promise<string> {
  return (await listSpaces(db, actor)).find(space => space.kind === 'private')!.id;
}

export function openAccount(db: Database, actor: Actor, spaceId: string, name: string, openingBalance = 0) {
  return createAccount(db, actor, { spaceId, name, kind: 'bank', holder: null, openingBalance, date: '2026-12-01' });
}

/**
 * What is written in some rows, to check that nothing private is in there. Without ids and times, because their digits
 * can match a card number or an amount by chance.
 */
export const textOf = (rows: unknown): string =>
  JSON.stringify(rows)
    .replace(/[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}/gi, 'ID')
    .replace(/\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}(:?\d{2})?)?/g, 'TIME');
