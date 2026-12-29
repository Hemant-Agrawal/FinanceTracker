import type { CalendarDay, CalendarMonth, Day, ExpectedItem, Paise, SpaceFilter } from '@richebutler/contract';
import { and, eq, gte, inArray, isNotNull, isNull, lt, lte, notExists, notInArray, sql } from 'drizzle-orm';
import type { Actor } from '@/core/actor';
import { LOAN_KINDS } from '@/core/asset-kinds';
import { valuedAssets } from '@/core/asset-values';
import { readFeatures } from '@/core/features';
import { listAccounts } from '@/core/ledger';
import { report } from '@/core/report';
import { addDays, daysBetween, endOfMonth, occurrence } from '@/core/schedule';
import { visibleSpaces } from '@/core/spaces';
import type { Queryable } from '@/db/client';
import { asset, bill, billEvent, ledgerAccount, ledgerTransaction, posting } from '@/db/schema';

/** How far it looks for an account that runs dry, at least. */
const AHEAD_DAYS = 60;
/** What people usually spend is taken from this many days. */
const USUAL_DAYS = 90;
/** With less than this, one big purchase would look like a habit. */
const USUAL_MIN_DAYS = 30;

interface Expected extends ExpectedItem {
  accountId: string | null;
  targetId: string | null;
}

/** Bills, SIPs, expected income and maturing deposits from today on. What is late is expected today. */
async function expected(db: Queryable, spaceIds: string[], today: Day, until: Day): Promise<Expected[]> {
  const bills = await db
    .select({ bill, account: ledgerAccount.name })
    .from(bill)
    .innerJoin(ledgerAccount, eq(ledgerAccount.id, bill.accountId))
    .where(and(inArray(bill.spaceId, spaceIds), isNull(bill.archivedAt), lte(bill.nextDue, until)));
  const items = bills.flatMap(({ bill: row, account }): Expected[] => {
    const found: Expected[] = [];
    for (let step = row.step; ; step++) {
      const day = occurrence(row.startDate, row.frequency, step, row.endDate);
      if (!day || day > until) break;
      found.push({
        date: day < today ? today : day,
        spaceId: row.spaceId,
        name: row.name,
        kind: row.kind,
        amount: row.kind === 'income' ? row.amount : -row.amount,
        account,
        billId: row.id,
        isLate: day < today,
        isCounted: true,
        accountId: row.accountId,
        targetId: row.kind === 'card' || row.kind === 'sip' ? row.targetId : null,
      });
    }
    return found;
  });
  const maturing = await db
    .select({
      id: asset.accountId,
      spaceId: ledgerAccount.spaceId,
      name: ledgerAccount.name,
      on: asset.maturesOn,
      value: asset.maturityValue,
    })
    .from(asset)
    .innerJoin(ledgerAccount, eq(ledgerAccount.id, asset.accountId))
    .where(
      and(
        inArray(ledgerAccount.spaceId, spaceIds),
        isNull(asset.closedOn),
        isNotNull(asset.maturesOn),
        // A loan that ends pays nothing out.
        notInArray(asset.kind, LOAN_KINDS),
        gte(asset.maturesOn, today),
        lte(asset.maturesOn, until)
      )
    );
  const worth = new Map(
    (
      await valuedAssets(
        db,
        maturing.map(item => item.id)
      )
    ).map(item => [item.accountId, item.value])
  );
  for (const { id, spaceId, name, on, value } of maturing) {
    items.push({
      date: on!,
      spaceId,
      name,
      kind: 'deposit',
      amount: value ?? worth.get(id) ?? 0,
      account: null,
      billId: null,
      isLate: false,
      isCounted: false,
      accountId: null,
      targetId: null,
    });
  }
  // Income first on the same day, because people pay from it.
  return items.sort((a, b) => a.date.localeCompare(b.date) || b.amount - a.amount || a.name.localeCompare(b.name));
}

/**
 * What usually leaves each account a day, besides bills. Without it, the look ahead would forget food and fuel and
 * always look too good.
 */
