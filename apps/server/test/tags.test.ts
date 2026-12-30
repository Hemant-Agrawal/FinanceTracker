import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import * as access from '@/core/access';
import type { Actor } from '@/core/actor';
import * as attachments from '@/core/attachments';
import { cardData } from '@/core/card-data';
import { cardQuery } from '@/core/dashboard-input';
import { getEntry, updateEntry } from '@/core/edit';
import { exportTransactions } from '@/core/export';
import { listTransactions, setDeleted } from '@/core/ledger';
import { addTransaction } from '@/core/moves';
import { createFamilySpace } from '@/core/spaces';
import * as tags from '@/core/tags';
import type { Database } from '@/db/client';
import { attachment, tag } from '@/db/schema';
import { APP_URL, createAdmin, createDatabase, createMember, openAccount, privateSpace, tokenOf } from './helpers';

let db: Database;
let admin: Actor;

beforeAll(async () => {
  ({ db } = await createDatabase());
  admin = await createAdmin(db);
});

async function person(name: string) {
  const actor = await createMember(db, admin, name);
  const spaceId = await privateSpace(db, actor);
  const bank = await openAccount(db, actor, spaceId, 'HDFC', 1_00_000_00);
  const spend = (description: string, rupees: number, names?: string[]) =>
    addTransaction(db, actor, {
      type: 'expense',
      accountId: bank,
      category: 'Travel',
      amount: rupees * 100,
      date: '2026-12-10',
      description,
      tags: names,
    });
  const list = (query: { tag?: string[]; only?: ['files'] } = {}) =>
    listTransactions(db, actor, {
      space: 'all',
      search: '',
      type: 'expense',
      sort: 'amount',
      direction: 'desc',
      page: 1,
      pageSize: 50,
      ...query,
    });
  const names = async () => (await tags.listTags(db, actor, 'all')).map(item => [item.name, item.count]);
  return { actor, spaceId, bank, spend, list, names };
}

describe('tags', () => {
  it('have one spelling, whoever types them', async () => {
    const { spend, list, names } = await person('asha');
    expect(tags.cleaned([' Goa  trip ', '#goa trip', '', '#', 'Work'])).toEqual(['Goa trip', 'Work']);
    await spend('Hotel', 500, ['Goa trip', 'work']);
    await spend('Taxi', 100, ['goa TRIP']);
    await spend('Tea', 10);
    expect(await names()).toEqual([
      ['Goa trip', 2],
      ['work', 1],
    ]);
    expect((await list()).rows.map(row => row.tags)).toEqual([['Goa trip', 'work'], ['Goa trip'], []]);
    expect((await list({ tag: ['GOA trip'] })).rows.map(row => row.description)).toEqual(['Hotel', 'Taxi']);
  });

  it('stay when something else is changed, and go when the last one is taken off', async () => {
    const { actor, bank, spend, names } = await person('kiran');
    const id = await spend('Hotel', 500, ['Goa']);
    const entry = { ...(await getEntry(db, actor, id)), tags: undefined };
    await updateEntry(db, actor, id, { ...entry, accountId: bank, description: 'Villa' });
    expect((await getEntry(db, actor, id)).tags).toEqual(['Goa']);
    await tags.setTags(db, actor, id, ['Beach']);
    expect(await names()).toEqual([['Beach', 1]]);
    await setDeleted(db, actor, id, true);
    expect(await names()).toEqual([['Beach', 0]]);
    await setDeleted(db, actor, id, false);
    await updateEntry(db, actor, id, { ...entry, tags: [] });
    expect(await names()).toEqual([]);
  });

  it('can be renamed, joined and removed without touching transactions', async () => {
    const { actor, spend, list, names } = await person('mina');
    await spend('A', 300, ['Goa', 'Trip']);
    await spend('B', 200, ['Trip']);
    const idOf = async (name: string) => (await tags.listTags(db, actor, 'all')).find(item => item.name === name)!.id;
    await tags.renameTag(db, actor, await idOf('Trip'), 'goa');
    expect(await names()).toEqual([['goa', 2]]);
    await tags.renameTag(db, actor, await idOf('goa'), 'Goa 2026');
    expect((await list()).rows.map(row => row.tags)).toEqual([['Goa 2026'], ['Goa 2026']]);
    await tags.removeTag(db, actor, await idOf('Goa 2026'));
    expect((await list()).total).toBe(2);
    expect(await names()).toEqual([]);
  });

  it('are safe when many arrive together', async () => {
    const { spend, names } = await person('busy');
    await Promise.all(Array.from({ length: 12 }, (_, index) => spend(`Trip ${index}`, 1, ['Same', `Own ${index}`])));
    expect(await names()).toHaveLength(13);
  });

  it('work in dashboards and in the CSV file', async () => {
    const { actor, spend } = await person('charts');
    await spend('Hotel', 500, ['Goa', 'Work']);
    await spend('Tea', 10);
    const ask = (query: object) =>
      cardData(db, actor, cardQuery.parse(query), {
        period: 'this_month',
        space: 'all',
        today: '2026-12-28',
        compare: false,
      });
    // One transaction with two tags counts for both, but only once in the total.
    expect(await ask({ group: 'tag' })).toMatchObject({
      labels: ['Goa', 'Work'],
      series: [{ values: [500_00, 500_00] }],
      total: 510_00,
    });
    expect((await ask({ group: 'none', tags: ['goa', 'work'] })).total).toBe(500_00);
    expect((await ask({ group: 'month', split: 'tag' })).series.map(item => item.name)).toEqual(['Goa', 'Work']);
    expect(await exportTransactions(db, actor)).toContain('Goa; Work');
  });
});

