import type { Dashboard, DashboardCard, DashboardInput, DashboardName } from '@richebutler/contract';
import { and, asc, eq, sql } from 'drizzle-orm';
import type { Actor } from '@/core/actor';
import { card, COLUMNS, MOST_CARDS } from '@/core/dashboard-input';
import { CoreError } from '@/core/errors';
import { requireFeature } from '@/core/features';
import { listSpaces, visibleSpaces } from '@/core/spaces';
import type { Queryable } from '@/db/client';
import { authUser, dashboard } from '@/db/schema';

const MOST = 20;
const missing = () => new CoreError('missing', 'Dashboard not found.');

/** They belong to the person alone. So an assistant or key only gets to them together with the private space. */
async function requireOwn(db: Queryable, actor: Actor): Promise<string> {
  const own = (await listSpaces(db, actor)).find(item => item.kind === 'private');
  if (!own) throw new CoreError('forbidden', 'Dashboards are only open together with the private space.');
  return own.id;
}

/** Puts cards side by side, in order, starting a new row when one does not fit. */
export function flowed(cards: DashboardCard[], top = 0): DashboardCard[] {
  let [x, y, tallest] = [0, top, 0];
  return cards.map(item => {
    if (x + item.w > COLUMNS) [x, y, tallest] = [0, y + tallest, 0];
    const own = { ...item, x, y };
    x += item.w;
    tallest = Math.max(tallest, item.h);
    return own;
  });
}
const own = (actor: Actor, id: string) => and(eq(dashboard.id, id), eq(dashboard.userId, actor.userId));

export async function listDashboards(db: Queryable, actor: Actor): Promise<DashboardName[]> {
  await requireFeature(db, 'reports');
  await requireOwn(db, actor);
  return db
    .select({ id: dashboard.id, name: dashboard.name })
    .from(dashboard)
    .where(eq(dashboard.userId, actor.userId))
    .orderBy(asc(dashboard.createdAt), asc(dashboard.id));
}

export async function getDashboard(db: Queryable, actor: Actor, id: string): Promise<Dashboard> {
  await requireFeature(db, 'reports');
  await requireOwn(db, actor);
  const [found] = await db.select().from(dashboard).where(own(actor, id));
  if (!found) throw missing();
  // Cards from an older version get what was added to them since.
  const cards = found.cards.flatMap(item => card.safeParse(item).data ?? []);
  return { id, name: found.name, ...found.settings, cards, version: found.version };
}

/** A dashboard never opens anything by itself: every card is worked out for whoever looks, with their permissions. */
async function check(db: Queryable, actor: Actor, input: DashboardInput): Promise<void> {
  await requireFeature(db, 'reports');
  await requireOwn(db, actor);
  if (input.spaceId) await visibleSpaces(db, actor, input.spaceId);
  if (new Set(input.cards.map(item => item.id)).size !== input.cards.length) {
    throw new CoreError('invalid', 'Two cards have the same id.');
  }
}

export async function createDashboard(db: Queryable, actor: Actor, input: DashboardInput): Promise<{ id: string }> {
  return db.transaction(async tx => {
    await check(tx, actor, input);
    // One at a time, so the limit holds when several arrive together.
    await tx.select({ id: authUser.id }).from(authUser).where(eq(authUser.id, actor.userId)).for('update');
    if ((await tx.$count(dashboard, eq(dashboard.userId, actor.userId))) >= MOST) {
      throw new CoreError('invalid', `You have ${MOST} dashboards. Delete one you no longer use first.`);
    }
    const { name, cards, period, spaceId, width, spacing } = input;
    const settings = { period, spaceId, width, spacing };
    const [created] = await tx
      .insert(dashboard)
      .values({ userId: actor.userId, name, cards, settings })
      .returning({ id: dashboard.id });
    return created!;
  });
}

export async function saveDashboard(
  db: Queryable,
  actor: Actor,
  id: string,
  { version, ...input }: DashboardInput & { version: number }
): Promise<{ version: number }> {
  await check(db, actor, input);
  const { name, cards, period, spaceId, width, spacing } = input;
  const settings = { period, spaceId, width, spacing };
  const [saved] = await db
    .update(dashboard)
    .set({ name, cards, settings, version: sql`${dashboard.version} + 1`, updatedAt: new Date() })
    .where(and(own(actor, id), eq(dashboard.version, version)))
    .returning({ version: dashboard.version });
  if (saved) return saved;
  if ((await db.$count(dashboard, own(actor, id))) === 0) throw missing();
  throw new CoreError('conflict', 'This dashboard was changed in another window. Reload it to see the newest.');
}

export async function removeDashboard(db: Queryable, actor: Actor, id: string): Promise<void> {
  await requireOwn(db, actor);
  const removed = await db.delete(dashboard).where(own(actor, id)).returning({ id: dashboard.id });
  if (removed.length === 0) throw missing();
}

/** Below all others. */
export async function addCard(db: Queryable, actor: Actor, id: string, added: DashboardCard): Promise<void> {
  const current = await getDashboard(db, actor, id);
  if (current.cards.length >= MOST_CARDS) throw new CoreError('invalid', 'This dashboard is full.');
  const bottom = Math.max(0, ...current.cards.map(item => item.y + item.h));
  await saveDashboard(db, actor, id, { ...current, cards: [...current.cards, { ...added, x: 0, y: bottom }] });
}

export async function removeCard(db: Queryable, actor: Actor, id: string, cardId: string): Promise<void> {
  const current = await getDashboard(db, actor, id);
  await saveDashboard(db, actor, id, { ...current, cards: current.cards.filter(item => item.id !== cardId) });
}

export { requireOwn as dashboardSpace };