async function usualSpending(db: Queryable, accountIds: string[], today: Day): Promise<Map<string, Paise>> {
  if (accountIds.length === 0) return new Map();
  const from = addDays(today, -USUAL_DAYS);
  const rows = await db
    .select({
      id: posting.accountId,
      spent: sql<number>`-sum(${posting.amount})`.mapWith(Number),
      first: sql<Day>`min(${ledgerTransaction.date})::text`,
    })
    .from(posting)
    .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, posting.transactionId))
    .where(
      and(
        inArray(posting.accountId, accountIds),
        eq(posting.position, 0),
        eq(ledgerTransaction.type, 'expense'),
        isNull(ledgerTransaction.voidedAt),
        gte(ledgerTransaction.date, from),
        lt(ledgerTransaction.date, today),
        notExists(
          db
            .select({ one: sql`1` })
            .from(billEvent)
            .where(eq(billEvent.transactionId, ledgerTransaction.id))
        )
      )
    )
    .groupBy(posting.accountId);
  return new Map(
    rows.map(row => {
      const days = Math.min(USUAL_DAYS, Math.max(USUAL_MIN_DAYS, daysBetween(row.first, today)));
      return [row.id, Math.max(0, Math.round(row.spent / days))];
    })
  );
}

/** A month with what happened, what is expected, and what bank and cash accounts would hold on each day. */
export async function getCalendar(
  db: Queryable,
  actor: Actor,
  query: { space: SpaceFilter; month: string; today: Day; everyday: boolean }
): Promise<CalendarMonth> {
  const { space, month, today } = query;
  const spaceIds = await visibleSpaces(db, actor, space);
  const [first, last] = [`${month}-01`, endOfMonth(`${month}-01`)];
  const soonest = addDays(today, AHEAD_DAYS);
  const until = last > soonest ? last : soonest;

  // Cards are paid from a bank account later, and what they pay for is in that payment.
  const accounts = (await listAccounts(db, actor, space)).filter(
    item => (item.kind === 'bank' || item.kind === 'cash') && !item.foreign && !item.holds
  );
  const balances = new Map(accounts.map(item => [item.id, item.balance]));
  const usual = query.everyday
    ? await usualSpending(
        db,
        accounts.map(item => item.id),
        today
      )
    : new Map<string, Paise>();
  const items = (await readFeatures(db)).bills ? await expected(db, spaceIds, today, until) : [];

  const short = new Map<string, CalendarMonth['short'][number]>();
  const ahead: CalendarMonth['ahead'] = [];
  for (let date = today; date <= until; date = addDays(date, 1)) {
    const own = items.filter(item => item.date === date && item.isCounted);
    // What was spent today is already in the balance.
    if (date > today) for (const [id, amount] of usual) balances.set(id, balances.get(id)! - amount);
    const lastPaid = new Map<string, string>();
    for (const item of own) {
      if (item.accountId && balances.has(item.accountId)) {
        balances.set(item.accountId, balances.get(item.accountId)! + item.amount);
        if (item.amount < 0) lastPaid.set(item.accountId, item.name);
      }
      if (item.targetId && balances.has(item.targetId)) {
        balances.set(item.targetId, balances.get(item.targetId)! - item.amount);
      }
    }
    for (const { id, name } of accounts) {
      const balance = balances.get(id)!;
      if (balance >= 0 || short.has(id)) continue;
      short.set(id, { accountId: id, name, date, by: -balance, because: lastPaid.get(id) ?? null });
    }
    ahead.push({ date, balance: [...balances.values()].reduce((sum, value) => sum + value, 0) });
  }

  const past =
    first <= today
      ? await report(db, actor, { space, from: first, to: today < last ? today : last, groupBy: 'day' })
      : [];
  const balanceOn = new Map(ahead.map(day => [day.date, day.balance]));
  const days: CalendarDay[] = [];
  for (let date = first; date <= last; date = addDays(date, 1)) {
    const total = (type: string) => past.find(row => row.group === date && row.type === type)?.total ?? 0;
    days.push({ date, spent: total('expense'), received: total('income'), balance: balanceOn.get(date) ?? null });
  }
  return {
    month,
    days,
    items: items
      .filter(item => item.date >= first && item.date <= last)
      .map(({ date, spaceId, name, kind, amount, account, billId, isLate, isCounted }) => ({
        date,
        spaceId,
        name,
        kind,
        amount,
        account,
        billId,
        isLate,
        isCounted,
      })),
    ahead,
    everyday: [...usual.values()].reduce((sum, value) => sum + value, 0),
    lowest: accounts.length === 0 ? null : ahead.reduce((low, day) => (day.balance < low.balance ? day : low)),
    short: [...short.values()],
  };
}
