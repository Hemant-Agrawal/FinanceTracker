import type { Day, Milestone, Paise, SpaceFilter } from '@richebutler/contract';
import { and, asc, eq, gte, inArray, isNotNull, isNull, lte, sql } from 'drizzle-orm';
import type { Actor } from '@/core/actor';
import { isLoan } from '@/core/asset-kinds';
import { CoreError } from '@/core/errors';
import { readFeatures } from '@/core/features';
import { worthOn } from '@/core/net-worth-history';
import { cardGoalsReached } from '@/core/rewards';
import { addDays, addMonths, daysBetween, endOfMonth } from '@/core/schedule';
import { visibleSpaces } from '@/core/spaces';
import type { Queryable } from '@/db/client';
import {
  asset,
  assetValue,
  goal,
  goalAccount,
  goalEntry,
  ledgerAccount,
  ledgerTransaction,
  loanPayment,
  posting,
} from '@/db/schema';

const LAKH = 1_00_000_00;
/** Round sums worth a small celebration. Ten lakh is a million. */
const LEVELS: Paise[] = [1, 5, 10, 25, 50, 100, 200, 500, 1000, 2000, 5000, 10_000].map(lakh => lakh * LAKH);
/** Months to look back for a level that was reached before. */
const LOOK_BACK = 60;
const MOST_DAYS = 45;

interface MilestoneQuery {
  space: SpaceFilter;
  from: Day;
  to: Day;
  today: Day;
}

/** The highest level that a day reaches for the first time. */
export function levelsPassed(before: Paise[], days: { date: Day; net: Paise }[]): { date: Day; amount: Paise }[] {
  // Without a past there is nothing to compare with, and the first balances someone types are no achievement.
  if (!before.some(net => net !== 0)) return [];
  let highest = Math.max(...before);
  const passed: { date: Day; amount: Paise }[] = [];
  for (const { date, net } of days) {
    const amount = LEVELS.findLast(level => level > highest && net >= level);
    if (amount) passed.push({ date, amount });
    highest = Math.max(highest, net);
  }
  return passed;
}

async function worthLevels(db: Queryable, actor: Actor, { space, from, to, today }: MilestoneQuery) {
  const last = to < today ? to : today;
  if (from > last) return [];
  const first = `${from.slice(0, 7)}-01`;
  const months = Array.from({ length: LOOK_BACK }, (_, index) => endOfMonth(addMonths(first, index - LOOK_BACK)));
  const past = [...new Set([...months, addDays(from, -1)])].filter(day => day < from);
  const days = Array.from({ length: daysBetween(from, last) + 1 }, (_, index) => addDays(from, index));
  const points = await worthOn(db, actor, space, [...past, ...days], today);
  const net = points.map(point => ({ date: point.date, net: point.owned - point.owed }));
  // In the first month, people are still typing in what they have.
  if (net.slice(0, months.length).every(point => point.net === 0)) return [];
  return levelsPassed(
    net.slice(0, past.length).map(point => point.net),
    net.slice(past.length)
  );
}

/** What was achieved in a time, the earliest first. Everything is worked out from what is there, so nothing is kept. */
export async function listMilestones(db: Queryable, actor: Actor, query: MilestoneQuery): Promise<Milestone[]> {
  const { space, from, to, today } = query;
  if (to < from || daysBetween(from, to) > MOST_DAYS) throw new CoreError('invalid', 'Choose up to 45 days.');
  const spaceIds = await visibleSpaces(db, actor, space);
  const features = await readFeatures(db);
  const found: Milestone[] = [];
  const last = to < today ? to : today;
  if (spaceIds.length === 0 || from > last) return found;

  if (features.investments) {
    const firstDay = db
      .select({ accountId: assetValue.accountId, date: sql<Day>`min(${assetValue.date})::text`.as('first_day') })
      .from(assetValue)
      .groupBy(assetValue.accountId)
      .as('first_day_of');
    const assets = await db
      .select({ kind: asset.kind, name: ledgerAccount.name, closedOn: asset.closedOn, since: firstDay.date })
      .from(asset)
      .innerJoin(ledgerAccount, eq(ledgerAccount.id, asset.accountId))
      .innerJoin(firstDay, eq(firstDay.accountId, asset.accountId))
      .where(inArray(ledgerAccount.spaceId, spaceIds));
    const isIn = (date: Day | null): date is Day => date !== null && date >= from && date <= last;
    for (const { kind, name, closedOn, since } of assets) {
      if (isIn(since) && kind === 'property') found.push({ kind: 'home', date: since, name, amount: null });
      if (isIn(since) && kind === 'vehicle') found.push({ kind: 'vehicle', date: since, name, amount: null });
      if (isIn(closedOn) && isLoan(kind)) found.push({ kind: 'loan', date: closedOn, name, amount: null });
    }
    const prepaid = await db
      .select({ date: ledgerTransaction.date, name: ledgerAccount.name, amount: posting.amount })
      .from(loanPayment)
      .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, loanPayment.transactionId))
      .innerJoin(ledgerAccount, eq(ledgerAccount.id, loanPayment.accountId))
      .innerJoin(posting, and(eq(posting.transactionId, ledgerTransaction.id), eq(posting.position, 0)))
      .where(
        and(
          eq(loanPayment.kind, 'prepayment'),
          inArray(ledgerTransaction.spaceId, spaceIds),
          isNull(ledgerTransaction.voidedAt),
          gte(ledgerTransaction.date, from),
          lte(ledgerTransaction.date, last)
        )
      );
    for (const { date, name, amount } of prepaid) {
      found.push({ kind: 'prepayment', date, name, amount: Math.abs(amount) });
    }
  }
  if (features.goals) found.push(...(await goalsReached(db, spaceIds, from, last)));
  if (features.rewards) {
    for (const { card, label, kind, date } of await cardGoalsReached(db, actor, space, from, last)) {
      const kinds = { fee: 'card_fee', lounge: 'lounge', bonus: 'card_goal', other: 'card_goal' } as const;
      found.push({ kind: kinds[kind], date, name: card, detail: label, amount: null });
    }
  }
  for (const { date, amount } of await worthLevels(db, actor, query)) {
    found.push({ kind: 'worth', date, name: '', amount });
  }
  return found.sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
}

/** On the day the money was there, or for goals that follow an account, when someone said it is done. */
async function goalsReached(db: Queryable, spaceIds: string[], from: Day, to: Day): Promise<Milestone[]> {
  const goals = await db.select().from(goal).where(inArray(goal.spaceId, spaceIds));
  const linked = new Set(
    (await db.select({ id: goalAccount.goalId }).from(goalAccount).where(isNotNull(goalAccount.goalId))).map(
      row => row.id
    )
  );
  const ids = goals.map(item => item.id);
  const entries =
    ids.length === 0
      ? []
      : await db.select().from(goalEntry).where(inArray(goalEntry.goalId, ids)).orderBy(asc(goalEntry.date));
  return goals.flatMap((item): Milestone[] => {
    let saved = 0;
    const reached = linked.has(item.id)
      ? undefined
      : entries.find(entry => entry.goalId === item.id && (saved += entry.amount) >= item.target)?.date;
    const date = reached ?? item.finishedAt?.toISOString().slice(0, 10);
    return date && date >= from && date <= to ? [{ kind: 'goal', date, name: item.name, amount: item.target }] : [];
  });
}
