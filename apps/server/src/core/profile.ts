import type { PersonPicture } from '@richebutler/contract';
import { and, eq, inArray } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { typeOf } from '@/core/attachments';
import { CURRENCIES, RUPEE } from '@/core/currency';
import { CoreError } from '@/core/errors';
import type { Database, Queryable } from '@/db/client';
import { authUser, profilePicture, spaceMember, splitPerson } from '@/db/schema';

/** The app sends a small square, so this is plenty. */
export const MOST_PICTURE_BYTES = 300 * 1024;

export interface ProfileInput {
  name: string;
  /** Two letters, such as IN. Decides how dates are written. */
  country: string | null;
  /** Totals are also shown in it. Everything is still kept in rupees. */
  currency: string;
}

export async function saveProfile(db: Database, actor: Actor, input: ProfileInput): Promise<void> {
  refuseAi(actor);
  const { name, country, currency } = input;
  if (currency !== RUPEE && !(CURRENCIES as readonly string[]).includes(currency)) {
    throw new CoreError('invalid', 'Choose a currency from the list.');
  }
  await db.transaction(async tx => {
    await tx.update(authUser).set({ name, country, currency }).where(eq(authUser.id, actor.userId));
    // Groups keep a name for everyone, because most friends have no login.
    await tx.update(splitPerson).set({ name }).where(eq(splitPerson.userId, actor.userId));
    await audit(tx, actor, { action: 'user.profile', subjectId: actor.userId });
  });
}

export async function setPicture(db: Database, actor: Actor, data: Buffer): Promise<void> {
  refuseAi(actor);
  if (data.length === 0) throw new CoreError('invalid', 'This file is empty.');
  if (data.length > MOST_PICTURE_BYTES) throw new CoreError('invalid', 'This picture is too large.');
  const type = typeOf(data);
  if (!type || type === 'application/pdf') throw new CoreError('invalid', 'Choose a picture (JPG, PNG or WebP).');
  const values = { type, data, updatedAt: new Date() };
  await db
    .insert(profilePicture)
    .values({ userId: actor.userId, ...values })
    .onConflictDoUpdate({ target: profilePicture.userId, set: values });
}

export async function removePicture(db: Database, actor: Actor): Promise<void> {
  refuseAi(actor);
  await db.delete(profilePicture).where(eq(profilePicture.userId, actor.userId));
}

/** People who share a space or a group with someone, and that person. Nobody else sees a picture. */
const seenBy = (db: Queryable, actor: Actor) => {
  const own = db.select({ id: spaceMember.spaceId }).from(spaceMember).where(eq(spaceMember.userId, actor.userId));
  return db.select({ id: spaceMember.userId }).from(spaceMember).where(inArray(spaceMember.spaceId, own));
};

export async function listPictures(db: Queryable, actor: Actor): Promise<PersonPicture[]> {
  refuseAi(actor);
  const rows = await db
    .select({ userId: authUser.id, name: authUser.name, updatedAt: profilePicture.updatedAt })
    .from(authUser)
    .leftJoin(profilePicture, eq(profilePicture.userId, authUser.id))
    .where(inArray(authUser.id, seenBy(db, actor)));
  // Avatars are found by name. With two people of one name, a picture could stand beside the wrong one.
  return rows
    .filter(row => row.updatedAt && rows.filter(other => other.name === row.name).length === 1)
    .map(({ userId, name, updatedAt }) => ({ userId, name, version: String(updatedAt!.getTime()) }));
}

export async function readPicture(db: Queryable, actor: Actor, userId: string) {
  refuseAi(actor);
  const [found] = await db
    .select({ type: profilePicture.type, data: profilePicture.data })
    .from(profilePicture)
    .where(and(eq(profilePicture.userId, userId), inArray(profilePicture.userId, seenBy(db, actor))));
  if (!found) throw new CoreError('missing', 'Picture not found.');
  return { ...found, name: 'picture' };
}
