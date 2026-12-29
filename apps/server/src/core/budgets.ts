import type { Budget, BudgetInput, Day, Paise, SpaceFilter, UsualSpending } from '@richebutler/contract';
import { and, eq, gte, inArray, isNull, lte, sql } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { CoreError } from '@/core/errors';
import { requireFeature } from '@/core/features';
import { addDays, endOfMonth, localTime, monthsBetween } from '@/core/schedule';
import { canEdit, listSpaces, requireRole, visibleSpaces } from '@/core/spaces';
import type { Database, Queryable, Transaction } from '@/db/client';
import { authUser, budget, ledgerAccount, ledgerTransaction, posting, space } from '@/db/schema';
import { pictureOf } from '@/core/picture';

interface Spent {
  spaceId: string;
  categoryId: string;
  category: string;
  total: Paise;
}

/** What each category took in from first to last day. Money that was only moved is never in here. */
async function spentIn(db: Queryable, spaceIds: string[], from: Day, to: Day): Promise<Spent[]> {
  if (spaceIds.length === 0) return [];
  return db
    .select({
      spaceId: ledgerAccount.spaceId,
      categoryId: ledgerAccount.id,
      category: ledgerAccount.name,
      total: sql<number>`sum(${posting.amount})`.mapWith(Number),
    })
    .from(posting)
    .innerJoin(ledgerAccount, eq(ledgerAccount.id, posting.accountId))
    .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, posting.transactionId))
    .where(
      and(
        inArray(ledgerAccount.spaceId, spaceIds),
        eq(ledgerAccount.kind, 'expense'),
        isNull(ledgerTransaction.voidedAt),
        gte(ledgerTransaction.date, from),
        lte(ledgerTransaction.date, to)
      )
    )
    .groupBy(ledgerAccount.spaceId, ledgerAccount.id);
}

type Row = typeof budget.$inferSelect;
const startOfMonth = (day: Day): Day => `${day.slice(0, 7)}-01`;
const sumFor = ({ spaceId, categoryId }: Row, spent: Spent[]): Paise =>
  spent
    .filter(row => row.spaceId === spaceId && (categoryId === null || row.categoryId === categoryId))
    .reduce((sum, row) => sum + row.total, 0);

/** What each budget brings into the month of `today`: all it had since it began to carry over, less all that was spent. */
async function carriedInto(db: Queryable, rows: Row[], today: Day): Promise<Map<string, Paise>> {
  const month = startOfMonth(today);
  const carried = new Map<string, Paise>();
  const starts = Map.groupBy(
    rows.filter(row => row.carryFrom !== null),
    row => row.carryFrom!
  );
  // Most budgets of a person began in the same month, so this is one question or a few.
  for (const [from, items] of starts) {
    const count = Math.max(0, monthsBetween(from, month));
    const spaceIds = [...new Set(items.map(item => item.spaceId))];
    const spent = count === 0 ? [] : await spentIn(db, spaceIds, from, addDays(month, -1));
    for (const item of items) carried.set(item.id, item.carriedBefore + count * item.amount - sumFor(item, spent));
  }
  return carried;
}

/** Budgets with what was spent in the month of `today`. One without a category covers everything in its space. */
export async function listBudgets(db: Queryable, actor: Actor, filter: SpaceFilter, today: Day): Promise<Budget[]> {
  const spaceIds = await visibleSpaces(db, actor, filter);
  const rows = await db
    .select({ budget, category: ledgerAccount.name })
    .from(budget)
    .leftJoin(ledgerAccount, eq(ledgerAccount.id, budget.categoryId))
    .where(inArray(budget.spaceId, spaceIds));
  if (rows.length === 0) return [];
  const spent = await spentIn(db, spaceIds, startOfMonth(today), endOfMonth(today));
  const carried = await carriedInto(
    db,
    rows.map(row => row.budget),
    today
  );
  const spaces = new Map((await listSpaces(db, actor)).map(item => [item.id, item]));
  return rows
    .map(({ budget: item, category }): Budget => {
      const home = spaces.get(item.spaceId)!;
      return {
        id: item.id,
        spaceId: item.spaceId,
        spaceName: home.name,
        isShared: home.kind === 'family',
        canEdit: canEdit(home.role),
        category,
        amount: item.amount,
        spent: sumFor(item, spent),
        carry: item.carryFrom !== null,
        carried: carried.get(item.id) ?? 0,
      };
    })
    .sort(
      (a, b) =>
        a.spaceName.localeCompare(b.spaceName) ||
        Number(b.category === null) - Number(a.category === null) ||
        (a.category ?? '').localeCompare(b.category ?? '')
    );
}

