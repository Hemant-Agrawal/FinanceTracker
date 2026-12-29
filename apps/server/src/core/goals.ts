import type { Day, Goal, GoalEntry, GoalInput, GoalShare, Paise, SpaceFilter } from '@richebutler/contract';
import { and, asc, desc, eq, inArray, isNotNull, isNull, sql } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { RUPEE } from '@/core/currency';
import { CoreError } from '@/core/errors';
import { requireFeature } from '@/core/features';
import { listAccounts } from '@/core/ledger';
import { canEdit, listSpaces, requireRole, visibleSpaces } from '@/core/spaces';
import type { Database, Queryable, Transaction } from '@/db/client';
import { authUser, goal, goalAccount, goalEntry, ledgerAccount, ledgerTransaction, posting } from '@/db/schema';
import { refuseFarAhead } from '@/core/day';
import { pictureOf } from '@/core/picture';

/** Money in a goal's account that nobody moved there from their own space, such as interest. */
const TOGETHER = 'Shared money';

/** What to put aside each month to get there in time, in whole rupees. Empty without a date, or when it has passed. */
export function monthlyNeed(left: Paise, today: Day, targetDate: Day | null): Paise | null {
  if (!targetDate || targetDate < today || left <= 0) return null;
  const [year, month, day] = today.split('-').map(Number) as [number, number, number];
  const [endYear, endMonth, endDay] = targetDate.split('-').map(Number) as [number, number, number];
  const months = Math.max(1, (endYear - year) * 12 + endMonth - month + (endDay > day ? 1 : 0));
  return Math.ceil(left / months / 100) * 100;
}

/** Adds amounts of the same person, however the name was typed. */
function addShares(shares: GoalShare[]): GoalShare[] {
  const byName = new Map<string, GoalShare>();
  for (const { person, amount } of shares) {
    const key = person.trim().toLowerCase();
    const found = byName.get(key);
    if (found) found.amount += amount;
    else byName.set(key, { person, amount });
  }
  return [...byName.values()]
    .filter(share => share.amount !== 0)
    .sort((a, b) => b.amount - a.amount || a.person.localeCompare(b.person));
}

export async function listGoals(db: Queryable, actor: Actor, filter: SpaceFilter, today: Day): Promise<Goal[]> {
  const spaceIds = await visibleSpaces(db, actor, filter);
  const goals = await db
    .select()
    .from(goal)
    .where(inArray(goal.spaceId, spaceIds))
    .orderBy(asc(goal.targetDate), asc(goal.name), asc(goal.id));
  if (goals.length === 0) return [];
  const ids = goals.map(item => item.id);
  const spaces = new Map((await listSpaces(db, actor)).map(item => [item.id, item]));
  const accounts = new Map((await listAccounts(db, actor, filter)).map(item => [item.id, item]));
  const links = await db.select().from(goalAccount).where(inArray(goalAccount.goalId, ids));
  const entries = await db
    .select({
      goalId: goalEntry.goalId,
      person: goalEntry.person,
      amount: sql<number>`sum(${goalEntry.amount})`.mapWith(Number),
    })
    .from(goalEntry)
    .where(inArray(goalEntry.goalId, ids))
    .groupBy(goalEntry.goalId, goalEntry.person);
  const moved =
    links.length === 0
      ? []
      : await db
          .select({
            accountId: posting.accountId,
            person: authUser.name,
            amount: sql<number>`sum(${posting.amount})`.mapWith(Number),
          })
          .from(posting)
          .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, posting.transactionId))
          .innerJoin(authUser, eq(authUser.id, ledgerTransaction.createdBy))
          .where(
            and(
              inArray(
                posting.accountId,
                links.map(link => link.accountId)
              ),
              isNotNull(ledgerTransaction.moveId),
              isNull(ledgerTransaction.voidedAt)
            )
          )
          .groupBy(posting.accountId, authUser.id);

  return goals.map((item): Goal => {
    const own = links.filter(link => link.goalId === item.id).map(link => accounts.get(link.accountId)!);
    const shares: GoalShare[] = entries.filter(entry => entry.goalId === item.id);
    for (const account of own) {
      const theirs = moved.filter(row => row.accountId === account.id);
      const rest = account.balance - theirs.reduce((sum, row) => sum + row.amount, 0);
      shares.push(...theirs, { person: account.holder ?? TOGETHER, amount: rest });
    }
    const saved = shares.reduce((sum, share) => sum + share.amount, 0);
    const space = spaces.get(item.spaceId)!;
    return {
      id: item.id,
      spaceId: item.spaceId,
      spaceName: space.name,
      canEdit: canEdit(space.role),
      name: item.name,
      target: item.target,
      targetDate: item.targetDate,
      saved,
      monthly: item.finishedAt ? null : monthlyNeed(item.target - saved, today, item.targetDate),
      shares: addShares(shares.map(({ person, amount }) => ({ person, amount }))),
      accounts: own.map(({ id, name, balance }) => ({ id, name, balance })),
      finished: item.finishedAt !== null,
    };
  });
}

