import type {
  CardGoal,
  CardOverview,
  CardSpent,
  CardTerms,
  Day,
  Paise,
  RewardCard,
  RewardCycle,
  RewardEntry,
  RewardEntryInput,
  RewardOffer,
  RewardPlan,
  SpaceFilter,
  Transaction as TransactionRow,
} from '@richebutler/contract';
import { and, asc, desc, eq, gt, gte, inArray, isNull, lt, lte, ne, sql, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { RUPEE } from '@/core/currency';
import { CoreError } from '@/core/errors';
import { readFeatures, requireFeature } from '@/core/features';
import { cycleOf, earnedIn, pointsLeft, previousCycle, ruleFor, worthOf, type Spend } from '@/core/reward-math';
import { addDays, addMonths, endOfMonth } from '@/core/schedule';
import { canEdit, listSpaces, requireRole, visibleSpaces } from '@/core/spaces';
import { refuseFuture } from '@/core/day';
import type { Database, Queryable, Transaction } from '@/db/client';
import {
  cardGoal,
  cardTerms,
  ledgerAccount,
  ledgerTransaction,
  posting,
  rewardEntry,
  rewardPlan,
  rewardRule,
  rewardRuleCategory,
  splitEntry,
  splitLink,
} from '@/db/schema';
import { pictureOf } from '@/core/picture';

const CYCLES = 12;
const missing = () => new CoreError('missing', 'Card not found.');

/**
 * What was paid with each card. A payment for friends or a family is booked as moved money here, but the bank rewards all
 * of it, so it counts in full, with the category it has there.
 */
async function spendsOf(db: Queryable, accountIds: string[], from: Day, to: Day): Promise<Map<string, Spend[]>> {
  const spends = new Map<string, Spend[]>(accountIds.map(id => [id, []]));
  if (accountIds.length === 0) return spends;
  const other = alias(posting, 'other');
  const category = alias(ledgerAccount, 'category');
  const inTime = and(
    inArray(posting.accountId, accountIds),
    isNull(ledgerTransaction.voidedAt),
    gte(ledgerTransaction.date, from),
    lte(ledgerTransaction.date, to)
  );
  const shared = {
    id: ledgerTransaction.id,
    accountId: posting.accountId,
    date: ledgerTransaction.date,
    description: ledgerTransaction.description,
    bankText: ledgerTransaction.bankText,
  };
  const own = await db
    .select({ ...shared, category: category.name, amount: other.amount })
    .from(posting)
    .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, posting.transactionId))
    .innerJoin(other, and(eq(other.transactionId, ledgerTransaction.id), gt(other.position, 0)))
    .innerJoin(category, eq(category.id, other.accountId))
    .where(and(inTime, eq(ledgerTransaction.type, 'expense'), eq(posting.position, 0)))
    .orderBy(asc(ledgerTransaction.date), asc(ledgerTransaction.id));
  const split = await db
    .select({ ...shared, category: splitEntry.category, amount: posting.amount })
    .from(posting)
    .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, posting.transactionId))
    .innerJoin(splitLink, and(eq(splitLink.transactionId, ledgerTransaction.id), eq(splitLink.part, 'money')))
    .innerJoin(splitEntry, and(eq(splitEntry.id, splitLink.entryId), eq(splitEntry.kind, 'expense')))
    .where(and(inTime, eq(ledgerTransaction.type, 'transfer'), lt(posting.amount, 0)));
  const half = alias(ledgerTransaction, 'half');
  const family = await db
    .select({ ...shared, category: category.name, amount: posting.amount })
    .from(posting)
    .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, posting.transactionId))
    .innerJoin(
      half,
      and(eq(half.moveId, ledgerTransaction.moveId), ne(half.id, ledgerTransaction.id), eq(half.type, 'expense'))
    )
    .innerJoin(other, and(eq(other.transactionId, half.id), eq(other.position, 1)))
    .innerJoin(category, eq(category.id, other.accountId))
    .where(and(inTime, eq(ledgerTransaction.type, 'transfer'), lt(posting.amount, 0)));
  const rows = [...own, ...[...split, ...family].map(row => ({ ...row, amount: -row.amount }))];
  for (const { id, accountId, date, description, bankText, category: name, amount } of rows) {
    spends.get(accountId)!.push({ id, date, text: `${description} ${bankText ?? ''}`, category: name, amount });
  }
  return spends;
}

