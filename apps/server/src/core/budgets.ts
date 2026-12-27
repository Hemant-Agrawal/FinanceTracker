import type { Budget, BudgetInput, Day, Paise, SpaceFilter, UsualSpending } from '@financetracker/contract';
import { and, eq, gte, inArray, isNull, lte, sql } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { CoreError } from '@/core/errors';
import { requireFeature } from '@/core/features';
import { endOfMonth } from '@/core/schedule';
import { canEdit, listSpaces, requireRole, visibleSpaces } from '@/core/spaces';
import type { Database, Queryable, Transaction } from '@/db/client';
import { budget, ledgerAccount, ledgerTransaction, posting, space } from '@/db/schema';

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

/** Budgets with what was spent in the month of `today`. One without a category covers everything in its space. */
export async function listBudgets(db: Queryable, actor: Actor, filter: SpaceFilter, today: Day): Promise<Budget[]> {
  const spaceIds = await visibleSpaces(db, actor, filter);
  const rows = await db
    .select({ budget, category: ledgerAccount.name })
    .from(budget)
    .leftJoin(ledgerAccount, eq(ledgerAccount.id, budget.categoryId))
    .where(inArray(budget.spaceId, spaceIds));
  if (rows.length === 0) return [];
  const spent = await spentIn(db, spaceIds, `${today.slice(0, 7)}-01`, endOfMonth(today));
  const spaces = new Map((await listSpaces(db, actor)).map(item => [item.id, item]));
  return rows
    .map(({ budget: item, category }): Budget => {
      const own = spent.filter(
        row => row.spaceId === item.spaceId && (item.categoryId === null || row.categoryId === item.categoryId)
      );
      const home = spaces.get(item.spaceId)!;
      return {
        id: item.id,
        spaceId: item.spaceId,
        spaceName: home.name,
        isShared: home.kind === 'family',
        canEdit: canEdit(home.role),
        category,
        amount: item.amount,
        spent: own.reduce((sum, row) => sum + row.total, 0),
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
export async function setBudget(db: Database, actor: Actor, input: BudgetInput): Promise<{ id: string }> {
  return db.transaction(async tx => {
    const { spaceId, category, amount } = input;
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
    const [changed] = await tx.update(budget).set({ amount }).where(same).returning({ id: budget.id });
    const saved =
      changed ?? (await tx.insert(budget).values({ spaceId, categoryId, amount }).returning({ id: budget.id }))[0]!;
    await audit(tx, actor, { action: 'budget.set', spaceId, subjectId: saved.id });
    return saved;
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
    await tx.delete(budget).where(eq(budget.id, id));
    await audit(tx, actor, { action: 'budget.remove', spaceId: found.spaceId, subjectId: id });
  });
}
