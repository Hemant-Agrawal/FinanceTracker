import { beforeAll, describe, expect, it } from 'vitest';
import type { Actor } from '@/core/actor';
import { listPictures, readPicture, removePicture, saveProfile, setPicture } from '@/core/profile';
import { createFamilySpace } from '@/core/spaces';
import type { Database } from '@/db/client';
import { spaceMember } from '@/db/schema';
import { createAdmin, createDatabase, createMember } from './helpers';

const PNG = Buffer.from('89504e470d0a1a0a0000', 'hex');

describe('profile', () => {
  let db: Database;
  let asha: Actor;
  let ravi: Actor;
  let stranger: Actor;
  beforeAll(async () => {
    ({ db } = await createDatabase());
    const admin = await createAdmin(db);
    asha = await createMember(db, admin, 'asha');
    ravi = await createMember(db, admin, 'ravi');
    stranger = await createMember(db, admin, 'zoya');
    const { id: spaceId } = await createFamilySpace(db, asha, 'Family');
    await db.insert(spaceMember).values({ spaceId, userId: ravi.userId, role: 'viewer' });
  });

  it('shows a picture to people who share a space, and to nobody else', async () => {
    await setPicture(db, asha, PNG);
    for (const who of [asha, ravi]) {
      expect(await listPictures(db, who)).toMatchObject([{ userId: asha.userId }]);
      expect((await readPicture(db, who, asha.userId)).type).toBe('image/png');
    }
    expect(await listPictures(db, stranger)).toEqual([]);
    await expect(readPicture(db, stranger, asha.userId)).rejects.toMatchObject({ kind: 'missing' });
    await removePicture(db, asha);
    expect(await listPictures(db, asha)).toEqual([]);
  });

  it('only takes small pictures', async () => {
    await expect(setPicture(db, asha, Buffer.from('%PDF-1.4'))).rejects.toThrow(/Choose a picture/);
    await expect(setPicture(db, asha, Buffer.from('<svg onload="x">'))).rejects.toThrow(/Choose a picture/);
    await expect(setPicture(db, asha, Buffer.concat([PNG, Buffer.alloc(400_000)]))).rejects.toThrow(/too large/);
  });

  it('refuses a currency nobody knows', async () => {
    await saveProfile(db, asha, { name: 'Asha R', country: 'IN', currency: 'USD' });
    await expect(saveProfile(db, asha, { name: 'Asha', country: null, currency: 'XXX' })).rejects.toThrow(/currency/);
  });
});
