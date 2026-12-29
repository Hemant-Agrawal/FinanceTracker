import { createHash, randomBytes } from 'node:crypto';
import type {
  AiAccess,
  AiChange,
  AiConnection,
  AiRequest,
  DashboardCard,
  DashboardInput,
  Day,
  NewAiConnection,
  Paise,
} from '@richebutler/contract';
import { and, count, desc, eq, gt, inArray, isNull, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { createBill, payBill, setBillRemoved, undoPayment, type BillInput } from '@/core/bills';
import { getEntry, updateEntry, type CurrentEntry } from '@/core/edit';
import { RUPEE } from '@/core/currency';
import { CoreError } from '@/core/errors';
import { requireFeature } from '@/core/features';
import { setDeleted, writeEntry, type NewEntry } from '@/core/ledger';
import { notify } from '@/core/notifications';
import { listSpaces, requireRole } from '@/core/spaces';
import { cleaned } from '@/core/tags';
import { addCard, createDashboard, dashboardSpace, getDashboard, removeCard, removeDashboard } from '@/core/dashboards';
import type { Database, Queryable, Transaction } from '@/db/client';
import {
  aiConnection,
  aiRequest,
  authUser,
  bill,
  ledgerAccount,
  ledgerTransaction,
  notification,
  posting,
  space,
  spaceMember,
} from '@/db/schema';

/** Everything an assistant can ask for. People, logins and settings are not on this list. */
export type AiAction =
  | { kind: 'add'; entries: NewEntry[] }
  | { kind: 'edit'; id: string; changes: Partial<NewEntry> }
  | { kind: 'delete'; id: string }
  | { kind: 'add_bill'; bill: BillInput }
  | { kind: 'pay_bill'; id: string; payment: { dueDate: Day; amount: Paise; date: Day; accountId: string } }
  | { kind: 'add_dashboard'; dashboard: DashboardInput }
  | { kind: 'add_card'; id: string; card: DashboardCard };

export interface Connection {
  id: string;
  userId: string;
  name: string;
  access: AiAccess;
  spaceIds: string[];
  timezone: string;
}

export const MAX_ENTRIES = 100;
/** Many small additions in a row are a bulk import in disguise. */
const DIRECT_PER_HOUR = 20;
const MAX_WAITING = 200;
const MAX_CONNECTIONS = 20;

// Connections

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export async function createConnection(
  db: Database,
  actor: Actor,
  appUrl: string,
  input: { name: string; access: AiAccess; spaceIds: string[] }
): Promise<NewAiConnection> {
  refuseAi(actor);
  await requireFeature(db, 'ai');
  const own = new Set((await listSpaces(db, actor)).map(item => item.id));
  if (!input.spaceIds.every(id => own.has(id))) throw new CoreError('missing', 'Space not found.');
  const active = and(eq(aiConnection.userId, actor.userId), isNull(aiConnection.revokedAt));
  if ((await db.$count(aiConnection, active)) >= MAX_CONNECTIONS) {
    throw new CoreError('invalid', 'Disconnect an assistant you no longer use first.');
  }
  const token = `ft_${randomBytes(32).toString('base64url')}`;
  return db.transaction(async tx => {
    const [created] = await tx
      .insert(aiConnection)
      .values({ ...input, userId: actor.userId, tokenHash: hashToken(token) })
      .returning({ id: aiConnection.id });
    await audit(tx, actor, { action: 'ai.connect', subjectId: created!.id, detail: { access: input.access } });
    await notify(tx, [actor.userId], {
      category: 'security',
      title: `${input.name} was connected as an AI assistant`,
      body: 'If this was not you, disconnect it and change your password.',
      link: '/assistants',
    });
    return { id: created!.id, token, url: new URL('/mcp', appUrl).href };
  });
}

export async function listConnections(db: Queryable, actor: Actor): Promise<AiConnection[]> {
  const names = new Map((await listSpaces(db, actor)).map(item => [item.id, item.name]));
  const rows = await db
    .select()
    .from(aiConnection)
    .where(and(eq(aiConnection.userId, actor.userId), isNull(aiConnection.revokedAt)))
    .orderBy(desc(aiConnection.createdAt), desc(aiConnection.id));
  return rows.map(row => ({
    id: row.id,
    name: row.name,
    access: row.access,
    // A space the person has left is no longer reachable, so it is not listed.
    spaces: row.spaceIds.flatMap(id => names.get(id) ?? []),
    createdAt: row.createdAt.toISOString(),
    lastUsedAt: row.lastUsedAt?.toISOString() ?? null,
  }));
}

/** Cuts an assistant off at once. What it was still waiting for is turned down. */
export async function revokeConnection(db: Database, actor: Actor, id: string): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    const revoked = await tx
      .update(aiConnection)
      .set({ revokedAt: new Date() })
      .where(and(eq(aiConnection.id, id), eq(aiConnection.userId, actor.userId), isNull(aiConnection.revokedAt)))
      .returning({ id: aiConnection.id });
    if (revoked.length === 0) throw new CoreError('missing', 'Assistant not found.');
    await tx
      .update(aiRequest)
      .set({ status: 'rejected', decidedBy: actor.userId, decidedAt: new Date() })
      .where(and(eq(aiRequest.connectionId, id), eq(aiRequest.status, 'pending')));
    await audit(tx, actor, { action: 'ai.disconnect', subjectId: id });
  });
}