async function plansOf(db: Queryable, accountIds: string[]): Promise<Map<string, RewardPlan>> {
  if (accountIds.length === 0) return new Map();
  const plans = await db
    .select({ plan: rewardPlan, statementDay: cardTerms.statementDay })
    .from(rewardPlan)
    .leftJoin(cardTerms, eq(cardTerms.accountId, rewardPlan.accountId))
    .where(inArray(rewardPlan.accountId, accountIds));
  const rules = await db
    .select()
    .from(rewardRule)
    .where(inArray(rewardRule.accountId, accountIds))
    .orderBy(asc(rewardRule.position));
  const categories =
    rules.length === 0
      ? []
      : await db
          .select({ ruleId: rewardRuleCategory.ruleId, name: ledgerAccount.name })
          .from(rewardRuleCategory)
          .innerJoin(ledgerAccount, eq(ledgerAccount.id, rewardRuleCategory.categoryId))
          .where(
            inArray(
              rewardRuleCategory.ruleId,
              rules.map(rule => rule.id)
            )
          )
          .orderBy(asc(ledgerAccount.name));
  return new Map(
    plans.map(({ statementDay, plan: { accountId, kind, earn, per, cap, pointValue, validMonths } }) => [
      accountId,
      {
        kind,
        earn,
        per,
        statementDay,
        cap,
        pointValue,
        validMonths,
        rules: rules
          .filter(rule => rule.accountId === accountId)
          .map(rule => ({
            label: rule.label,
            categories: categories.filter(item => item.ruleId === rule.id).map(item => item.name),
            texts: rule.texts,
            earn: rule.earn,
            per: rule.per,
            cap: rule.cap,
            baseAfterCap: rule.baseAfterCap,
          })),
      },
    ])
  );
}

type EntryRow = typeof rewardEntry.$inferSelect;

const entriesOf = (db: Queryable, accountIds: string[]): Promise<EntryRow[]> | EntryRow[] =>
  accountIds.length === 0
    ? []
    : db
        .select()
        .from(rewardEntry)
        .where(inArray(rewardEntry.accountId, accountIds))
        .orderBy(desc(rewardEntry.date), desc(rewardEntry.id));

function describe(
  plan: RewardPlan,
  { from, to }: { from: Day; to: Day },
  spends: Spend[],
  entries: EntryRow[]
): RewardCycle {
  const { spent, earned, lost, parts } = earnedIn(
    plan,
    spends.filter(spend => spend.date >= from && spend.date <= to)
  );
  const received = entries.filter(entry => entry.kind === 'received' && entry.cycle === to);
  return {
    from,
    to,
    spent,
    earned,
    lost,
    parts,
    worth: worthOf(earned, plan),
    received: received.length === 0 ? null : received.reduce((sum, entry) => sum + entry.amount, 0),
  };
}

/** Credit cards in rupees that someone can see. */
async function cardsOf(db: Queryable, actor: Actor, filter: SpaceFilter) {
  const spaceIds = await visibleSpaces(db, actor, filter);
  return db
    .select({ id: ledgerAccount.id, name: ledgerAccount.name, spaceId: ledgerAccount.spaceId })
    .from(ledgerAccount)
    .where(
      and(
        inArray(ledgerAccount.spaceId, spaceIds),
        eq(ledgerAccount.kind, 'card'),
        eq(ledgerAccount.currency, RUPEE),
        isNull(ledgerAccount.hiddenAt)
      )
    )
    .orderBy(asc(ledgerAccount.name), asc(ledgerAccount.id));
}