const missing = () => new CoreError('missing', 'Goal not found.');

/** Finds a goal someone may change, without telling others that it exists. Locks it until the change is done. */
async function lockGoal(tx: Transaction, actor: Actor, id: string) {
  refuseAi(actor);
  await requireFeature(tx, 'goals');
  const [found] = await tx.select().from(goal).where(eq(goal.id, id)).for('update');
  if (!found) throw missing();
  await requireRole(tx, actor, found.spaceId, 'viewer').catch(() => {
    throw missing();
  });
  await requireRole(tx, actor, found.spaceId, 'editor');
  return found;
}

async function linkAccounts(tx: Transaction, spaceId: string, goalId: string, accountIds: string[]): Promise<void> {
  await tx.delete(goalAccount).where(eq(goalAccount.goalId, goalId));
  const ids = [...new Set(accountIds)];
  if (ids.length === 0) return;
  const found = await tx
    .select({ id: ledgerAccount.id })
    .from(ledgerAccount)
    .where(
      and(
        inArray(ledgerAccount.id, ids),
        eq(ledgerAccount.spaceId, spaceId),
        inArray(ledgerAccount.kind, ['bank', 'cash', 'investment', 'other']),
        eq(ledgerAccount.currency, RUPEE)
      )
    );
  if (found.length < ids.length) {
    throw new CoreError(
      'invalid',
      'Choose accounts of the same space as the goal, in rupees. A card cannot hold savings.'
    );
  }
  const finished = tx
    .select({ id: goal.id })
    .from(goal)
    .where(and(eq(goal.spaceId, spaceId), isNotNull(goal.finishedAt)));
  await tx.delete(goalAccount).where(and(inArray(goalAccount.accountId, ids), inArray(goalAccount.goalId, finished)));
  const added = await tx
    .insert(goalAccount)
    .values(ids.map(accountId => ({ accountId, spaceId, goalId })))
    .onConflictDoNothing()
    .returning({ accountId: goalAccount.accountId });
  // One account for two goals would count its money twice.
  if (added.length < ids.length) throw new CoreError('conflict', 'One of these accounts is used by another goal.');
}

export async function createGoal(
  db: Database,
  actor: Actor,
  { spaceId, ...input }: GoalInput & { spaceId: string }
): Promise<{ id: string }> {
  refuseAi(actor);
  return db.transaction(async tx => {
    await requireFeature(tx, 'goals');
    const { kind } = await requireRole(tx, actor, spaceId, 'editor');
    if (kind === 'group') throw new CoreError('invalid', 'A group cannot have goals. Use a family space.');
    const { name, target, targetDate, accountIds } = input;
    const [created] = await tx.insert(goal).values({ spaceId, name, target, targetDate }).returning({ id: goal.id });
    await linkAccounts(tx, spaceId, created!.id, accountIds);
    await audit(tx, actor, { action: 'goal.add', spaceId, subjectId: created!.id });
    return created!;
  });
}