/** Finds the connection for a token. Empty for anything unknown, disconnected, blocked, or while the feature is off. */
export async function openConnection(db: Queryable, token: string): Promise<Connection | null> {
  const [found] = await db
    .select({ connection: aiConnection, timezone: authUser.timezone })
    .from(aiConnection)
    .innerJoin(authUser, eq(authUser.id, aiConnection.userId))
    .where(
      and(eq(aiConnection.tokenHash, hashToken(token)), isNull(aiConnection.revokedAt), isNull(authUser.blockedAt))
    );
  if (!found) return null;
  try {
    await requireFeature(db, 'ai');
  } catch {
    return null;
  }
  await db
    .update(aiConnection)
    .set({ lastUsedAt: new Date() })
    .where(
      and(
        eq(aiConnection.id, found.connection.id),
        sql`(${aiConnection.lastUsedAt} is null or ${aiConnection.lastUsedAt} < now() - interval '1 minute')`
      )
    );
  const { id, userId, name, access, spaceIds } = found.connection;
  return { id, userId, name, access, spaceIds, timezone: found.timezone };
}

export const actorOf = (connection: Connection): Actor => ({
  userId: connection.userId,
  via: 'ai',
  spaces: connection.spaceIds,
});

// Requests

/** Fills in what an assistant left out of a change. */
function merge(before: CurrentEntry, changes: Partial<NewEntry>): NewEntry {
  const { type, accountId, amount, date, description, category, toAccountId, tags } = { ...before, ...changes };
  const plain = { type, accountId, amount, date, description, ...(tags && { tags }) };
  return type === 'transfer' ? { ...plain, toAccountId } : { ...plain, category };
}

function isSame(a: Partial<NewEntry> | null, b: Partial<NewEntry> | null): boolean {
  // Requests from before there were tags know nothing about them. And a tag keeps the spelling it had first.
  const hasTags = a?.tags !== undefined && b?.tags !== undefined;
  const sorted = (value: Partial<NewEntry> | null) => {
    const { tags, ...rest } = value ?? {};
    const names = hasTags && tags ? cleaned(tags).map(name => name.toLowerCase()) : [];
    return JSON.stringify([names.sort(), Object.entries(rest).sort(([x], [y]) => x.localeCompare(y))]);
  };
  return sorted(a) === sorted(b);
}

/** Dates as people write them, because these texts are shown in the app. */
const shown = (day: Day) =>
  new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

const KINDS = { expense: 'Spent', income: 'Received', transfer: 'Moved' };