export async function listRewards(db: Queryable, actor: Actor, filter: SpaceFilter, today: Day): Promise<RewardCard[]> {
  await requireFeature(db, 'rewards');
  const cards = await cardsOf(db, actor, filter);
  const spaces = new Map((await listSpaces(db, actor)).map(item => [item.id, item]));
  const plans = await plansOf(
    db,
    cards.map(card => card.id)
  );
  const ids = [...plans.keys()];
  // Long enough for this statement and the one before, whatever day they are made on.
  const spends = await spendsOf(db, ids, addMonths(today, -3), addMonths(today, 1));
  const entries = await entriesOf(db, ids);
  return cards.map((card): RewardCard => {
    const space = spaces.get(card.spaceId)!;
    const base = {
      accountId: card.id,
      account: card.name,
      spaceId: space.id,
      spaceName: space.name,
      canEdit: canEdit(space.role),
    };
    const plan = plans.get(card.id);
    if (!plan) return { ...base, plan: null, now: null, last: null, points: null };
    const own = entries.filter(entry => entry.accountId === card.id);
    const now = cycleOf(today, plan.statementDay);
    const paid = spends.get(card.id)!;
    return {
      ...base,
      plan,
      now: describe(plan, now, paid, own),
      last: describe(plan, previousCycle(now, plan.statementDay), paid, own),
      points: plan.kind === 'points' ? pointsOf(plan, own, today) : null,
    };
  });
}

function pointsOf(plan: RewardPlan, entries: EntryRow[], today: Day): RewardCard['points'] {
  const { left } = pointsLeft(entries, today);
  const balance = left.reduce((sum, lot) => sum + lot.amount, 0);
  const on = left[0]?.on;
  const amount = left.filter(lot => lot.on === on).reduce((sum, lot) => sum + lot.amount, 0);
  return { balance, worth: worthOf(balance, plan), next: on ? { amount, on } : null };
}

async function visiblePlan(db: Queryable, actor: Actor, accountId: string): Promise<RewardPlan> {
  await requireFeature(db, 'rewards');
  if (!(await cardsOf(db, actor, 'all')).some(card => card.id === accountId)) throw missing();
  const plan = (await plansOf(db, [accountId])).get(accountId);
  if (!plan) throw new CoreError('missing', 'This card has no reward rates yet.');
  return plan;
}

/** The last year of statements, newest first. Empty ones are left out. */
export async function listRewardCycles(
  db: Queryable,
  actor: Actor,
  accountId: string,
  today: Day
): Promise<RewardCycle[]> {
  const plan = await visiblePlan(db, actor, accountId);
  const cycles = [cycleOf(today, plan.statementDay)];
  while (cycles.length < CYCLES) cycles.push(previousCycle(cycles.at(-1)!, plan.statementDay));
  const spends = (await spendsOf(db, [accountId], cycles.at(-1)!.from, cycles[0]!.to)).get(accountId)!;
  const entries = await entriesOf(db, [accountId]);
  return cycles
    .map(cycle => describe(plan, cycle, spends, entries))
    .filter((cycle, index) => index === 0 || cycle.parts.length > 0 || cycle.received !== null);
}

export async function listRewardEntries(db: Queryable, actor: Actor, accountId: string): Promise<RewardEntry[]> {
  await visiblePlan(db, actor, accountId);
  return (await entriesOf(db, [accountId])).map(({ id, date, kind, amount, cycle, expiresOn }) => ({
    id,
    date,
    kind,
    amount,
    cycle,
    expiresOn,
  }));
}

