import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetPassword } from '@/core/access';
import { requestReset, sendInvite, sendResetLink } from '@/core/access-emails';
import type { Actor } from '@/core/actor';
import { createFamilySpace } from '@/core/spaces';
import type { Database } from '@/db/client';
import { accessLink, authUser, emailOutbox } from '@/db/schema';
import type { Email } from '@/email';
import { APP_URL, createAdmin, createDatabase, createMember, fakeHash, tokenOf } from './helpers';
import { startServer, type Server } from './server';

const linkIn = (email: Email) => /http\S+/.exec(email.text)![0];

describe('emails with a link', () => {
  let db: Database;
  let admin: Actor;
  let asha: Actor;
  let sent: Email[];
  const send = async (email: Email) => void sent.push(email);
  const refuse = async () => {
    throw Object.assign(new Error('no'), { code: 'ECONNREFUSED' });
  };
  const emailOf = async ({ userId }: Actor) =>
    (await db.select({ email: authUser.email }).from(authUser).where(eq(authUser.id, userId)))[0]!.email;

  beforeAll(async () => {
    ({ db } = await createDatabase());
    admin = await createAdmin(db);
    asha = await createMember(db, admin, 'asha');
  });
  beforeEach(async () => {
    sent = [];
    await db.delete(accessLink);
  });

  it('sends an invite and still shows the link', async () => {
    const link = await sendInvite(db, admin, APP_URL, send, { email: 'new@example.test' });
    expect(link.emailed).toBe(true);
    expect(sent).toHaveLength(1);
    expect(sent[0]!.to).toEqual(['new@example.test']);
    expect(linkIn(sent[0]!)).toBe(link.url);
  });

  it('names the space in the invite', async () => {
    const { id } = await createFamilySpace(db, admin, 'Home');
    const target = { spaceId: id, role: 'viewer' } as const;
    await sendInvite(db, admin, APP_URL, send, { target, email: 'new@example.test' });
    expect(sent[0]!.subject).toContain('invited you to Home');
  });

  it('lets only admins have an invite sent, while others still make a link', async () => {
    const { id } = await createFamilySpace(db, asha, 'Trip');
    const target = { spaceId: id, role: 'viewer' } as const;
    await expect(sendInvite(db, asha, APP_URL, send, { target, email: 'stranger@example.test' })).rejects.toMatchObject(
      { kind: 'forbidden' }
    );
    await expect(sendInvite(db, asha, APP_URL, send, { target })).resolves.not.toHaveProperty('emailed');
    await expect(sendResetLink(db, asha, APP_URL, send, await emailOf(admin))).rejects.toMatchObject({
      kind: 'forbidden',
    });
    expect(sent).toEqual([]);
  });

  it('keeps the link when the email fails, and never logs it', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const links = [
      await sendInvite(db, admin, APP_URL, refuse, { email: 'new@example.test' }),
      await sendResetLink(db, admin, APP_URL, refuse, await emailOf(asha)),
    ];
    const logged = JSON.stringify(log.mock.calls);
    log.mockRestore();
    for (const link of links) {
      expect(link.emailed).toBe(false);
      expect(logged).not.toContain(tokenOf(link.url));
    }
    await resetPassword(db, tokenOf(links[1]!.url), 'a brand new password', fakeHash);
  });

  it('works as before without email', async () => {
    expect(Object.keys(await sendInvite(db, admin, APP_URL, null, {})).sort()).toEqual(['expiresAt', 'url']);
    const reset = await sendResetLink(db, admin, APP_URL, null, await emailOf(asha));
    expect(Object.keys(reset).sort()).toEqual(['expiresAt', 'url']);
    await expect(sendInvite(db, admin, APP_URL, null, { email: 'new@example.test' })).rejects.toMatchObject({
      kind: 'invalid',
    });
  });

  it('sends a reset link to whoever forgot, up to three an hour, also when asked at once', async () => {
    const email = await emailOf(asha);
    await Promise.all(
      Array.from({ length: 6 }, () => requestReset(db, { appUrl: APP_URL, send }, ` ${email.toUpperCase()} `))
    );
    expect(sent.map(item => item.to)).toEqual(Array(3).fill([email]));

    // Nothing that opens a login is left readable in the database.
    expect(await db.select().from(emailOutbox)).toEqual([]);
    const rows = JSON.stringify(await db.select().from(accessLink));
    for (const item of sent) expect(rows).not.toContain(tokenOf(linkIn(item)));

    await resetPassword(db, tokenOf(linkIn(sent[0]!)), 'a brand new password', fakeHash);
    await expect(resetPassword(db, tokenOf(linkIn(sent[1]!)), 'another new password', fakeHash)).rejects.toMatchObject({
      kind: 'missing',
    });
  });

  it('sends nothing to strangers or blocked people', async () => {
    const blocked = await createMember(db, admin, 'blocked');
    await db.update(authUser).set({ blockedAt: new Date() }).where(eq(authUser.id, blocked.userId));
    const email = await emailOf(blocked);
    await requestReset(db, { appUrl: APP_URL, send }, email);
    await requestReset(db, { appUrl: APP_URL, send }, 'nobody@example.test');
    expect(await sendResetLink(db, admin, APP_URL, send, email)).not.toHaveProperty('emailed');
    expect(sent).toEqual([]);
  });
});

describe('the sign-in page', () => {
  let server: Server;
  let quiet: Server;
  const sent: Email[] = [];
  /** Never finishes, like a mail server that does not answer. */
  const stuck = (email: Email) => {
    sent.push(email);
    return new Promise<void>(() => {});
  };
  beforeAll(async () => {
    server = await startServer(stuck);
    quiet = await startServer();
  });
  afterAll(async () => {
    await server.app.close();
    await quiet.app.close();
  });

  it('answers the same for every email, without waiting for the mail server, and stops floods', async () => {
    const known = await server.visitor('POST', '/api/forgot', { email: server.admin.email });
    const unknown = await server.visitor('POST', '/api/forgot', { email: 'nobody@example.test' });
    expect([known.status, known.text]).toEqual([204, '']);
    expect([unknown.status, unknown.text]).toEqual([known.status, known.text]);
    await vi.waitFor(() => expect(sent.map(item => item.to)).toEqual([[server.admin.email]]));

    const more = [];
    for (let i = 0; i < 10; i++) {
      more.push((await server.visitor('POST', '/api/forgot', { email: `x${i}@example.test` })).status);
    }
    expect(more).toContain(409);
  });

  it('offers it only when email is set up', async () => {
    expect((await server.visitor('GET', '/api/status')).body.emailReady).toBe(true);
    expect((await quiet.visitor('GET', '/api/status')).body.emailReady).toBe(false);
    expect((await quiet.visitor('POST', '/api/forgot', { email: quiet.admin.email })).status).toBe(400);
  });
});
