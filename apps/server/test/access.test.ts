import { beforeAll, describe, expect, it } from 'vitest';
import * as access from '@/core/access';
import type { Actor } from '@/core/actor';
import { changeMember, createFamilySpace, listMembers, listSpaces } from '@/core/spaces';
import type { Database } from '@/db/client';
import { auditLog, authAccount } from '@/db/schema';
import {
  APP_URL,
  createAdmin,
  createDatabase,
  createMember,
  fakeHash,
  newUser,
  privateSpace,
  tokenOf,
  userIdByEmail,
} from './helpers';

describe('first setup', () => {
  it('makes the first person the only admin, even when raced', async () => {
    const { db } = await createDatabase();
    expect(await access.needsSetup(db)).toBe(true);

    const results = await Promise.allSettled(
      ['a', 'b', 'c'].map(name => access.createFirstAdmin(db, newUser(name), fakeHash))
    );
    expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1);
    expect(await access.needsSetup(db)).toBe(false);

    // Hashing a password takes long, so a stranger must not be able to ask for it again and again.
    let hashed = 0;
    const slowHash = async () => String(++hashed);
    await expect(access.createFirstAdmin(db, newUser('late'), slowHash)).rejects.toMatchObject({ kind: 'conflict' });
    expect(hashed).toBe(0);
  });
});

describe('with people on the server', () => {
  let db: Database;
  let admin: Actor;
  let asha: Actor;
  let ravi: Actor;

  beforeAll(async () => {
    ({ db } = await createDatabase());
    admin = await createAdmin(db);
    asha = await createMember(db, admin, 'asha');
    ravi = await createMember(db, admin, 'ravi');
  });

  it('gives each person their own private space', async () => {
    const spaces = await listSpaces(db, asha);
    expect(spaces).toMatchObject([{ kind: 'private', role: 'owner' }]);
    expect(await privateSpace(db, ravi)).not.toBe(spaces[0]!.id);
  });

  it('lets an invite be used once, even when two people race', async () => {
    const token = tokenOf((await access.createInvite(db, admin, APP_URL)).url);
    const results = await Promise.allSettled(
      ['p', 'q'].map(name => access.joinWithInvite(db, token, newUser(name), fakeHash))
    );
    expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1);
  });

  it('keeps an invite usable when the email is already taken', async () => {
    const token = tokenOf((await access.createInvite(db, admin, APP_URL)).url);
    const taken = newUser('taken');
    await access.joinWithInvite(db, tokenOf((await access.createInvite(db, admin, APP_URL)).url), taken, fakeHash);
    const again = { ...taken, email: taken.email.toUpperCase() };
    await expect(access.joinWithInvite(db, token, again, fakeHash)).rejects.toMatchObject({ kind: 'conflict' });
    await expect(access.joinWithInvite(db, token, newUser('free'), fakeHash)).resolves.toBeUndefined();
  });

  it('stops members from inviting new people to the server', async () => {
    await expect(access.createInvite(db, asha, APP_URL)).rejects.toMatchObject({ kind: 'forbidden' });
    const family = await createFamilySpace(db, asha, 'Home');
    const invite = await access.createInvite(db, asha, APP_URL, { spaceId: family.id, role: 'viewer' });
    await expect(access.joinWithInvite(db, tokenOf(invite.url), newUser('new'), fakeHash)).rejects.toMatchObject({
      kind: 'forbidden',
    });
    await access.acceptInvite(db, ravi, tokenOf(invite.url));
    expect(await listMembers(db, asha, family.id)).toHaveLength(2);
  });

  it('gives server admins no way into other people’s spaces', async () => {
    const spaceId = await privateSpace(db, asha);
    await expect(listMembers(db, admin, spaceId)).rejects.toMatchObject({ kind: 'missing' });
    await expect(access.createInvite(db, admin, APP_URL, { spaceId, role: 'viewer' })).rejects.toMatchObject({
      kind: 'missing',
    });
  });

  it('never shares a private space', async () => {
    const spaceId = await privateSpace(db, asha);
    await expect(access.createInvite(db, asha, APP_URL, { spaceId, role: 'viewer' })).rejects.toMatchObject({
      kind: 'invalid',
    });
  });

  it('enforces roles and always keeps an owner', async () => {
    const family = await createFamilySpace(db, asha, 'Trip');
    const invite = await access.createInvite(db, asha, APP_URL, { spaceId: family.id, role: 'editor' });
    await access.acceptInvite(db, ravi, tokenOf(invite.url));

    await expect(changeMember(db, ravi, family.id, ravi.userId, 'owner')).rejects.toMatchObject({ kind: 'forbidden' });
    await expect(changeMember(db, asha, family.id, asha.userId, 'viewer')).rejects.toMatchObject({ kind: 'conflict' });
    await expect(changeMember(db, asha, family.id, asha.userId, null)).rejects.toMatchObject({ kind: 'conflict' });

    // Two owners removing each other at once must leave one behind.
    await changeMember(db, asha, family.id, ravi.userId, 'owner');
    await Promise.allSettled([
      changeMember(db, asha, family.id, ravi.userId, null),
      changeMember(db, ravi, family.id, asha.userId, null),
    ]);
    const left = await db.query.spaceMember.findMany({ where: (table, { eq }) => eq(table.spaceId, family.id) });
    expect(left).toMatchObject([{ role: 'owner' }]);
  });

  it('resets a password once, by admins or the command line only', async () => {
    const user = newUser('forgetful');
    await access.joinWithInvite(db, tokenOf((await access.createInvite(db, admin, APP_URL)).url), user, fakeHash);
    const userId = await userIdByEmail(db, user.email);
    await expect(access.createResetLink(db, asha, APP_URL, user.email)).rejects.toMatchObject({ kind: 'forbidden' });

    const token = tokenOf((await access.createResetLink(db, 'cli', APP_URL, user.email)).url);
    await expect(access.joinWithInvite(db, token, newUser('misuse'), fakeHash)).rejects.toMatchObject({
      kind: 'forbidden',
    });
    await access.resetPassword(db, token, 'a brand new password', fakeHash);
    await expect(access.resetPassword(db, token, 'again and again', fakeHash)).rejects.toMatchObject({
      kind: 'missing',
    });
    const accounts = await db.select().from(authAccount);
    expect(accounts.find(account => account.userId === userId)?.password).toBe('hashed:a brand new password');
  });

  it('keeps an audit log that cannot be edited', async () => {
    expect((await db.select().from(auditLog)).map(entry => entry.action)).toContain('server.setup');
    await expect(db.delete(auditLog)).rejects.toThrow();
    await expect(db.update(auditLog).set({ action: 'x' })).rejects.toThrow();
  });
});
