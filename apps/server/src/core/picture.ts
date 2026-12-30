import type { Change, ChangeValue } from '@richebutler/contract';
import { and, asc, desc, eq } from 'drizzle-orm';
import type { Queryable } from '@/db/client';
import {
  asset,
  assetValue,
  authUser,
  bill,
  budget,
  goal,
  goalAccount,
  holding,
  ledgerAccount,
  ledgerTransaction,
  loanPayment,
  posting,
  cardGoal,
  cardTerms,
  rewardPlan,
  rewardRule,
  rule,
  savingsRate,
  spaceMember,
  splitEntry,
  splitPerson,
  tag,
  transactionTag,
} from '@/db/schema';

/** How something looks at one moment, in names a person knows instead of ids. Two of them show what changed. */
export interface Picture {
  spaceId: string;
  name: string;
  /** Of the amounts. Empty for rupees. */
  currency?: string;
  fields: Record<string, ChangeValue>;
}
type Reader = (db: Queryable, id: string, spaceId: string) => Promise<Picture | null>;

const nameOfAccount = async (db: Queryable, id: string | null) =>
  id === null
    ? null
    : ((await db.select({ name: ledgerAccount.name }).from(ledgerAccount).where(eq(ledgerAccount.id, id)))[0]?.name ??
      null);

const transaction: Reader = async (db, id) => {
  const [found] = await db.select().from(ledgerTransaction).where(eq(ledgerTransaction.id, id));
  if (!found) return null;
  const sides = await db
    .select({
      name: ledgerAccount.name,
      amount: posting.amount,
      foreign: posting.foreignAmount,
      currency: ledgerAccount.currency,
    })
    .from(posting)
    .innerJoin(ledgerAccount, eq(ledgerAccount.id, posting.accountId))
    .where(eq(posting.transactionId, id))
    .orderBy(asc(posting.position));
  const tags = await db
    .select({ name: tag.name })
    .from(transactionTag)
    .innerJoin(tag, eq(tag.id, transactionTag.tagId))
    .where(eq(transactionTag.transactionId, id))
    .orderBy(asc(tag.name));
  const [paid] = await db.select().from(loanPayment).where(eq(loanPayment.transactionId, id));
  const [main, ...others] = sides;
  const isTransfer = found.type === 'transfer';
  return {
    spaceId: found.spaceId,
    name: found.description,
    ...(main?.foreign != null && { currency: main.currency }),
    fields: {
      type: found.type,
      description: found.description,
      date: found.date,
      amount: main ? Math.abs(main.foreign ?? main.amount) : null,
      account: main?.name ?? null,
      ...(isTransfer ? { toAccount: others[0]?.name ?? null } : { category: others.map(side => side.name) }),
      ...(!isTransfer && others.length > 1 && { parts: others.map(side => Math.abs(side.amount)) }),
      ...(paid && { loanPayment: paid.kind }),
      tags: tags.map(item => item.name),
    },
  };
};

const billPicture: Reader = async (db, id) => {
  const [found] = await db.select().from(bill).where(eq(bill.id, id));
  if (!found) return null;
  const { name, amount, frequency, nextDue, endDate, remindDaysBefore, responsibleId } = found;
  const [person] = responsibleId
    ? await db.select({ name: authUser.name }).from(authUser).where(eq(authUser.id, responsibleId))
    : [];
  const target = await nameOfAccount(db, found.targetId);
  const isMoved = found.kind === 'sip' || found.kind === 'card';
  return {
    spaceId: found.spaceId,
    name,
    fields: {
      name,
      amount,
      account: await nameOfAccount(db, found.accountId),
      ...(isMoved ? { toAccount: target } : { category: target }),
      frequency,
      nextDue,
      endDate,
      remindDaysBefore,
      person: person?.name ?? null,
    },
  };
};

const goalPicture: Reader = async (db, id) => {
  const [found] = await db.select().from(goal).where(eq(goal.id, id));
  if (!found) return null;
  const accounts = await db
    .select({ name: ledgerAccount.name })
    .from(goalAccount)
    .innerJoin(ledgerAccount, eq(ledgerAccount.id, goalAccount.accountId))
    .where(eq(goalAccount.goalId, id))
    .orderBy(asc(ledgerAccount.name));
  const { spaceId, name, target, targetDate } = found;
  return { spaceId, name, fields: { name, target, targetDate, accounts: accounts.map(item => item.name) } };
};

const account: Reader = async (db, id) => {
  const [found] = await db
    .select({ account: ledgerAccount, savings: savingsRate.rate })
    .from(ledgerAccount)
    .leftJoin(savingsRate, eq(savingsRate.accountId, ledgerAccount.id))
    .where(eq(ledgerAccount.id, id));
  if (!found) return null;
  const { spaceId, name, rate, rateDate, lockedUntil, endings } = found.account;
  const fields = { name, exchangeRate: rate, rateDate, lockedUntil, endings, savingsRate: found.savings };
  return { spaceId, name, fields };
};

const assetPicture: Reader = async (db, id) => {
  const [found] = await db
    .select({ spaceId: ledgerAccount.spaceId, name: ledgerAccount.name, asset })
    .from(ledgerAccount)
    .leftJoin(asset, eq(asset.accountId, ledgerAccount.id))
    .where(eq(ledgerAccount.id, id));
  if (!found) return null;
  const { spaceId, name } = found;
  if (!found.asset) return { spaceId, name, fields: {} };
  const [last] = await db
    .select()
    .from(assetValue)
    .where(eq(assetValue.accountId, id))
    .orderBy(desc(assetValue.date))
    .limit(1);
  const { provider, rate, monthly, maturesOn, maturityValue, closedOn } = found.asset;
  const worth = { value: last?.value ?? null, valueDate: last?.date ?? null, invested: last?.invested ?? null };
  return { spaceId, name, fields: { provider, rate, monthly, maturesOn, maturityValue, closedOn, ...worth } };
};

