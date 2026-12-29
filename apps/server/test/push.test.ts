import { createECDH, randomBytes } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import { generateRequestDetails } from 'web-push';
import type { Actor } from '@/core/actor';
import { type NewNotification, notify, setRead } from '@/core/notifications';
import { addPushDevice, isPushService, removePushDevice } from '@/core/push';
import type { Database } from '@/db/client';
import { authSession, authUser, pushDevice, pushOutbox } from '@/db/schema';
import { type PushMessage, pushKeys, sendPushes } from '@/push';
import { createAdmin, createDatabase, createMember } from './helpers';

const MINUTE = 60_000;
let db: Database;
let admin: Actor;

beforeAll(async () => {
  ({ db } = await createDatabase());
  admin = await createAdmin(db);
});

const deviceNamed = (name: string) => ({
  endpoint: `https://fcm.googleapis.com/fcm/send/${name}`,
  p256dh: 'p'.repeat(87),
  auth: 'a'.repeat(22),
});

async function addSession(actor: Actor, id: string): Promise<string> {
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * MINUTE);
  await db.insert(authSession).values({ id, userId: actor.userId, token: id, expiresAt });
  return id;
}

/** A person with one phone that wants notifications. */
async function withPhone(name: string) {
  const actor = await createMember(db, admin, name);
  // Joining tells the admin and the person things that are not part of the test.
  const session = await addSession(actor, `session-${name}`);
  await addPushDevice(db, actor, session, deviceNamed(name));
  const tell = (item: Partial<NewNotification> = {}) =>
    notify(db, [actor.userId], { category: 'security', title: `Hello ${name}`, ...item });
  const count = () =>
    db
      .select({ id: pushOutbox.id })
      .from(pushOutbox)
      .innerJoin(pushDevice, eq(pushDevice.id, pushOutbox.deviceId))
      .where(eq(pushDevice.userId, actor.userId))
      .then(rows => rows.length);
  return { actor, session, tell, count };
}

/** The database's clock counts finer than ours, so "now" can be just before something that was saved already. */
const soon = () => new Date(Date.now() + 1000);

/** Collects what would be sent. */
function recorder() {
  const sent: (PushMessage & { endpoint: string })[] = [];
  const send = async (to: { endpoint: string }, message: PushMessage) => {
    sent.push({ endpoint: to.endpoint, ...message });
    return 'sent' as const;
  };
  return { sent, send };
}

describe('addresses', () => {
  it('are only those of known push services', () => {
    for (const good of [
      'https://fcm.googleapis.com/fcm/send/abc',
      'https://web.push.apple.com/abc',
      'https://updates.push.services.mozilla.com/wpush/v2/abc',
      'https://wns2-pn1p.notify.windows.com/w/?token=abc',
    ])
      expect(isPushService(good), good).toBe(true);
    for (const bad of [
      'http://fcm.googleapis.com/x',
      'https://localhost/x',
      'https://192.168.1.1/x',
      'https://fcm.googleapis.com:8443/x',
      'https://fcm.googleapis.com.example.test/x',
      'https://evilpush.apple.com/x',
      'https://user@web.push.apple.com/x',
      'https://example.test/?fcm.googleapis.com',
      'nonsense',
    ])
      expect(isPushService(bad), bad).toBe(false);
  });

  it('refuse other computers and AI assistants', async () => {
    const session = await addSession(admin, 'session-refused');
    const inside = { ...deviceNamed('x'), endpoint: 'https://192.168.1.1/admin' };
    await expect(addPushDevice(db, admin, session, inside)).rejects.toMatchObject({ kind: 'invalid' });
    const ai: Actor = { ...admin, via: 'ai' };
    await expect(addPushDevice(db, ai, session, deviceNamed('ai'))).rejects.toThrow();
    expect(await db.$count(pushDevice, eq(pushDevice.sessionId, session))).toBe(0);
  });
});

describe('keys', () => {
  it('stay the same for one secret, and are valid for the library', () => {
    const keys = pushKeys('x'.repeat(32));
    expect(pushKeys('x'.repeat(32))).toEqual(keys);
    expect(pushKeys('y'.repeat(32)).publicKey).not.toBe(keys.publicKey);
    const browser = createECDH('prime256v1');
    const details = generateRequestDetails(
      {
        endpoint: 'https://web.push.apple.com/abc',
        keys: { p256dh: browser.generateKeys('base64url'), auth: randomBytes(16).toString('base64url') },
      },
      'Rent is due today',
      { vapidDetails: { subject: 'https://example.test', ...keys } }
    );
    expect(details.headers.Authorization).toContain(keys.publicKey);
    expect(details.body.toString('latin1')).not.toContain('Rent');
  });
});

