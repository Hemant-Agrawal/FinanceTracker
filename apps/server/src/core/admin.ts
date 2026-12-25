import { and, eq, isNull } from 'drizzle-orm';
import { refuseAi, type Actor } from '@/core/actor';
import { CoreError } from '@/core/errors';
import type { Queryable } from '@/db/client';
import { authUser } from '@/db/schema';

export async function isServerAdmin(db: Queryable, actor: Actor): Promise<boolean> {
  const [user] = await db
    .select({ role: authUser.role })
    .from(authUser)
    .where(and(eq(authUser.id, actor.userId), isNull(authUser.blockedAt)));
  return user?.role === 'admin';
}

/** For actions on the server itself, such as people, features and backups. Gives no access to anyone's money. */
export async function requireAdmin(db: Queryable, actor: Actor): Promise<void> {
  refuseAi(actor);
  if (!(await isServerAdmin(db, actor))) throw new CoreError('forbidden', 'Only server admins can do this.');
}
