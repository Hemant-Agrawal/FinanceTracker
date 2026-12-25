import { CoreError } from '@/core/errors';
import type { Queryable } from '@/db/client';
import { auditLog } from '@/db/schema';

/** Who is asking, and through what. Every core function takes one. */
export interface Actor {
  userId: string;
  via: 'app' | 'ai';
  /** Limits an AI assistant to these spaces, even if the person belongs to more. */
  spaces?: string[];
}

/** People, logins and server settings are never open to an assistant, whatever its connection allows. */
export function refuseAi(actor: Actor): void {
  if (actor.via === 'ai') throw new CoreError('forbidden', 'An AI assistant cannot do this.');
}

export interface AuditEntry {
  action: string;
  spaceId?: string;
  subjectId?: string;
  detail?: Record<string, string>;
}

/** Call inside the same database transaction as the change, so neither is saved without the other. */
export async function audit(db: Queryable, actor: Actor | 'cli', entry: AuditEntry): Promise<void> {
  const who = actor === 'cli' ? { userId: null, via: 'cli' as const } : { userId: actor.userId, via: actor.via };
  await db.insert(auditLog).values({ ...who, ...entry });
}