export async function updateGoal(db: Database, actor: Actor, id: string, input: GoalInput): Promise<void> {
  await db.transaction(async tx => {
    const { spaceId } = await lockGoal(tx, actor, id);
    const before = await pictureOf(tx, 'goal', spaceId, id);
    const { name, target, targetDate, accountIds } = input;
    await tx.update(goal).set({ name, target, targetDate }).where(eq(goal.id, id));
    await linkAccounts(tx, spaceId, id, accountIds);
    await audit(tx, actor, { action: 'goal.change', spaceId, subjectId: id, before });
  });
}

/** A finished goal stays in the list and can be opened again. Another goal may take over its accounts. */
export async function finishGoal(db: Database, actor: Actor, id: string, finished: boolean): Promise<void> {
  await db.transaction(async tx => {
    const { spaceId } = await lockGoal(tx, actor, id);
    await tx
      .update(goal)
      .set({ finishedAt: finished ? new Date() : null })
      .where(eq(goal.id, id));
    await audit(tx, actor, { action: finished ? 'goal.finish' : 'goal.reopen', spaceId, subjectId: id });
  });
}

/** Removes the goal and what was noted for it. No account or transaction changes. */
export async function deleteGoal(db: Database, actor: Actor, id: string): Promise<void> {
  await db.transaction(async tx => {
    const { spaceId } = await lockGoal(tx, actor, id);
    const before = await pictureOf(tx, 'goal', spaceId, id);
    await tx.delete(goal).where(eq(goal.id, id));
    await audit(tx, actor, { action: 'goal.delete', spaceId, subjectId: id, before });
  });
}

export async function listGoalEntries(db: Queryable, actor: Actor, id: string): Promise<GoalEntry[]> {
  const [found] = await db.select({ spaceId: goal.spaceId }).from(goal).where(eq(goal.id, id));
  if (!found) throw missing();
  await requireRole(db, actor, found.spaceId, 'viewer').catch(() => {
    throw missing();
  });
  return db
    .select({ id: goalEntry.id, date: goalEntry.date, person: goalEntry.person, amount: goalEntry.amount })
    .from(goalEntry)
    .where(eq(goalEntry.goalId, id))
    .orderBy(desc(goalEntry.date), desc(goalEntry.createdAt), desc(goalEntry.id));
}

/** Notes money put aside, or taken out when below zero. It moves nothing. */
export async function addGoalEntry(
  db: Database,
  actor: Actor,
  id: string,
  entry: { date: Day; person: string; amount: Paise }
): Promise<void> {
  await db.transaction(async tx => {
    const { spaceId, finishedAt } = await lockGoal(tx, actor, id);
    if (finishedAt) throw new CoreError('conflict', 'This goal is finished. Open it again first.');
    refuseFarAhead(entry.date);
    await tx.insert(goalEntry).values({ ...entry, goalId: id, createdBy: actor.userId });
    await checkEntries(tx, id);
    await audit(tx, actor, { action: 'goal.entry', spaceId, subjectId: id });
  });
}

export async function removeGoalEntry(db: Database, actor: Actor, id: string, entryId: string): Promise<void> {
  await db.transaction(async tx => {
    const { spaceId } = await lockGoal(tx, actor, id);
    const removed = await tx
      .delete(goalEntry)
      .where(and(eq(goalEntry.id, entryId), eq(goalEntry.goalId, id)))
      .returning({ id: goalEntry.id });
    if (removed.length === 0) throw new CoreError('missing', 'This entry is already gone.');
    await checkEntries(tx, id);
    await audit(tx, actor, { action: 'goal.entry_remove', spaceId, subjectId: id });
  });
}

async function checkEntries(tx: Transaction, goalId: string): Promise<void> {
  const [found] = await tx
    .select({ total: sql<number>`coalesce(sum(${goalEntry.amount}), 0)`.mapWith(Number) })
    .from(goalEntry)
    .where(eq(goalEntry.goalId, goalId));
  if (found!.total < 0) throw new CoreError('invalid', 'More would be taken out than was put aside by hand.');
}