/** Works out where an action takes place and how to show it. Only facts from the database, no words of the assistant. */
async function describe(tx: Transaction, actor: Actor, action: AiAction) {
  const names = new Map<string, { name: string; spaceId: string }>();
  const load = async (ids: (string | undefined)[]) => {
    const wanted = ids.flatMap(id => id ?? []);
    if (wanted.length === 0) return;
    const rows = await tx.select().from(ledgerAccount).where(inArray(ledgerAccount.id, wanted));
    // Requests show amounts in rupees, so a foreign amount would be approved as something it is not.
    if (rows.some(row => row.currency !== RUPEE)) {
      throw new CoreError('forbidden', 'Accounts in other currencies can only be changed in the app.');
    }
    rows.forEach(row => names.set(row.id, row));
  };
  const nameOf = (id: string | undefined) => names.get(id ?? '')?.name ?? 'Unknown';
  const where = (entry: NewEntry) =>
    entry.type === 'transfer'
      ? `${nameOf(entry.accountId)} to ${nameOf(entry.toAccountId)}`
      : `${entry.category ?? 'No category'}, ${nameOf(entry.accountId)}`;
  const line = (entry: NewEntry): AiChange => ({
    label: `${entry.description}, ${shown(entry.date)}, ${where(entry)}`,
    after: { amount: entry.type === 'expense' ? -entry.amount : entry.amount },
  });
  const spaceOf = (accountId: string) => {
    const found = names.get(accountId);
    if (!found) throw new CoreError('missing', 'Account not found.');
    return found.spaceId;
  };

  switch (action.kind) {
    case 'add': {
      const { entries } = action;
      await load(entries.flatMap(entry => [entry.accountId, entry.toAccountId]));
      const spaces = new Set(entries.map(entry => spaceOf(entry.accountId)));
      if (spaces.size !== 1) throw new CoreError('invalid', 'Add transactions of one space at a time.');
      const title = entries.length === 1 ? `Add ${entries[0]!.description}` : `Add ${entries.length} transactions`;
      return { spaceId: [...spaces][0]!, title, changes: entries.map(line), before: null };
    }
    case 'edit': {
      const before = await getEntry(tx, actor, action.id);
      if (before.parts) {
        throw new CoreError('forbidden', 'This is divided over several categories. It can only be changed in the app.');
      }
      const after = merge(before, action.changes);
      await load([before.accountId, before.toAccountId, after.accountId, after.toAccountId]);
      const changes: AiChange[] = [];
      const text = (label: string, old: string, next: string) => {
        if (old !== next) changes.push({ label, before: { text: old }, after: { text: next } });
      };
      text('Name', before.description, after.description);
      text('Kind', KINDS[before.type], KINDS[after.type]);
      text('Date', shown(before.date), shown(after.date));
      if (before.amount !== after.amount) {
        changes.push({ label: 'Amount', before: { amount: before.amount }, after: { amount: after.amount } });
      }
      text('Account', nameOf(before.accountId), nameOf(after.accountId));
      const target = (entry: NewEntry) =>
        entry.type === 'transfer' ? nameOf(entry.toAccountId) : (entry.category ?? 'None');
      text('Category or receiving account', target(before), target(after));
      text('Tags', before.tags?.join(', ') || 'None', cleaned(after.tags ?? []).join(', ') || 'None');
      if (changes.length === 0) throw new CoreError('invalid', 'This changes nothing.');
      return { spaceId: before.spaceId, title: `Change ${before.description}, ${shown(before.date)}`, changes, before };
    }
    case 'delete': {
      const before = await getEntry(tx, actor, action.id);
      await load([before.accountId, before.toAccountId]);
      const { after, label } = line(before);
      return {
        spaceId: before.spaceId,
        title: `Delete ${before.description}`,
        changes: [{ label, before: after }],
        before,
      };
    }
    case 'add_bill': {
      const { bill: input } = action;
      await load([input.accountId, input.toAccountId]);
      const target = input.toAccountId ? `to ${nameOf(input.toAccountId)}` : (input.category ?? 'No category');
      const changes: AiChange[] = [
        { label: 'Usual amount', after: { amount: input.amount } },
        { label: 'Repeats', after: { text: input.frequency.replace('_', ' ') } },
        { label: 'Next payment', after: { text: shown(input.nextDue) } },
        { label: 'Paid from', after: { text: `${nameOf(input.accountId)}, ${target}` } },
      ];
      return { spaceId: spaceOf(input.accountId), title: `Add payment ${input.name}`, changes, before: null };
    }
    case 'pay_bill': {
      const { payment } = action;
      const [found] = await tx.select().from(bill).where(eq(bill.id, action.id));
      if (!found) throw new CoreError('missing', 'Bill not found.');
      await requireRole(tx, actor, found.spaceId, 'viewer').catch(() => {
        throw new CoreError('missing', 'Bill not found.');
      });
      await load([payment.accountId]);
      const changes: AiChange[] = [
        { label: 'Amount', after: { amount: payment.amount } },
        { label: 'For', after: { text: shown(payment.dueDate) } },
        { label: 'Paid on', after: { text: `${shown(payment.date)} from ${nameOf(payment.accountId)}` } },
      ];
      return { spaceId: found.spaceId, title: `Mark ${found.name} as paid`, changes, before: null };
    }
    case 'add_dashboard': {
      const { name, cards } = action.dashboard;
      const changes = cards.map(cardChange);
      return { spaceId: await dashboardSpace(tx, actor), title: `Add dashboard ${name}`, changes, before: null };
    }
    case 'add_card': {
      const { name } = await getDashboard(tx, actor, action.id);
      const title = `Add a card to ${name}`;
      return { spaceId: await dashboardSpace(tx, actor), title, changes: [cardChange(action.card)], before: null };
    }
  }
}