const budgetPicture: Reader = async (db, id) => {
  const [found] = await db.select().from(budget).where(eq(budget.id, id));
  if (!found) return null;
  const name = (await nameOfAccount(db, found.categoryId)) ?? 'All spending';
  return { spaceId: found.spaceId, name, fields: { amount: found.amount, carry: found.carryFrom !== null } };
};

const category: Reader = async (db, id) => {
  const [found] = await db.select().from(ledgerAccount).where(eq(ledgerAccount.id, id));
  if (!found) return null;
  const { spaceId, name, hiddenAt } = found;
  return { spaceId, name, fields: { name, hidden: hiddenAt !== null } };
};

const tagPicture: Reader = async (db, id) => {
  const [found] = await db.select().from(tag).where(eq(tag.id, id));
  return found ? { spaceId: found.spaceId, name: found.name, fields: { name: found.name } } : null;
};

const rulePicture: Reader = async (db, id) => {
  const [found] = await db.select().from(rule).where(eq(rule.id, id));
  if (!found) return null;
  const { spaceId, text, rename } = found;
  return { spaceId, name: text, fields: { text, category: await nameOfAccount(db, found.categoryId), rename } };
};

const reward: Reader = async (db, id): Promise<Picture | null> => {
  const base = await account(db, id, '');
  if (!base) return null;
  const [plan] = await db.select().from(rewardPlan).where(eq(rewardPlan.accountId, id));
  const { spaceId, name } = base;
  const [terms] = await db.select().from(cardTerms).where(eq(cardTerms.accountId, id));
  const goals = await db.select().from(cardGoal).where(eq(cardGoal.accountId, id)).orderBy(asc(cardGoal.position));
  const about = {
    statementDay: terms?.statementDay ?? null,
    annualFee: terms?.annualFee ?? 0,
    feeDate: terms?.feeDate ?? null,
    goals: goals.map(goal => goal.spend),
  };
  if (!plan) return { spaceId, name, fields: about };
  const rules = await db
    .select()
    .from(rewardRule)
    .where(eq(rewardRule.accountId, id))
    .orderBy(asc(rewardRule.position));
  const { earn, per, cap, pointValue, validMonths } = plan;
  const labels = rules.map(item => item.label);
  return { spaceId, name, fields: { ...about, earn, per, cap, pointValue, validMonths, rules: labels } };
};

const holdingPicture: Reader = async (db, id) => {
  const [found] = await db
    .select({
      spaceId: ledgerAccount.spaceId,
      name: holding.name,
      price: holding.typedPrice,
      on: holding.typedPriceDate,
    })
    .from(holding)
    .innerJoin(ledgerAccount, eq(ledgerAccount.id, holding.accountId))
    .where(eq(holding.id, id));
  return found
    ? { spaceId: found.spaceId, name: found.name, fields: { price: found.price, priceDate: found.on } }
    : null;
};

const member: Reader = async (db, id, spaceId) => {
  const [found] = await db
    .select({ name: authUser.name, role: spaceMember.role })
    .from(authUser)
    .leftJoin(spaceMember, and(eq(spaceMember.userId, authUser.id), eq(spaceMember.spaceId, spaceId)))
    .where(eq(authUser.id, id));
  return found ? { spaceId, name: found.name, fields: { role: found.role } } : null;
};

const split: Reader = async (db, id) => {
  const [found] = await db
    .select({ entry: splitEntry, paidBy: splitPerson.name })
    .from(splitEntry)
    .innerJoin(splitPerson, eq(splitPerson.id, splitEntry.paidById))
    .where(eq(splitEntry.id, id));
  if (!found) return null;
  const { spaceId, description, date, amount, category: spentOn } = found.entry;
  return {
    spaceId,
    name: description,
    fields: { description, date, amount, category: spentOn, paidBy: found.paidBy },
  };
};

const person: Reader = async (db, id) => {
  const [found] = await db.select().from(splitPerson).where(eq(splitPerson.id, id));
  return found ? { spaceId: found.spaceId, name: found.name, fields: { name: found.name } } : null;
};

/** By the first word of an action. An exact action comes before that. */
const READERS: Record<string, Reader> = {
  transaction,
  file: transaction,
  bill: billPicture,
  goal: goalPicture,
  account,
  'check.rate': account,
  asset: assetPicture,
  budget: budgetPicture,
  category,
  tag: tagPicture,
  rule: rulePicture,
  reward,
  holding: holdingPicture,
  member,
  'invite.decline': member,
  split,
  'split.person': person,
  'split.person_remove': person,
};

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** Empty for what has no picture, or belongs to another space, so a name never shows up where it should not. */
export async function pictureOf(db: Queryable, action: string, spaceId: string, id: string): Promise<Picture | null> {
  const read = READERS[action] ?? READERS[action.split('.')[0]!];
  if (!read || !UUID.test(id)) return null;
  const found = await read(db, id, spaceId);
  return found?.spaceId === spaceId ? found : null;
}

export function changesBetween(before: Picture, after: Picture): Change[] {
  const same = (a: ChangeValue, b: ChangeValue) => JSON.stringify(a) === JSON.stringify(b);
  const names = [...new Set([...Object.keys(before.fields), ...Object.keys(after.fields)])];
  return names.flatMap(field => {
    const [from, to] = [before.fields[field] ?? null, after.fields[field] ?? null];
    const currency = after.currency ?? before.currency;
    return same(from, to) ? [] : [{ field, from, to, ...(currency && { currency }) }];
  });
}