/** Which card gives most for one payment, with what its caps still allow in this statement. Best first. */
export async function bestCards(
  db: Queryable,
  actor: Actor,
  query: { space: SpaceFilter; today: Day; category: string; text: string; amount: Paise }
): Promise<RewardOffer[]> {
  await requireFeature(db, 'rewards');
  const { space, today, category, text, amount } = query;
  const cards = await cardsOf(db, actor, space);
  const plans = await plansOf(
    db,
    cards.map(card => card.id)
  );
  const spends = await spendsOf(db, [...plans.keys()], addMonths(today, -2), addMonths(today, 1));
  const offers = cards.flatMap((card): RewardOffer[] => {
    const plan = plans.get(card.id);
    if (!plan) return [];
    const { from, to } = cycleOf(today, plan.statementDay);
    const paid = spends.get(card.id)!.filter(spend => spend.date >= from && spend.date <= to);
    const before = earnedIn(plan, paid);
    // The last of its day, so that what is already there uses the caps first.
    const spend = { date: to, text, category, amount };
    const earned = earnedIn(plan, [...paid, spend]).earned - before.earned;
    const label = earnedIn(plan, [spend]).parts[0]!.label;
    const cap = plan.rules.find(rule => rule.label === label)?.cap ?? null;
    const used = before.parts.find(part => part.label === label)?.earned ?? 0;
    const rooms = [cap === null ? null : cap - used, plan.cap === null ? null : plan.cap - before.earned].filter(
      room => room !== null
    );
    return [
      {
        accountId: card.id,
        account: card.name,
        kind: plan.kind,
        earned,
        worth: worthOf(earned, plan),
        label,
        left: rooms.length === 0 ? null : Math.max(0, Math.min(...rooms)),
      },
    ];
  });
  return offers.sort((a, b) => b.worth - a.worth || b.earned - a.earned || a.account.localeCompare(b.account));
}

/** Says on each payment by card what it gave. Limits count, so the other payments of the same statement are looked at too. */
export async function withRewards<T extends Pick<TransactionRow, 'id' | 'accountId' | 'date'>>(
  db: Queryable,
  rows: T[]
): Promise<(T & Pick<TransactionRow, 'reward'>)[]> {
  if (rows.length === 0 || !(await readFeatures(db)).rewards) return rows;
  const plans = await plansOf(db, [...new Set(rows.map(row => row.accountId))]);
  if (plans.size === 0) return rows;
  const cycles = rows.flatMap(row => {
    const plan = plans.get(row.accountId);
    return plan ? [cycleOf(row.date, plan.statementDay)] : [];
  });
  const from = cycles.reduce((first, cycle) => (cycle.from < first ? cycle.from : first), cycles[0]!.from);
  const to = cycles.reduce((last, cycle) => (cycle.to > last ? cycle.to : last), cycles[0]!.to);
  const spends = await spendsOf(db, [...plans.keys()], from, to);
  const given = new Map<string, number>();
  for (const [accountId, plan] of plans) {
    for (const { spend, earned } of eachReward(plan, spends.get(accountId)!)) {
      given.set(spend.id!, (given.get(spend.id!) ?? 0) + earned);
    }
  }
  return rows.map(row => {
    const plan = plans.get(row.accountId);
    const amount = given.get(row.id);
    return plan && amount !== undefined
      ? { ...row, reward: { kind: plan.kind, amount, worth: worthOf(amount, plan) } }
      : row;
  });
}

/** Limits start again with each statement, so each is worked out by itself. */
function eachReward(plan: RewardPlan, spends: Spend[]) {
  const cycles = Map.groupBy(spends, spend => cycleOf(spend.date, plan.statementDay).to);
  return [...cycles.values()].flatMap(cycle => earnedIn(plan, cycle).each);
}

const NO_TERMS: CardTerms = { statementDay: null, annualFee: 0, feeDate: null, skipsUnrewarded: true, goals: [] };