const SHOWS = { spent: 'spent', received: 'received', kept: 'kept', count: 'payments', average: 'average payment' };
const cardChange = ({ title, source, measure, group, look, text }: DashboardCard): AiChange => {
  if (source === 'text') return { label: title || 'Note', after: { text } };
  const what = source === 'net_worth' ? 'net worth' : `${SHOWS[measure]}${group === 'none' ? '' : ` by ${group}`}`;
  return { label: title || 'Dashboard card', after: { text: `${what}, as ${look}` } };
};

/** Carries out an action with the permissions of the person the assistant works for. */
async function perform(
  tx: Transaction,
  actor: Actor,
  action: AiAction,
  before: Partial<NewEntry> | null
): Promise<string[]> {
  const requireUnchanged = async (id: string) => {
    const current = await getEntry(tx, actor, id);
    if (!isSame(current, before))
      throw new CoreError('conflict', 'This transaction was changed in the meantime. Turn the request down.');
    return current;
  };
  switch (action.kind) {
    case 'add': {
      const ids: string[] = [];
      for (const entry of action.entries) ids.push(await writeEntry(tx, actor, entry));
      return ids;
    }
    case 'edit':
      await updateEntry(tx, actor, action.id, merge(await requireUnchanged(action.id), action.changes));
      return [action.id];
    case 'delete':
      await requireUnchanged(action.id);
      await setDeleted(tx, actor, action.id, true);
      return [action.id];
    case 'add_bill':
      return [await createBill(tx, actor, action.bill)];
    case 'pay_bill':
      await payBill(tx, actor, action.id, action.payment);
      return [action.id];
    case 'add_dashboard':
      return [(await createDashboard(tx, actor, action.dashboard)).id];
    case 'add_card':
      await addCard(tx, actor, action.id, action.card);
      return [action.id];
  }
}

/** Why an action has to wait. Empty when it is small, reversible, private, and allowed for this connection. */
async function reasonToWait(
  tx: Transaction,
  connection: Connection,
  action: AiAction,
  spaceId: string
): Promise<string | null> {
  if (connection.access !== 'mixed') return 'This assistant asks before every change.';
  const [found] = await tx.select({ kind: space.kind }).from(space).where(eq(space.id, spaceId));
  if (found?.kind !== 'private') return 'Changes in a shared space always wait.';
  if (action.kind === 'edit') {
    const small = Object.keys(action.changes).every(key => ['category', 'description', 'tags'].includes(key));
    return small ? null : 'Changes to an amount, date or account always wait.';
  }
  // These change no money, and can be taken back.
  if (action.kind === 'add_dashboard' || action.kind === 'add_card') return tooMany(tx, connection);
  if (action.kind !== 'add')
    return action.kind === 'delete' ? 'Deleting always waits.' : 'Changes to bills always wait.';
  if (action.entries.length > 1) return 'Several transactions at once always wait.';

  const entry = action.entries[0]!;
  const signed = entry.type === 'income' ? entry.amount : -entry.amount;
  const [twin] = await tx
    .select({ id: ledgerTransaction.id })
    .from(ledgerTransaction)
    .innerJoin(posting, eq(posting.transactionId, ledgerTransaction.id))
    .where(
      and(
        eq(posting.accountId, entry.accountId),
        eq(posting.amount, signed),
        eq(ledgerTransaction.date, entry.date),
        isNull(ledgerTransaction.voidedAt)
      )
    )
    .limit(1);
  if (twin) return 'There is already a transaction with this amount on that day.';
  return tooMany(tx, connection);
}

