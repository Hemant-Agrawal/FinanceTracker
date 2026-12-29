import { CoreError } from '@/core/errors';
import type { Queryable } from '@/db/client';
import { changesBetween, pictureOf, type Picture } from '@/core/picture';
import { auditLog, historyDetail } from '@/db/schema';

/** Who is asking, and through what. Every core function takes one. */
export interface Actor {
  userId: string;
  via: 'app' | 'ai' | 'api';
  /** Limits an assistant or another program to these spaces, even if the person belongs to more. */
  spaces?: string[];
}

/** People, logins and server settings are only for a person in the app, whatever a connection or key allows. */
export function refuseAi(actor: Actor): void {
  if (actor.via === 'ai') throw new CoreError('forbidden', 'An AI assistant cannot do this.');
  if (actor.via === 'api') throw new CoreError('forbidden', 'This can only be done in the app.');
}

export interface AuditEntry {
  action: string;
  spaceId?: string;
  subjectId?: string;
  detail?: Record<string, string>;
  /** How it looked before, to keep what changed. Needed for what is deleted, because its name is gone after. */
  before?: Picture | null;
}

/** Call inside the same database transaction as the change, so neither is saved without the other. */
export async function audit(db: Queryable, actor: Actor | 'cli', { before, ...entry }: AuditEntry): Promise<void> {
  const who = actor === 'cli' ? { userId: null, via: 'cli' as const } : { userId: actor.userId, via: actor.via };
  const [saved] = await db
    .insert(auditLog)
    .values({ ...who, ...entry })
    .returning({ id: auditLog.id });
  const { spaceId, subjectId, action } = entry;
  if (!spaceId || !subjectId) return;
  const after = await pictureOf(db, action, spaceId, subjectId);
  const name = after?.name ?? before?.name;
  if (name === undefined) return;
  const changes = before && after ? changesBetween(before, after) : [];
  await db.insert(historyDetail).values({ auditId: saved!.id, spaceId, name, changes });
}
