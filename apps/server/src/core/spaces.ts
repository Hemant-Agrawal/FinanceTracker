import type { Member, Space, SpaceFilter, SpaceRole } from '@richebutler/contract';
import { and, asc, eq, inArray, ne, sql } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { CoreError } from '@/core/errors';
import { requireFeature } from '@/core/features';
import { inviteInApp, requireContacts } from '@/core/invitations';
import { nameOf, notify } from '@/core/notifications';
import type { Database, Queryable, Transaction } from '@/db/client';
import { authUser, bill, ledgerAccount, space, spaceMember, splitPerson } from '@/db/schema';
import { pictureOf } from '@/core/picture';

const RANK: Record<SpaceRole, number> = { viewer: 0, editor: 1, owner: 2 };

export const EXPENSE_CATEGORIES = [
  'Bills',
  'Eating out',
  'Fuel',
  'Fun',
  'Groceries',
  'Health',
  'Home',
  'Other spending',
  'Shopping',
  'Travel',
] as const;
const INCOME_CATEGORIES = ['Interest', 'Other income', 'Salary'];
export const OPENING_ACCOUNT = 'Opening balance';

export function canEdit(role: SpaceRole): boolean {
  return RANK[role] >= RANK.editor;
}

/**
 * The permission check behind every space. Someone outside the space gets the same answer as for a space
 * that does not exist, so ids cannot be probed. Server admins get no special treatment.
 */
export async function requireRole(db: Queryable, actor: Actor, spaceId: string, needed: SpaceRole) {
  const [found] = await db
    .select({ role: spaceMember.role, kind: space.kind, name: space.name })
    .from(spaceMember)
    .innerJoin(space, eq(space.id, spaceMember.spaceId))
    .where(and(eq(spaceMember.spaceId, spaceId), eq(spaceMember.userId, actor.userId)));
  if (!found || (actor.spaces && !actor.spaces.includes(spaceId))) throw new CoreError('missing', 'Space not found.');
  if (RANK[found.role] < RANK[needed]) {
    throw new CoreError('forbidden', `Only ${needed === 'owner' ? 'owners' : 'owners and editors'} can do this.`);
  }
  return found;
}

/** Spaces that hold accounts. Groups only hold shared expenses, so they have their own list in splitting.ts. */
export async function listSpaces(db: Queryable, actor: Actor): Promise<Space[]> {
  return db
    .select({ id: space.id, name: space.name, kind: space.kind, role: spaceMember.role })
    .from(spaceMember)
    .innerJoin(space, eq(space.id, spaceMember.spaceId))
    .where(
      and(
        eq(spaceMember.userId, actor.userId),
        ne(space.kind, 'group'),
        actor.spaces && inArray(space.id, actor.spaces)
      )
    )
    .orderBy(sql`${space.kind} = 'private' desc`, asc(space.name), asc(space.id));
}

/** The spaces a filter covers. Never returns one the person does not belong to. */
export async function visibleSpaces(db: Queryable, actor: Actor, filter: SpaceFilter): Promise<string[]> {
  if (filter !== 'all') {
    await requireRole(db, actor, filter, 'viewer');
    return [filter];
  }
  return (await listSpaces(db, actor)).map(item => item.id);
}

/** Creates a space with its owner and starting categories. */
export async function openSpace(tx: Transaction, ownerId: string, kind: Space['kind'], name: string): Promise<string> {
  const [created] = await tx.insert(space).values({ kind, name }).returning({ id: space.id });
  const spaceId = created!.id;
  await tx.insert(spaceMember).values({ spaceId, userId: ownerId, role: 'owner' });
  if (kind !== 'private')
    await tx.insert(splitPerson).values({ spaceId, userId: ownerId, name: await nameOf(tx, ownerId) });
  // A group never has accounts, so it needs no categories either.
  if (kind === 'group') return spaceId;
  await tx
    .insert(ledgerAccount)
    .values([
      ...EXPENSE_CATEGORIES.map(name => ({ spaceId, name, standardName: name, kind: 'expense' as const })),
      ...INCOME_CATEGORIES.map(name => ({ spaceId, name, standardName: name, kind: 'income' as const })),
      { spaceId, name: OPENING_ACCOUNT, kind: 'equity' as const },
    ]);
  return spaceId;
}

