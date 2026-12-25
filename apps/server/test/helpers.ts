import { randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { inject } from 'vitest';
import * as access from '@/core/access';
import type { Actor } from '@/core/actor';
import { createAccount } from '@/core/ledger';
import { listSpaces } from '@/core/spaces';
import { connect, runMigrations, type Database } from '@/db/client';

export const APP_URL = 'http://localhost:3000';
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
  const code = new access.SetupCode();
  const user = newUser('admin');
  await access.createFirstAdmin(db, code, code.value, user, fakeHash);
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