async function tooMany(tx: Transaction, connection: Connection): Promise<string | null> {
  const lately = and(
    eq(aiRequest.connectionId, connection.id),
    inArray(aiRequest.status, ['done', 'undone']),
    gt(aiRequest.createdAt, sql`now() - interval '1 hour'`)
  );
  if ((await tx.$count(aiRequest, lately)) >= DIRECT_PER_HOUR)
    return 'This assistant made many changes in the last hour.';
  return null;
}

class DryRun extends Error {}

export interface RequestOutcome {
  status: 'done' | 'waiting';
  requestId: string;
  title: string;
  note: string | null;
}

/** The only way for an assistant to change anything. Small things happen, the rest waits for a person. */
export async function requestAction(
  db: Database,
  connection: Connection,
  action: AiAction,
  reason: string | null
): Promise<RequestOutcome> {
  if (connection.access === 'read') throw new CoreError('forbidden', 'This connection may only read.');
  const actor = actorOf(connection);
  return db.transaction(async tx => {
    // One at a time per connection, so the hourly limit holds when many arrive together.
    await tx.select({ id: aiConnection.id }).from(aiConnection).where(eq(aiConnection.id, connection.id)).for('update');
    const { spaceId, title, changes, before } = await describe(tx, actor, action);
    await requireRole(tx, actor, spaceId, 'editor');
    const note = await reasonToWait(tx, connection, action, spaceId);
    const values = {
      connectionId: connection.id,
      spaceId,
      action,
      before: before as Record<string, unknown> | null,
      title,
      changes,
      note,
      reason,
    };

    if (note === null) {
      const resultIds = await perform(tx, actor, action, before);
      const [saved] = await tx
        .insert(aiRequest)
        .values({ ...values, status: 'done', resultIds })
        .returning({ id: aiRequest.id });
      return { status: 'done', requestId: saved!.id, title, note };
    }

    const waiting = and(eq(aiRequest.connectionId, connection.id), eq(aiRequest.status, 'pending'));
    if ((await tx.$count(aiRequest, waiting)) >= MAX_WAITING) {
      throw new CoreError('invalid', 'Too many requests are waiting already. Ask the person to check them first.');
    }
    // Tried and taken back, so the assistant hears about mistakes now and not after someone approves.
    try {
      await tx.transaction(async trial => {
        await perform(trial, actor, action, before);
        throw new DryRun();
      });
    } catch (error) {
      if (!(error instanceof DryRun)) throw error;
    }
    const [saved] = await tx
      .insert(aiRequest)
      .values({ ...values, status: 'pending' })
      .returning({ id: aiRequest.id });
    await announce(tx, connection);
    return { status: 'waiting', requestId: saved!.id, title, note };
  });
}

/** One unread message is enough, however many requests are waiting. */
async function announce(tx: Transaction, connection: Connection): Promise<void> {
  const unread = and(
    eq(notification.userId, connection.userId),
    eq(notification.category, 'approvals'),
    isNull(notification.readAt)
  );
  if ((await tx.$count(notification, unread)) > 0) return;
  await notify(tx, [connection.userId], {
    category: 'approvals',
    title: `${connection.name} is waiting for your approval`,
    link: '/assistants',
  });
}

/** Finds a request the person may decide about, and locks it. */
async function lockRequest(tx: Transaction, actor: Actor, id: string) {
  refuseAi(actor);
  const missing = () => new CoreError('missing', 'Request not found.');
  const [found] = await tx.select().from(aiRequest).where(eq(aiRequest.id, id)).for('update');
  if (!found) throw missing();
  await requireRole(tx, actor, found.spaceId, 'viewer').catch(() => {
    throw missing();
  });
  await requireRole(tx, actor, found.spaceId, 'editor');
  const [connection] = await tx.select().from(aiConnection).where(eq(aiConnection.id, found.connectionId));
  // Still limited to the one space it is about, and to what that person may do there today.
  const assistant: Actor = { userId: connection!.userId, via: 'ai', spaces: [found.spaceId] };
  return { request: found, assistant };
}

export async function decide(db: Database, actor: Actor, id: string, approve: boolean): Promise<void> {
  await db.transaction(async tx => {
    const { request, assistant } = await lockRequest(tx, actor, id);
    if (request.status !== 'pending') throw new CoreError('conflict', 'This was already decided.');
    const resultIds = approve ? await perform(tx, assistant, request.action, request.before) : [];
    await tx
      .update(aiRequest)
      .set({ status: approve ? 'approved' : 'rejected', resultIds, decidedBy: actor.userId, decidedAt: new Date() })
      .where(eq(aiRequest.id, id));
    await audit(tx, actor, { action: approve ? 'ai.approve' : 'ai.reject', spaceId: request.spaceId, subjectId: id });
  });
}