export async function createFamilySpace(
  db: Database,
  actor: Actor,
  name: string,
  members: { userId: string; role: SpaceRole }[] = []
): Promise<Space> {
  refuseAi(actor);
  await requireFeature(db, 'family_spaces');
  return db.transaction(async tx => {
    const id = await openSpace(tx, actor.userId, 'family', name);
    await audit(tx, actor, { action: 'space.create', spaceId: id });
    await requireContacts(
      tx,
      actor,
      members.map(member => member.userId)
    );
    for (const { userId, role } of members) await inviteInApp(tx, actor, userId, { spaceId: id, role });
    return { id, name, kind: 'family', role: 'owner' };
  });
}

export async function listMembers(db: Queryable, actor: Actor, spaceId: string): Promise<Member[]> {
  await requireRole(db, actor, spaceId, 'viewer');
  return db
    .select({ userId: authUser.id, name: authUser.name, email: authUser.email, role: spaceMember.role })
    .from(spaceMember)
    .innerJoin(authUser, eq(authUser.id, spaceMember.userId))
    .where(eq(spaceMember.spaceId, spaceId))
    .orderBy(asc(authUser.name), asc(authUser.id));
}

export async function ownersOf(db: Queryable, spaceId: string): Promise<string[]> {
  const owners = await db
    .select({ userId: spaceMember.userId })
    .from(spaceMember)
    .where(and(eq(spaceMember.spaceId, spaceId), eq(spaceMember.role, 'owner')));
  return owners.map(owner => owner.userId);
}

/** Adds someone to a family space or group. Returns false if they were already in it, and then keeps their role. */
export async function addMember(tx: Transaction, spaceId: string, userId: string, role: SpaceRole): Promise<boolean> {
  const [target] = await tx.select({ kind: space.kind }).from(space).where(eq(space.id, spaceId));
  if (!target || target.kind === 'private') throw new CoreError('invalid', 'A private space cannot be shared.');
  const added = await tx
    .insert(spaceMember)
    .values({ spaceId, userId, role })
    .onConflictDoNothing()
    .returning({ userId: spaceMember.userId });
  return added.length > 0;
}

/** Changes a role, or removes the person when `role` is null. A space always keeps at least one owner. */
export async function changeMember(
  db: Database,
  actor: Actor,
  spaceId: string,
  userId: string,
  role: SpaceRole | null
): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    // People may always leave. Anything else is for owners.
    const leaving = role === null && userId === actor.userId;
    const { kind, name } = await requireRole(tx, actor, spaceId, leaving ? 'viewer' : 'owner');
    if (kind === 'private') throw new CoreError('invalid', 'A private space always belongs to you alone.');

    // Locking every owner row stops two owners from removing each other at the same moment.
    const owners = await tx
      .select({ userId: spaceMember.userId })
      .from(spaceMember)
      .where(and(eq(spaceMember.spaceId, spaceId), eq(spaceMember.role, 'owner')))
      .orderBy(asc(spaceMember.userId))
      .for('update');
    if (role !== 'owner' && owners.length === 1 && owners[0]!.userId === userId) {
      throw new CoreError('conflict', 'Make someone else an owner first.');
    }
    if (!leaving && !owners.some(owner => owner.userId === actor.userId)) {
      throw new CoreError('forbidden', 'Only owners can do this.');
    }

    const before = await pictureOf(tx, 'member', spaceId, userId);
    const target = and(eq(spaceMember.spaceId, spaceId), eq(spaceMember.userId, userId));
    const changed = role
      ? await tx.update(spaceMember).set({ role }).where(target).returning({ id: spaceMember.userId })
      : await tx.delete(spaceMember).where(target).returning({ id: spaceMember.userId });
    if (changed.length === 0) throw new CoreError('missing', 'That person is not in this space.');
    if (!role) {
      // Their reminders go to the owners from now on, so no bill is forgotten.
      const theirs = and(eq(bill.spaceId, spaceId), eq(bill.responsibleId, userId));
      await tx.update(bill).set({ responsibleId: null }).where(theirs);
    }
    await audit(tx, actor, {
      action: role ? 'member.role' : 'member.remove',
      spaceId,
      subjectId: userId,
      ...(role && { detail: { role } }),
      before,
    });
    if (leaving) {
      const title = `${await nameOf(tx, userId)} left ${name}`;
      await notify(tx, await ownersOf(tx, spaceId), { category: 'people', title, link: '/settings' });
    } else if (userId !== actor.userId) {
      const title = role ? `Your role in ${name} is now ${role}` : `You were removed from ${name}`;
      await notify(tx, [userId], { category: 'people', title });
    }
  });
}
