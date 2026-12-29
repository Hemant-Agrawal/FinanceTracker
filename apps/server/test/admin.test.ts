import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import * as access from '@/core/access';
import type { Actor } from '@/core/actor';
import { listFeatures, readFeatures, setFeature } from '@/core/features';
import { listNotifications, countUnread, notify, setMuted, setRead } from '@/core/notifications';
import { cancelLink, listOpenLinks, listPeople, setBlocked, setServerRole } from '@/core/people';
import { changeMember, createFamilySpace, listSpaces } from '@/core/spaces';
import type { Database } from '@/db/client';
import { accessLink, jobStatus, ledgerTransaction, notification } from '@/db/schema';
import { cleanUp, Jobs } from '@/jobs';
import { APP_URL, createAdmin, createDatabase, createMember, fakeHash, newUser, openAccount, tokenOf } from './helpers';

let db: Database;
let admin: Actor;
let member: Actor;

beforeAll(async () => {
  ({ db } = await createDatabase());
  admin = await createAdmin(db);
  member = await createMember(db, admin, 'member');
});

const titles = async (actor: Actor, on = db) =>
  (await listNotifications(on, actor, { unreadOnly: false, page: 1, pageSize: 50 })).rows.map(row => row.title);

describe('people', () => {
  it('keeps every admin action away from members', async () => {
    const attempts = [
      listPeople(db, member),
      listOpenLinks(db, member),
      listFeatures(db, member),
      setServerRole(db, member, member.userId, 'admin'),
      setBlocked(db, member, admin.userId, true),
      setFeature(db, member, 'goals', true),
      cancelLink(db, member, crypto.randomUUID()),
    ];
    for (const result of await Promise.allSettled(attempts)) {
      expect(result).toMatchObject({ status: 'rejected', reason: { kind: 'forbidden' } });
    }
  });

  it('always leaves a working admin, even when two act at once', async () => {
    const { db: own } = await createDatabase();
    const first = await createAdmin(own);
    const second = await createMember(own, first, 'second');
    await expect(setServerRole(own, first, first.userId, 'member')).rejects.toMatchObject({ kind: 'conflict' });
    await expect(setBlocked(own, first, first.userId, true)).rejects.toMatchObject({ kind: 'conflict' });

    await setServerRole(own, first, second.userId, 'admin');
    await Promise.allSettled([
      setBlocked(own, first, second.userId, true),
      setServerRole(own, second, first.userId, 'member'),
    ]);
    const people = await own.query.authUser.findMany();
    expect(people.filter(person => person.role === 'admin' && !person.blockedAt)).toHaveLength(1);
  });

  it('takes admin rights away from a blocked admin', async () => {
    const other = await createMember(db, admin, 'other');
    await setServerRole(db, admin, other.userId, 'admin');
    await setBlocked(db, admin, other.userId, true);
    await expect(listPeople(db, other)).rejects.toMatchObject({ kind: 'forbidden' });
  });

  it('says nothing about spaces or money', async () => {
    const [person] = await listPeople(db, admin);
    expect(Object.keys(person!).sort()).toEqual(['blocked', 'email', 'id', 'joinedAt', 'name', 'role', 'twoFactor']);
  });
});

describe('open links', () => {
  it('lists and cancels links, without showing the secret or private family invites', async () => {
    const before = (await listOpenLinks(db, admin)).length;
    const invite = await access.createInvite(db, admin, APP_URL);
    const family = await createFamilySpace(db, member, 'Quiet family');
    const own = await access.createInvite(db, member, APP_URL, { spaceId: family.id, role: 'viewer' });

    const links = await listOpenLinks(db, admin);
    expect(links).toHaveLength(before + 1);
    expect(JSON.stringify(links)).not.toContain('Quiet family');
    expect(JSON.stringify(links)).not.toContain(tokenOf(invite.url));

    await cancelLink(db, admin, links[0]!.id);
    await expect(access.joinWithInvite(db, tokenOf(invite.url), newUser('late'), fakeHash)).rejects.toMatchObject({
      kind: 'missing',
    });
    await expect(cancelLink(db, admin, links[0]!.id)).rejects.toMatchObject({ kind: 'missing' });
    const familyLink = await db.query.accessLink.findFirst({ where: eq(accessLink.spaceId, family.id) });
    await expect(cancelLink(db, admin, familyLink!.id)).rejects.toMatchObject({ kind: 'missing' });
    await expect(access.describeLink(db, tokenOf(own.url))).resolves.toBeDefined();
  });
});

describe('feature flags', () => {
  it('start with unfinished parts off, and are enforced by the server', async () => {
    expect(await readFeatures(db)).toMatchObject({
      family_spaces: true,
      investments: true,
      fund_prices: false,
      goals: true,
      reports: true,
    });
    const existing = await createFamilySpace(db, member, 'Before');
    await setFeature(db, admin, 'family_spaces', false);
    await expect(createFamilySpace(db, member, 'After')).rejects.toMatchObject({ kind: 'forbidden' });
    // Hiding a feature must never lock people out of what they already have.
    expect((await listSpaces(db, member)).map(space => space.id)).toContain(existing.id);
    await setFeature(db, admin, 'family_spaces', true);
    await expect(createFamilySpace(db, member, 'After')).resolves.toBeDefined();
  });
});