describe('sending', () => {
  it('reaches the phone of the right person once, with the number of unread ones', async () => {
    const mina = await withPhone('mina');
    await withPhone('omar');
    await mina.tell({ link: '/bills', body: 'Look' });
    const { sent, send } = recorder();
    await Promise.all([sendPushes(db, send, soon()), sendPushes(db, send, soon())]);
    await sendPushes(db, send, soon());
    expect(sent).toEqual([
      { endpoint: deviceNamed('mina').endpoint, title: 'Hello mina', body: 'Look', link: '/bills', unread: 1 },
    ]);
  });

  it('leaves out what is turned off, and what was read in the app first', async () => {
    const { actor, tell, count } = await withPhone('reader');
    await db
      .update(authUser)
      .set({ mutedNotifications: ['people'] })
      .where(eq(authUser.id, actor.userId));
    await tell({ category: 'people' });
    expect(await count()).toBe(0);
    await tell();
    await setRead(db, actor, true);
    const { sent, send } = recorder();
    await sendPushes(db, send, soon());
    expect(sent).toEqual([]);
    expect(await count()).toBe(0);
  });

  it('lets people sleep, except for security', async () => {
    const { tell } = await withPhone('sleeper');
    await tell({ category: 'people', title: 'Someone joined' });
    await tell({ title: 'Password changed' });
    const { sent, send } = recorder();
    const titles = () => sent.map(item => item.title);
    // The next 2 at night in India, always after the messages were saved. Then half past 7.
    const night = new Date();
    night.setUTCHours(20, 30, 0, 0);
    if (night.getTime() < Date.now()) night.setUTCDate(night.getUTCDate() + 1);
    // Saved just before, so that they are not too old by the morning.
    await db.update(pushOutbox).set({ createdAt: night, sendAfter: night });
    await sendPushes(db, send, night);
    expect(titles()).toEqual(['Password changed']);
    await sendPushes(db, send, new Date(night.getTime() + 5.5 * 60 * MINUTE));
    expect(titles()).toEqual(['Password changed', 'Someone joined']);
  });

  it('tries again later, and gives up in the end', async () => {
    const { tell, count } = await withPhone('retry');
    await tell();
    const start = Date.now() + MINUTE;
    const fails = async () => Promise.reject(new Error('offline'));
    await expect(sendPushes(db, fails, new Date(start))).rejects.toThrow('could not be sent');
    const { sent, send } = recorder();
    await sendPushes(db, send, new Date(start));
    expect(sent).toHaveLength(0);
    await sendPushes(db, send, new Date(start + 3 * MINUTE));
    expect(sent).toHaveLength(1);
    await tell();
    for (let hour = 1; hour < 8; hour++) {
      await sendPushes(db, fails, new Date(start + hour * 60 * MINUTE)).catch(() => {});
    }
    expect(await count()).toBe(0);
  });

  it('forgets something older than a day', async () => {
    const { tell, count } = await withPhone('late');
    await tell();
    const { sent, send } = recorder();
    await sendPushes(db, send, new Date(Date.now() + 25 * 60 * MINUTE));
    expect(sent).toEqual([]);
    expect(await count()).toBe(0);
  });
});

describe('a device', () => {
  it('ends when the browser says so, when it is turned off, and with its login', async () => {
    const devices = (actor: Actor) => db.$count(pushDevice, eq(pushDevice.userId, actor.userId));
    const gone = await withPhone('gone');
    await gone.tell();
    await sendPushes(db, async () => 'gone', soon());
    expect(await devices(gone.actor)).toBe(0);

    const off = await withPhone('off');
    const other = await withPhone('other');
    await removePushDevice(db, other.actor, off.session);
    expect(await devices(off.actor)).toBe(1);
    await removePushDevice(db, off.actor, off.session);
    expect(await devices(off.actor)).toBe(0);

    await other.tell();
    await db.delete(authSession).where(eq(authSession.id, other.session));
    expect(await devices(other.actor)).toBe(0);
  });

  it('gets nothing after its login ran out', async () => {
    const { session, tell } = await withPhone('expired');
    await tell();
    await db
      .update(authSession)
      .set({ expiresAt: new Date(0) })
      .where(eq(authSession.id, session));
    const { sent, send } = recorder();
    await sendPushes(db, send, soon());
    expect(sent).toEqual([]);
  });

  it('is there once when several tabs report it at the same time', async () => {
    const { actor, session } = await withPhone('tabs');
    await Promise.all(Array.from({ length: 5 }, () => addPushDevice(db, actor, session, deviceNamed('tabs'))));
    expect(await db.$count(pushDevice, eq(pushDevice.userId, actor.userId))).toBe(1);
    await expect(addPushDevice(db, actor, 'session-ended', deviceNamed('tabs'))).rejects.toMatchObject({
      kind: 'missing',
    });
  });

  it('moves to the person who logged in on it last', async () => {
    const first = await withPhone('first');
    const second = await createMember(db, admin, 'second');
    await addPushDevice(db, second, await addSession(second, 'session-second'), deviceNamed('first'));
    expect(await db.$count(pushDevice, eq(pushDevice.userId, first.actor.userId))).toBe(0);
    expect(await db.$count(pushDevice, eq(pushDevice.userId, second.userId))).toBe(1);
  });
});