const PNG = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.alloc(100, 1)]);

describe('files', () => {
  it('are kept with a transaction, and given back as they were', async () => {
    const { actor, spend, list } = await person('files');
    const id = await spend('Laptop', 50_000);
    const file = await attachments.addAttachment(db, actor, id, { name: '../../bill\u202e<1>.png', data: PNG });
    expect((await list({ only: ['files'] })).rows.map(row => row.id)).toEqual([id]);
    expect(await attachments.listAttachments(db, actor, id)).toMatchObject([
      { id: file.id, name: '.. .. bill 1 .png', type: 'image/png', size: PNG.length },
    ]);
    expect((await attachments.readAttachment(db, actor, file.id)).data.equals(PNG)).toBe(true);
    expect((await list()).rows[0]!.files).toBe(1);
    await attachments.removeAttachment(db, actor, file.id);
    expect((await list()).rows[0]!.files).toBe(0);
  });

  it('are looked at, not believed', async () => {
    const { actor, spend } = await person('sly');
    const id = await spend('X', 1);
    const add = (data: Buffer) => attachments.addAttachment(db, actor, id, { name: 'photo.png', data });
    await expect(add(Buffer.from('<script>alert(1)</script>'))).rejects.toMatchObject({ kind: 'invalid' });
    await expect(add(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'))).rejects.toMatchObject({
      kind: 'invalid',
    });
    await expect(add(Buffer.alloc(0))).rejects.toMatchObject({ kind: 'invalid' });
    await expect(add(Buffer.concat([PNG, Buffer.alloc(attachments.MOST_BYTES)]))).rejects.toThrow('5 MB');
    const many = await Promise.allSettled(Array.from({ length: 12 }, () => add(PNG)));
    expect(many.filter(item => item.status === 'fulfilled')).toHaveLength(10);
  });
});

it('nobody reaches tags or files of a space they are not in', async () => {
  const owner = await person('owner');
  const stranger = await createMember(db, admin, 'stranger');
  const family = await createFamilySpace(db, owner.actor, 'Home');
  const joint = await openAccount(db, owner.actor, family.id, 'Joint', 100_00);
  const id = await addTransaction(db, owner.actor, {
    type: 'expense',
    accountId: joint,
    category: 'Home',
    amount: 100,
    date: '2026-12-10',
    description: 'Lamp',
    tags: ['Flat'],
  });
  const file = await attachments.addAttachment(db, owner.actor, id, { name: 'bill.png', data: PNG });
  const [flat] = await db.select().from(tag).where(eq(tag.name, 'Flat'));
  const tries = () =>
    Promise.allSettled([
      tags.setTags(db, stranger, id, []),
      tags.renameTag(db, stranger, flat!.id, 'x'),
      tags.removeTag(db, stranger, flat!.id),
      attachments.addAttachment(db, stranger, id, { name: 'x', data: PNG }),
      attachments.removeAttachment(db, stranger, file.id),
      attachments.readAttachment(db, stranger, file.id),
      attachments.listAttachments(db, stranger, id),
    ]);
  for (const result of await tries()) expect(result).toMatchObject({ status: 'rejected', reason: { kind: 'missing' } });
  expect(await tags.listTags(db, stranger, 'all')).toEqual([]);

  // Someone who may only look sees both, and changes neither.
  const invite = await access.createInvite(db, owner.actor, APP_URL, { spaceId: family.id, role: 'viewer' });
  await access.acceptInvite(db, stranger, tokenOf(invite.url));
  const after = await tries();
  for (const result of after.slice(0, 5)) expect(result).toMatchObject({ reason: { kind: 'forbidden' } });
  for (const result of after.slice(5)) expect(result.status).toBe('fulfilled');
  // An assistant limited to another space sees nothing of it.
  const assistant: Actor = { ...owner.actor, via: 'ai', spaces: [owner.spaceId] };
  await expect(attachments.readAttachment(db, assistant, file.id)).rejects.toMatchObject({ kind: 'missing' });
  expect(await db.$count(attachment, eq(attachment.transactionId, id))).toBe(1);
});