/** Takes back something an assistant did, whether directly or after approval. */
export async function undoRequest(db: Database, actor: Actor, id: string): Promise<void> {
  await db.transaction(async tx => {
    const { request } = await lockRequest(tx, actor, id);
    if (request.status !== 'done' && request.status !== 'approved') {
      throw new CoreError('conflict', 'There is nothing to undo.');
    }
    const { action, resultIds } = request;
    const before = request.before as CurrentEntry | null;
    switch (action.kind) {
      case 'add':
        for (const transactionId of resultIds) await setDeleted(tx, actor, transactionId, true);
        break;
      case 'edit': {
        const current = await getEntry(tx, actor, action.id);
        const after = { ...merge(before!, action.changes), id: action.id, spaceId: request.spaceId };
        if (!isSame(current, after))
          throw new CoreError('conflict', 'This transaction was changed again since then. Change it by hand.');
        await updateEntry(tx, actor, action.id, merge(before!, {}));
        break;
      }
      case 'delete':
        await setDeleted(tx, actor, action.id, false);
        break;
      case 'add_bill':
        await setBillRemoved(tx, actor, resultIds[0]!, true);
        break;
      case 'pay_bill':
        await undoPayment(tx, actor, action.id, action.payment.dueDate);
        break;
      case 'add_dashboard':
        await removeDashboard(tx, actor, resultIds[0]!);
        break;
      case 'add_card':
        await removeCard(tx, actor, action.id, action.card.id);
        break;
    }
    await tx
      .update(aiRequest)
      .set({ status: 'undone', decidedBy: actor.userId, decidedAt: new Date() })
      .where(eq(aiRequest.id, id));
    await audit(tx, actor, { action: 'ai.undo', spaceId: request.spaceId, subjectId: id });
  });
}

const requester = alias(authUser, 'requester');

/** Waiting requests first, then the latest others. Covers every space the person can see. */
export async function listRequests(db: Queryable, actor: Actor, onlyConnection?: string): Promise<AiRequest[]> {
  const spaceIds = (await listSpaces(db, actor)).map(item => item.id);
  const rows = await db
    .select({
      request: aiRequest,
      connection: aiConnection.name,
      requestedBy: requester.name,
      spaceName: space.name,
      role: spaceMember.role,
    })
    .from(aiRequest)
    .innerJoin(aiConnection, eq(aiConnection.id, aiRequest.connectionId))
    .innerJoin(requester, eq(requester.id, aiConnection.userId))
    .innerJoin(space, eq(space.id, aiRequest.spaceId))
    .innerJoin(spaceMember, and(eq(spaceMember.spaceId, aiRequest.spaceId), eq(spaceMember.userId, actor.userId)))
    .where(
      and(
        inArray(aiRequest.spaceId, spaceIds),
        onlyConnection ? eq(aiRequest.connectionId, onlyConnection) : undefined,
        or(eq(aiRequest.status, 'pending'), gt(aiRequest.createdAt, sql`now() - interval '30 days'`))
      )
    )
    .orderBy(sql`${aiRequest.status} = 'pending' desc`, desc(aiRequest.createdAt), desc(aiRequest.id))
    .limit(100);
  return rows.map(({ request, role, ...names }) => {
    const mayDecide = actor.via === 'app' && role !== 'viewer';
    return {
      ...names,
      id: request.id,
      title: request.title,
      changes: request.changes,
      note: request.note,
      reason: request.reason,
      status: request.status,
      createdAt: request.createdAt.toISOString(),
      canDecide: mayDecide && request.status === 'pending',
      canUndo: mayDecide && (request.status === 'done' || request.status === 'approved'),
    };
  });
}

export async function countWaiting(db: Queryable, actor: Actor): Promise<number> {
  const editable = (await listSpaces(db, actor)).filter(item => item.role !== 'viewer').map(item => item.id);
  const [found] = await db
    .select({ waiting: count() })
    .from(aiRequest)
    .where(and(inArray(aiRequest.spaceId, editable), eq(aiRequest.status, 'pending')));
  return found!.waiting;
}