async function termsOf(db: Queryable, accountId: string): Promise<CardTerms> {
  const [found] = await db.select().from(cardTerms).where(eq(cardTerms.accountId, accountId));
  if (!found) return NO_TERMS;
  const goals = await db
    .select()
    .from(cardGoal)
    .where(eq(cardGoal.accountId, accountId))
    .orderBy(asc(cardGoal.position));
  const { statementDay, annualFee, feeDate, skipsUnrewarded } = found;
  return {
    statementDay,
    annualFee,
    feeDate,
    skipsUnrewarded,
    goals: goals.map(({ kind, label, spend, period, worth }) => ({ kind, label, spend, period, worth })),
  };
}

type Time = Pick<CardSpent, 'from' | 'to'>;

/** From one yearly fee to the day before the next. Without a day for the fee, from April to March. */
function yearOf(day: Day, feeDate: Day | null): Time {
  const start = feeDate ?? '2000-04-01';
  const years = Number(day.slice(0, 4)) - Number(start.slice(0, 4));
  const own = addMonths(start, 12 * years);
  const from = own <= day ? own : addMonths(start, 12 * (years - 1));
  const next = own <= day ? addMonths(start, 12 * (years + 1)) : own;
  return { from, to: addDays(next, -1) };
}

function timeOf(day: Day, period: CardGoal['period'], feeDate: Day | null): Time {
  if (period === 'year') return yearOf(day, feeDate);
  const month = Number(day.slice(5, 7));
  const first = period === 'month' ? month : month - ((month - 1) % 3);
  const from = `${day.slice(0, 5)}${String(first).padStart(2, '0')}-01`;
  return { from, to: endOfMonth(period === 'month' ? from : addMonths(from, 2)) };
}

/** What was paid with a card in the times banks look at, how far each goal is, and whether the card pays for itself. */
export async function cardOverview(db: Queryable, actor: Actor, accountId: string, today: Day): Promise<CardOverview> {
  await requireFeature(db, 'rewards');
  if (!(await cardsOf(db, actor, 'all')).some(card => card.id === accountId)) throw missing();
  const terms = await termsOf(db, accountId);
  const plan = (await plansOf(db, [accountId])).get(accountId);
  const { feeDate, statementDay } = terms;
  const statement = cycleOf(today, statementDay);
  const [year, financialYear] = [yearOf(today, feeDate), yearOf(today, null)];
  const start = [year.from, financialYear.from, statement.from].sort()[0]!;
  // The first statement of the year can begin before it, and its limits count from there.
  const spends = (await spendsOf(db, [accountId], addMonths(start, -1), today)).get(accountId)!;
  const sum = (list: Spend[], { from, to }: Time) =>
    list.reduce((total, spend) => (spend.date >= from && spend.date <= to ? total + spend.amount : total), 0);
  const spentIn = (time: Time): CardSpent => ({ ...time, spent: sum(spends, time) });
  const counted =
    plan && terms.skipsUnrewarded ? spends.filter(spend => (ruleFor(plan.rules, spend) ?? plan).earn > 0) : spends;

  const goals = terms.goals.map(goal => {
    const time = timeOf(today, goal.period, feeDate);
    const spent = sum(counted, time);
    const left = Math.max(0, goal.spend - spent);
    return { ...goal, ...time, spent, left, isReached: left === 0 };
  });
  // A goal of a month or quarter can be reached several times in a year.
  const reached = terms.goals.map(goal => {
    let times = 0;
    for (let day = year.from; day <= today;) {
      const time = timeOf(day, goal.period, feeDate);
      if (sum(counted, time) >= goal.spend) times += 1;
      day = addDays(time.to, 1);
    }
    return goal.kind === 'fee' ? 0 : times * (goal.worth ?? 0);
  });
  const earned = plan
    ? worthOf(
        eachReward(plan, spends)
          .filter(({ spend }) => spend.date >= year.from)
          .reduce((total, item) => total + item.earned, 0),
        plan
      )
    : null;
  const isFeeWaived = goals.some(goal => goal.kind === 'fee' && goal.isReached);
  const worth = reached.reduce((total, item) => total + item, 0);
  return {
    terms,
    statement: spentIn(statement),
    billed: await lastBill(db, accountId, addDays(statement.from, -1)),
    month: spentIn(timeOf(today, 'month', null)),
    quarter: spentIn(timeOf(today, 'quarter', null)),
    year: spentIn(year),
    financialYear: spentIn(financialYear),
    goals,
    value: {
      earned,
      goals: worth,
      fee: terms.annualFee,
      isFeeWaived,
      net: (earned ?? 0) + worth - (isFeeWaived ? 0 : terms.annualFee),
    },
  };
}