describe('notifications', () => {
  it('reports joining, role changes, leaving and being removed to the right people', async () => {
    const { db: own } = await createDatabase();
    const owner = await createAdmin(own);
    const guest = await createMember(own, owner, 'guest');
    expect(await titles(owner, own)).toEqual([expect.stringMatching(/^guest joined with your invite$/)]);

    const family = await createFamilySpace(own, owner, 'Home');
    const invite = await access.createInvite(own, owner, APP_URL, { spaceId: family.id, role: 'viewer' });
    await access.acceptInvite(own, guest, tokenOf(invite.url));
    await changeMember(own, owner, family.id, guest.userId, 'editor');
    await changeMember(own, guest, family.id, guest.userId, null);
    expect((await titles(owner, own)).slice(0, 2)).toEqual(['guest left Home', 'guest joined Home']);
    expect(await titles(guest, own)).toEqual(['Your role in Home is now editor']);
  });

  it('warns the person when someone else makes a reset link for them', async () => {
    const person = await createMember(db, admin, 'warned');
    const { email } = (await listPeople(db, admin)).find(item => item.id === person.userId)!;
    await access.createResetLink(db, admin, APP_URL, email);
    expect(await titles(person)).toEqual(['A password reset link was made for you']);
  });

  it('are private to each person', async () => {
    const [a, b] = [await createMember(db, admin, 'a'), await createMember(db, admin, 'b')];
    await notify(db, [a.userId], { category: 'people', title: 'For a' });
    const [item] = (await listNotifications(db, a, { unreadOnly: true, page: 1, pageSize: 10 })).rows;
    expect(await countUnread(db, b)).toBe(0);
    await expect(setRead(db, b, true, item!.id)).rejects.toMatchObject({ kind: 'missing' });
    await setRead(db, b, true);
    expect(await countUnread(db, a)).toBe(1);
    await setRead(db, a, true, item!.id);
    expect(await countUnread(db, a)).toBe(0);
    await setRead(db, a, false, item!.id);
    expect(await countUnread(db, a)).toBe(1);
  });

  it('respects what a person turned off, but never hides security', async () => {
    const person = await createMember(db, admin, 'muter');
    await setMuted(db, person, ['people']);
    await notify(db, [person.userId], { category: 'people', title: 'Muted' });
    await notify(db, [person.userId], { category: 'security', title: 'Important' });
    expect(await titles(person)).toEqual(['Important']);
    await expect(setMuted(db, person, ['security'])).rejects.toMatchObject({ kind: 'invalid' });
  });

  it('reports something with the same key only once', async () => {
    const person = await createMember(db, admin, 'once');
    const item = { category: 'backup' as const, title: 'Same', onceKey: 'k' };
    await Promise.all([notify(db, [person.userId], item), notify(db, [person.userId], item)]);
    expect(await titles(person)).toEqual(['Same']);
  });
});

describe('background jobs', () => {
  it('remember a failure without stopping, and clear it after a good run', async () => {
    let broken = true;
    const job = {
      name: 'test',
      label: 'Test',
      every: 'never',
      intervalMs: 1,
      run: async () => {
        if (broken) throw new Error('boom');
      },
    };
    const jobs = new Jobs(db, [job]);
    expect(await jobs.status()).toMatchObject([{ lastRunAt: null, problem: null }]);
    await jobs.run(job);
    expect((await jobs.status())[0]!.problem).toContain('failed');
    broken = false;
    await jobs.run(job);
    expect((await jobs.status())[0]!.problem).toBeNull();
    await db.delete(jobStatus);
  });

  it('clean up old notifications and links, and nothing else', async () => {
    const person = await createMember(db, admin, 'tidy');
    const space = (await listSpaces(db, person))[0]!;
    await openAccount(db, person, space.id, 'HDFC', 100);
    const add = (title: string, daysOld: number, read: boolean) => {
      const createdAt = new Date(Date.now() - daysOld * 86_400_000);
      return db
        .insert(notification)
        .values({ userId: person.userId, category: 'people', title, createdAt, readAt: read ? createdAt : null });
    };
    await add('old read', 91, true);
    await add('old unread', 91, false);
    await add('ancient unread', 366, false);
    await add('fresh read', 1, true);
    const openLinks = (await listOpenLinks(db, admin)).length;
    const transactions = await db.$count(ledgerTransaction);
    await cleanUp(db);
    expect((await titles(person)).sort()).toEqual(['fresh read', 'old unread']);
    expect(await listOpenLinks(db, admin)).toHaveLength(openLinks);
    expect(await db.$count(ledgerTransaction)).toBe(transactions);
  });
});
