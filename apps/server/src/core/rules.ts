import type { Rule, SpaceFilter } from '@richebutler/contract';
import { and, asc, eq, inArray, isNull, notExists, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { CoreError } from '@/core/errors';
import { ilikeText } from '@/core/ledger';
import { requireRole, visibleSpaces } from '@/core/spaces';
import type { Database, Queryable, Transaction } from '@/db/client';
import { ledgerAccount, ledgerTransaction, posting, rule, splitLink } from '@/db/schema';
import { pictureOf } from '@/core/picture';

const MAX_RULES = 500;

export interface RuleInput {
  spaceId: string;
  kind: 'expense' | 'income';
  text: string;
  category: string;
  rename: string | null;
}

export async function listRules(db: Queryable, actor: Actor, filter: SpaceFilter): Promise<Rule[]> {
  const spaceIds = await visibleSpaces(db, actor, filter);
  const rows = await db
    .select({ rule, category: ledgerAccount.name, kind: ledgerAccount.kind })
    .from(rule)
    .innerJoin(ledgerAccount, eq(ledgerAccount.id, rule.categoryId))
    .where(and(inArray(rule.spaceId, spaceIds), isNull(ledgerAccount.hiddenAt)))
    .orderBy(asc(sql`lower(${rule.text})`), asc(rule.id));
  return rows.map(({ rule: row, category, kind }) => ({
    id: row.id,
    spaceId: row.spaceId,
    kind: kind as Rule['kind'],
    text: row.text,
    category,
    rename: row.rename,
  }));
}

const plain = (text: string) => text.toLowerCase().replace(/\s+/g, ' ').trim();

/** The rule with the longest text fits best: "amazon prime" is more exact than "amazon". */
export function matchRule(rules: Rule[], kind: Rule['kind'], ...texts: string[]): Rule | null {
  const where = texts.map(plain);
  return rules
    .filter(item => item.kind === kind && where.some(text => text.includes(plain(item.text))))
    .reduce<Rule | null>((best, item) => (!best || item.text.length > best.text.length ? item : best), null);
}

async function resolve(tx: Transaction, actor: Actor, { spaceId, kind, category, text, rename }: RuleInput) {
  refuseAi(actor);
  const space = await requireRole(tx, actor, spaceId, 'editor');
  if (space.kind === 'group') throw new CoreError('invalid', 'A group has no categories, so it has no rules.');
  if (plain(text).length < 2) throw new CoreError('invalid', 'Use at least two letters, or it fits everything.');
  const [found] = await tx
    .select({ id: ledgerAccount.id })
    .from(ledgerAccount)
    .where(
      and(
        eq(ledgerAccount.spaceId, spaceId),
        eq(ledgerAccount.kind, kind),
        eq(ledgerAccount.name, category),
        isNull(ledgerAccount.hiddenAt)
      )
    );
  if (!found) throw new CoreError('invalid', 'Choose a category from the list.');
  return { spaceId, text: text.trim(), categoryId: found.id, rename: rename?.trim() || null };
}

/** Saves a rule. One for the same words and kind is replaced, because only one of them could ever win. */
export async function saveRule(tx: Transaction, actor: Actor, input: RuleInput): Promise<string> {
  const values = await resolve(tx, actor, input);
  const all = await listRules(tx, actor, input.spaceId);
  const same = all.find(item => item.kind === input.kind && plain(item.text) === plain(input.text));
  const before = same ? await pictureOf(tx, 'rule', input.spaceId, same.id) : null;
  if (same) await tx.update(rule).set(values).where(eq(rule.id, same.id));
  else if (all.length >= MAX_RULES) throw new CoreError('invalid', 'There are too many rules. Delete some first.');
  const [saved] = same ? [same] : await tx.insert(rule).values(values).returning({ id: rule.id });
  await audit(tx, actor, { action: 'rule.save', spaceId: input.spaceId, subjectId: saved!.id, before });
  return saved!.id;
}

export const addRule = (db: Database, actor: Actor, input: RuleInput): Promise<{ id: string }> =>
  db.transaction(async tx => ({ id: await saveRule(tx, actor, input) }));

async function ownRule(tx: Transaction, actor: Actor, id: string): Promise<Rule> {
  refuseAi(actor);
  const missing = () => new CoreError('missing', 'Rule not found.');
  const [found] = await tx.select().from(rule).where(eq(rule.id, id));
  if (!found) throw missing();
  await requireRole(tx, actor, found.spaceId, 'viewer').catch(() => {
    throw missing();
  });
  await requireRole(tx, actor, found.spaceId, 'editor');
  const listed = (await listRules(tx, actor, found.spaceId)).find(item => item.id === id);
  if (!listed) throw new CoreError('conflict', 'The category of this rule is hidden. Show it again first.');
  return listed;
}

export async function removeRule(db: Database, actor: Actor, id: string): Promise<void> {
  await db.transaction(async tx => {
    refuseAi(actor);
    const [found] = await tx.select({ spaceId: rule.spaceId }).from(rule).where(eq(rule.id, id));
    if (!found) throw new CoreError('missing', 'Rule not found.');
    await requireRole(tx, actor, found.spaceId, 'editor').catch(error => {
      throw (error as CoreError).kind === 'missing' ? new CoreError('missing', 'Rule not found.') : error;
    });
    const before = await pictureOf(tx, 'rule', found.spaceId, id);
    await tx.delete(rule).where(eq(rule.id, id));
    await audit(tx, actor, { action: 'rule.remove', spaceId: found.spaceId, subjectId: id, before });
  });
}

/** Applies a rule to what is already there, or only counts. Divided, shared and moved ones are left alone. */
export async function applyRule(db: Database, actor: Actor, id: string, isTrial: boolean): Promise<{ count: number }> {
  return db.transaction(async tx => {
    const own = await ownRule(tx, actor, id);
    const [values] = await tx.select().from(rule).where(eq(rule.id, id));
    const side = alias(posting, 'side');
    const matches = await tx
      .select({ id: ledgerTransaction.id, bankText: ledgerTransaction.bankText, name: ledgerTransaction.description })
      .from(ledgerTransaction)
      .innerJoin(side, and(eq(side.transactionId, ledgerTransaction.id), eq(side.position, 1)))
      .where(
        and(
          eq(ledgerTransaction.spaceId, own.spaceId),
          eq(ledgerTransaction.type, own.kind),
          isNull(ledgerTransaction.voidedAt),
          isNull(ledgerTransaction.moveId),
          isNull(ledgerTransaction.refundOf),
          or(ilikeText(ledgerTransaction.description, own.text), ilikeText(ledgerTransaction.bankText, own.text)),
          or(
            sql`${side.accountId} <> ${values!.categoryId}`,
            values!.rename ? sql`${ledgerTransaction.description} <> ${values!.rename}` : undefined
          ),
          notExists(
            tx
              .select({ one: sql`1` })
              .from(posting)
              .where(and(eq(posting.transactionId, ledgerTransaction.id), eq(posting.position, 2)))
          ),
          notExists(
            tx
              .select({ one: sql`1` })
              .from(splitLink)
              .where(eq(splitLink.transactionId, ledgerTransaction.id))
          )
        )
      );
    // A more exact rule keeps what is its own.
    const rules = await listRules(tx, actor, own.spaceId);
    const ids = matches
      .filter(row => matchRule(rules, own.kind, row.name, row.bankText ?? '')?.id === id)
      .map(row => row.id);
    if (isTrial || ids.length === 0) return { count: ids.length };
    await tx
      .update(posting)
      .set({ accountId: values!.categoryId })
      .where(and(inArray(posting.transactionId, ids), eq(posting.position, 1)));
    await tx
      .update(ledgerTransaction)
      .set({ needsReview: false, ...(values!.rename && { description: values!.rename }) })
      .where(inArray(ledgerTransaction.id, ids));
    await audit(tx, actor, {
      action: 'rule.apply',
      spaceId: own.spaceId,
      subjectId: id,
      detail: { count: String(ids.length) },
    });
    return { count: ids.length };
  });
}