/** Goals of cards that were reached in a time, each on the day when enough was spent. */
export async function cardGoalsReached(
  db: Queryable,
  actor: Actor,
  filter: SpaceFilter,
  from: Day,
  to: Day
): Promise<{ card: string; kind: CardGoal['kind']; label: string; date: Day }[]> {
  const cards = await cardsOf(db, actor, filter);
  const plans = await plansOf(
    db,
    cards.map(card => card.id)
  );
  const reached: { card: string; kind: CardGoal['kind']; label: string; date: Day }[] = [];
  for (const card of cards) {
    const terms = await termsOf(db, card.id);
    if (terms.goals.length === 0) continue;
    const plan = plans.get(card.id);
    const spends = (await spendsOf(db, [card.id], addMonths(from, -12), to)).get(card.id)!;
    const counted = spends
      .filter(spend => !plan || !terms.skipsUnrewarded || (ruleFor(plan.rules, spend) ?? plan).earn > 0)
      .sort((a, b) => a.date.localeCompare(b.date));
    for (const goal of terms.goals) {
      // A time can hold several months or quarters, such as a week around the first of a month.
      for (let day = from; day <= to;) {
        const time = timeOf(day, goal.period, terms.feeDate);
        let spent = 0;
        const last = counted.find(
          spend => spend.date >= time.from && spend.date <= time.to && (spent += spend.amount) >= goal.spend
        );
        if (last && last.date >= from) {
          reached.push({ card: card.name, kind: goal.kind, label: goal.label, date: last.date });
        }
        day = addDays(time.to, 1);
      }
    }
  }
  return reached;
}

/** What was owed when the last bill was made. Whatever was paid into the card since then pays it off. */
async function lastBill(db: Queryable, accountId: string, on: Day): Promise<CardOverview['billed']> {
  const total = (when: SQL) => sql<number>`coalesce(sum(${posting.amount}) filter (where ${when}), 0)`.mapWith(Number);
  const [found] = await db
    .select({
      balance: total(sql`${ledgerTransaction.date} <= ${on}`),
      paid: total(sql`${ledgerTransaction.date} > ${on} and ${posting.amount} > 0`),
    })
    .from(posting)
    .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, posting.transactionId))
    .where(and(eq(posting.accountId, accountId), isNull(ledgerTransaction.voidedAt)));
  const amount = Math.max(0, -found!.balance);
  return { on, amount, open: Math.max(0, amount - found!.paid) };
}

export async function saveCardTerms(
  db: Database,
  actor: Actor,
  accountId: string,
  { goals, ...terms }: CardTerms
): Promise<void> {
  if (goals.some(goal => goal.kind === 'fee') && terms.annualFee === 0) {
    throw new CoreError('invalid', 'Enter the yearly fee first.');
  }
  if (goals.filter(goal => goal.kind === 'fee').length > 1) {
    throw new CoreError('invalid', 'The yearly fee can only have one goal.');
  }
  await db.transaction(async tx => {
    const { spaceId } = await lockCard(tx, actor, accountId);
    const before = await pictureOf(tx, 'reward', spaceId, accountId);
    await tx
      .insert(cardTerms)
      .values({ accountId, ...terms })
      .onConflictDoUpdate({ target: cardTerms.accountId, set: terms });
    await tx.delete(cardGoal).where(eq(cardGoal.accountId, accountId));
    if (goals.length > 0) {
      await tx.insert(cardGoal).values(goals.map((goal, position) => ({ accountId, position, ...goal })));
    }
    await audit(tx, actor, { action: 'reward.terms', spaceId, subjectId: accountId, before });
  });
}