/** What went into each category on average over the last three full months, to help choose a budget. */
export async function usualSpending(
  db: Queryable,
  actor: Actor,
  spaceId: string,
  today: Day
): Promise<UsualSpending[]> {
  await requireRole(db, actor, spaceId, 'viewer');
  const [year, month] = today.split('-').map(Number) as [number, number];
  const day = (monthsBack: number, date: number) =>
    new Date(Date.UTC(year, month - 1 - monthsBack, date)).toISOString().slice(0, 10);
  const spent = await spentIn(db, [spaceId], day(3, 1), day(0, 0));
  return spent
    .map(row => ({ category: row.category, amount: Math.round(row.total / 3) }))
    .filter(row => row.amount > 0)
    .sort((a, b) => b.amount - a.amount);
}

async function lockSpace(tx: Transaction, actor: Actor, spaceId: string): Promise<void> {
  refuseAi(actor);
  await requireFeature(tx, 'budgets');
  const { kind } = await requireRole(tx, actor, spaceId, 'editor');
  if (kind === 'group') throw new CoreError('invalid', 'A group cannot have a budget. Use a family space.');
  await tx.select({ id: space.id }).from(space).where(eq(space.id, spaceId)).for('update');
}

/** Sets the monthly budget of a category, or of everything. A second one for the same thing replaces the first. */
export async function setBudget(
  db: Database,
  actor: Actor,
  input: BudgetInput,
  now = new Date()
): Promise<{ id: string }> {
  return db.transaction(async tx => {
    const { spaceId, category, amount, carry } = input;
    await lockSpace(tx, actor, spaceId);
    let categoryId: string | null = null;
    if (category !== null) {
      const [found] = await tx
        .select({ id: ledgerAccount.id })
        .from(ledgerAccount)
        .where(
          and(
            eq(ledgerAccount.spaceId, spaceId),
            eq(ledgerAccount.kind, 'expense'),
            eq(ledgerAccount.name, category),
            isNull(ledgerAccount.hiddenAt)
          )
        );
      if (!found) throw new CoreError('invalid', 'Choose a category from the list.');
      categoryId = found.id;
    }
    const same = and(
      eq(budget.spaceId, spaceId),
      categoryId === null ? isNull(budget.categoryId) : eq(budget.categoryId, categoryId)
    );
    const [person] = await tx
      .select({ timezone: authUser.timezone })
      .from(authUser)
      .where(eq(authUser.id, actor.userId));
    const month = startOfMonth(localTime(now, person!.timezone).day);
    const [old] = await tx.select().from(budget).where(same).for('update');
    const picture = old ? await pictureOf(tx, 'budget', spaceId, old.id) : null;
    const wasOn = old?.carryFrom != null;
    const isOn = carry ?? wasOn;
    // Months that are over keep the amount they had, so a new amount starts counting from this month.
    const before = old && wasOn && isOn ? ((await carriedInto(tx, [old], month)).get(old.id) ?? 0) : 0;
    const values = { amount, carryFrom: isOn ? month : null, carriedBefore: before };
    const [saved] = old
      ? await tx.update(budget).set(values).where(eq(budget.id, old.id)).returning({ id: budget.id })
      : await tx
          .insert(budget)
          .values({ spaceId, categoryId, ...values })
          .returning({ id: budget.id });
    await audit(tx, actor, { action: 'budget.set', spaceId, subjectId: saved!.id, before: picture });
    return saved!;
  });
}

export async function removeBudget(db: Database, actor: Actor, id: string): Promise<void> {
  await db.transaction(async tx => {
    const missing = () => new CoreError('missing', 'Budget not found.');
    const [found] = await tx.select().from(budget).where(eq(budget.id, id));
    if (!found) throw missing();
    await requireRole(tx, actor, found.spaceId, 'viewer').catch(() => {
      throw missing();
    });
    await lockSpace(tx, actor, found.spaceId);
    const before = await pictureOf(tx, 'budget', found.spaceId, id);
    await tx.delete(budget).where(eq(budget.id, id));
    await audit(tx, actor, { action: 'budget.remove', spaceId: found.spaceId, subjectId: id, before });
  });
}