/** Checks that someone may change this card, and holds back other changes to it until this one is done. */
async function lockCard(tx: Transaction, actor: Actor, accountId: string) {
  refuseAi(actor);
  await requireFeature(tx, 'rewards');
  const card = (await cardsOf(tx, actor, 'all')).find(item => item.id === accountId);
  if (!card) throw missing();
  await requireRole(tx, actor, card.spaceId, 'editor');
  await tx.select({ id: ledgerAccount.id }).from(ledgerAccount).where(eq(ledgerAccount.id, accountId)).for('update');
  return card;
}

export async function saveRewardPlan(
  db: Database,
  actor: Actor,
  accountId: string,
  { rules, statementDay, ...input }: RewardPlan
): Promise<void> {
  await db.transaction(async tx => {
    const { spaceId } = await lockCard(tx, actor, accountId);
    const isPoints = input.kind === 'points';
    if (isPoints && !input.pointValue) throw new CoreError('invalid', 'Enter what one point is worth.');
    const labels = rules.map(rule => rule.label.trim().toLowerCase());
    if (new Set(labels).size < labels.length) throw new CoreError('invalid', 'Give each rate its own name.');
    if (rules.some(rule => rule.categories.length + rule.texts.length === 0)) {
      throw new CoreError('invalid', 'Choose a category or enter a shop for each rate.');
    }
    const [before] = await tx.select().from(rewardPlan).where(eq(rewardPlan.accountId, accountId));
    if (
      before &&
      before.kind !== input.kind &&
      (await tx.$count(rewardEntry, eq(rewardEntry.accountId, accountId))) > 0
    ) {
      // Points and rupees would be added together.
      throw new CoreError('conflict', 'Remove what you entered as received or used first, then change the kind.');
    }
    const values = {
      ...input,
      pointValue: isPoints ? input.pointValue : null,
      validMonths: isPoints ? input.validMonths : null,
    };
    const old = await pictureOf(tx, 'reward', spaceId, accountId);
    await tx
      .insert(rewardPlan)
      .values({ accountId, ...values })
      .onConflictDoUpdate({ target: rewardPlan.accountId, set: values });
    await tx
      .insert(cardTerms)
      .values({ accountId, statementDay })
      .onConflictDoUpdate({ target: cardTerms.accountId, set: { statementDay } });
    await tx.delete(rewardRule).where(eq(rewardRule.accountId, accountId));
    const names = [...new Set(rules.flatMap(rule => rule.categories))];
    const categories =
      names.length === 0
        ? []
        : await tx
            .select({ id: ledgerAccount.id, name: ledgerAccount.name })
            .from(ledgerAccount)
            .where(
              and(
                eq(ledgerAccount.spaceId, spaceId),
                eq(ledgerAccount.kind, 'expense'),
                inArray(ledgerAccount.name, names)
              )
            );
    if (categories.length < names.length) throw new CoreError('invalid', 'Choose categories from the list.');
    for (const [position, { categories: chosen, ...rule }] of rules.entries()) {
      const [created] = await tx
        .insert(rewardRule)
        .values({ accountId, position, ...rule, label: rule.label.trim() })
        .returning({ id: rewardRule.id });
      if (chosen.length === 0) continue;
      await tx.insert(rewardRuleCategory).values(
        [...new Set(chosen)].map(name => ({
          ruleId: created!.id,
          categoryId: categories.find(item => item.name === name)!.id,
        }))
      );
    }
    await audit(tx, actor, { action: 'reward.save', spaceId, subjectId: accountId, before: old });
  });
}

export async function removeRewardPlan(db: Database, actor: Actor, accountId: string): Promise<void> {
  await db.transaction(async tx => {
    const { spaceId } = await lockCard(tx, actor, accountId);
    await tx.delete(rewardPlan).where(eq(rewardPlan.accountId, accountId));
    await audit(tx, actor, { action: 'reward.remove', spaceId, subjectId: accountId });
  });
}

/** Refuses anything after which more points would be used than there ever were. */
async function checkPoints(tx: Transaction, accountId: string): Promise<void> {
  if (pointsLeft(await entriesOf(tx, [accountId]), '0000-01-01').short) {
    throw new CoreError(
      'conflict',
      'That is more than this card had on that day. Enter the points you received first.'
    );
  }
}

/** Writes down what the bank gave, or points that were used. It moves no money and adds no transaction. */
export async function addRewardEntry(
  db: Database,
  actor: Actor,
  accountId: string,
  input: RewardEntryInput
): Promise<{ id: string }> {
  refuseFuture(input.date);
  return db.transaction(async tx => {
    const { spaceId } = await lockCard(tx, actor, accountId);
    const plan = await visiblePlan(tx, actor, accountId);
    const { date, kind, amount } = input;
    if (kind === 'used' && plan.kind === 'cashback') {
      throw new CoreError('invalid', 'Cashback is money, so there is nothing to use up.');
    }
    // Zero says that the bank gave nothing for a statement.
    if (amount === 0 && !input.cycle) throw new CoreError('invalid', 'Enter an amount above zero.');
    const cycle = kind === 'received' ? input.cycle : null;
    if (cycle && cycleOf(cycle, plan.statementDay).to !== cycle) throw new CoreError('invalid', 'Choose a statement.');
    const expires = plan.kind === 'points' && kind === 'received';
    const expiresOn = expires
      ? (input.expiresOn ?? (plan.validMonths ? addMonths(date, plan.validMonths) : null))
      : null;
    if (expiresOn && expiresOn < date) throw new CoreError('invalid', 'They cannot expire before they arrive.');
    const [created] = await tx
      .insert(rewardEntry)
      .values({ accountId, date, kind, amount, cycle, expiresOn })
      .returning({ id: rewardEntry.id });
    await checkPoints(tx, accountId);
    await audit(tx, actor, { action: 'reward.entry', spaceId, subjectId: accountId, detail: { kind } });
    return created!;
  });
}

export async function removeRewardEntry(db: Database, actor: Actor, id: string): Promise<void> {
  await db.transaction(async tx => {
    const [found] = await tx.select().from(rewardEntry).where(eq(rewardEntry.id, id));
    if (!found) throw new CoreError('missing', 'Entry not found.');
    const { spaceId } = await lockCard(tx, actor, found.accountId);
    await tx.delete(rewardEntry).where(eq(rewardEntry.id, id));
    await checkPoints(tx, found.accountId);
    await audit(tx, actor, { action: 'reward.entry_remove', spaceId, subjectId: found.accountId });
  });
}

/** Points of these cards that expire until a day, for the reminder. No permission check: callers pass cards they checked. */
export async function expiringPoints(
  db: Queryable,
  accountIds: string[],
  today: Day,
  until: Day
): Promise<{ accountId: string; amount: number; on: Day }[]> {
  const entries = await entriesOf(db, accountIds);
  return accountIds.flatMap(accountId => {
    const { left } = pointsLeft(
      entries.filter(entry => entry.accountId === accountId),
      today
    );
    const days = Map.groupBy(
      left.filter(lot => lot.on !== null && lot.on <= until),
      lot => lot.on!
    );
    return [...days].map(([on, lots]) => ({ accountId, on, amount: lots.reduce((sum, lot) => sum + lot.amount, 0) }));
  });
}
