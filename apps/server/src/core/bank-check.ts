import type { BankCheck, BankFinding, Day, Paise, SavingsCheck, SpaceFilter } from '@richebutler/contract';
import { and, asc, eq, gte, inArray, isNotNull, isNull, lte, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { listAssets } from '@/core/assets';
import { CoreError } from '@/core/errors';
import { readFeatures, requireFeature } from '@/core/features';
import { listAccounts, writableAccount } from '@/core/ledger';
import { depositOn, owedOn } from '@/core/loan-math';
import { payeeKey } from '@/core/payee';
import { listRewards } from '@/core/rewards';
import { addDays, addMonths, daysBetween } from '@/core/schedule';
import { requireRole } from '@/core/spaces';
import type { Database, Queryable } from '@/db/client';
import { asset, assetValue, bankCheckDone, ledgerAccount, ledgerTransaction, posting, savingsRate } from '@/db/schema';
import { pictureOf } from '@/core/picture';

// Looks for what a bank did differently from what it should have done. It only points at things to ask about: records can
// be incomplete, banks round, and tax is taken off some interest.

const LOOK_BACK_MONTHS = 13;
const RECENT_DAYS = 365;

/** Words banks use for their own fees. Shops have "delivery charges" too, so a plain "charge" is not enough. */
const FEE =
  /\b(sms (alert )?(chrgs?|chgs?|charges?)|(annual|yearly|joining|renewal|membership|processing|late payment|overlimit|over limit|forex|foreign currency|cash advance|maintenance|amc|dcardfee|debit card|atm|card) (fees?|chrgs?|chgs?|charges?)|(chrgs?|chgs?|charges?) (for|on) (non.?maint\w*|min\w* bal\w*|sms|atm|cheque|chq|ecs|ach|nach|card)|non.?maint\w*|min\w* (avg |average )?bal\w* (chrgs?|chgs?|charges?|penalty)|(cheque|chq|ecs|ach|nach|emi) (return|bounce)\w*|finance charges?|bank charges?|service charges? .*bank|dcardfee\w*|penal (interest|charges?)|late fee|fuel surcharge)\b/i;
const INTEREST = /\b(int(erest)?)\b/i;
/** Interest of something else that only lands in the account. */
const OTHER_INTEREST = /\b(fd|rd|td|deposit|bonds?|dividend|loan|refund|income tax|it refund|sgb|nps|ppf|epf)\b/i;

interface Row {
  id: string;
  spaceId: string;
  accountId: string;
  date: Day;
  type: string;
  description: string;
  text: string;
  category: string;
  /** Above zero for what came in. */
  amount: Paise;
}

/** Payments and income of bank accounts and cards. What was refunded, and the refunds, say nothing about a bank. */
async function readRows(db: Queryable, accountIds: string[], from: Day, today: Day): Promise<Row[]> {
  if (accountIds.length === 0) return [];
  const other = alias(posting, 'other');
  const category = alias(ledgerAccount, 'category');
  const refund = alias(ledgerTransaction, 'refund');
  const rows = await db
    .select({
      id: ledgerTransaction.id,
      spaceId: ledgerTransaction.spaceId,
      accountId: posting.accountId,
      date: ledgerTransaction.date,
      type: ledgerTransaction.type,
      description: ledgerTransaction.description,
      bankText: ledgerTransaction.bankText,
      category: category.name,
      standard: category.standardName,
      amount: posting.amount,
    })
    .from(posting)
    .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, posting.transactionId))
    .innerJoin(other, and(eq(other.transactionId, posting.transactionId), eq(other.position, 1)))
    .innerJoin(category, eq(category.id, other.accountId))
    .leftJoin(refund, and(eq(refund.refundOf, ledgerTransaction.id), isNull(refund.voidedAt)))
    .where(
      and(
        inArray(posting.accountId, accountIds),
        eq(posting.position, 0),
        inArray(ledgerTransaction.type, ['expense', 'income']),
        isNull(ledgerTransaction.voidedAt),
        isNull(ledgerTransaction.refundOf),
        isNull(refund.id),
        gte(ledgerTransaction.date, from),
        lte(ledgerTransaction.date, today)
      )
    )
    .orderBy(asc(ledgerTransaction.date), asc(ledgerTransaction.id));
  return rows.map(({ bankText, standard, category: name, ...row }) => ({
    ...row,
    category: standard ?? name,
    text: `${row.description} ${bankText ?? ''}`,
  }));
}

type Found = Omit<BankFinding, 'account' | 'done' | 'canEdit'>;

const base = (row: Row) => ({ spaceId: row.spaceId, accountId: row.accountId, name: row.description, date: row.date });

export function findFees(rows: Row[]): Found[] {
  return rows
    .filter(row => row.type === 'expense' && FEE.test(row.text))
    .map(row => ({
      ...base(row),
      key: `charge:${row.id}`,
      kind: 'charge',
      from: null,
      amount: -row.amount,
      expected: null,
      actual: null,
    }));
}

const DOUBLE_FROM = 200_00;
/** Someone who pays the same shop the same amount twice in a day this often means it. */
const HABIT = 3;

export function findDoubles(rows: Row[]): Found[] {
  const groups = Map.groupBy(
    rows.filter(row => row.type === 'expense' && -row.amount >= DOUBLE_FROM),
    row => `${row.accountId}|${row.amount}|${payeeKey(row.description)}`
  );
  return [...groups.values()].flatMap(group => {
    const pairs: Row[] = [];
    group.forEach((row, index) => {
      const before = group[index - 1];
      if (before && daysBetween(before.date, row.date) <= 1) pairs.push(row);
    });
    if (pairs.length >= HABIT) return [];
    return pairs.map(
      (row): Found => ({
        ...base(row),
        key: `double:${row.id}`,
        kind: 'double',
        from: null,
        amount: -row.amount,
        expected: null,
        actual: null,
      })
    );
  });
}

/** A payment that was the same for three months or more, and then went up. */
export function findDearer(rows: Row[]): Found[] {
  const groups = Map.groupBy(
    rows.filter(row => row.type === 'expense'),
    row => `${row.accountId}|${payeeKey(row.description)}`
  );
  return [...groups].flatMap(([group, list]): Found[] => {
    if (list.length < 4) return [];
    // Shops one goes to at any time have no steady rhythm.
    const isMonthly = list.every((row, index) => {
      const gap = index === 0 ? 30 : daysBetween(list[index - 1]!.date, row.date);
      return gap >= 25 && gap <= 36;
    });
    if (!isMonthly) return [];
    const last = list.at(-1)!;
    const change = list.findLastIndex(row => row.amount !== last.amount) + 1;
    const old = list.slice(Math.max(0, change - 3), change);
    if (old.length < 3 || old.some(row => row.amount !== old[0]!.amount)) return [];
    const [was, now] = [-old[0]!.amount, -last.amount];
    if (now <= was * 1.01) return [];
    const first = list[change]!;
    return [
      {
        ...base(first),
        key: `dearer:${group.split('|')[1]}:${first.id}`,
        kind: 'dearer',
        from: null,
        amount: now - was,
        expected: was,
        actual: now,
      },
    ];
  });
}

interface Paid {
  row: Row;
  from: Day;
  /** Balance of each day added up. */
  sum: number;
}

/** Interest of a savings account, with the balances it is for: every day since the interest before it. */
async function interestOf(db: Queryable, accountId: string, balance: Paise, rows: Row[], today: Day): Promise<Paid[]> {
  const credits = rows.filter(
    row =>
      row.accountId === accountId &&
      row.type === 'income' &&
      (INTEREST.test(row.text) || row.category === 'Interest') &&
      !OTHER_INTEREST.test(row.text)
  );
  if (credits.length < 2) return [];
  // Before the day of the opening balance nobody knows what the account held.
  const [opening] = await db
    .select({ date: ledgerTransaction.date })
    .from(posting)
    .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, posting.transactionId))
    .where(
      and(eq(posting.accountId, accountId), isNull(ledgerTransaction.voidedAt), eq(ledgerTransaction.type, 'opening'))
    );
  const first = credits[0]!.date;
  const moves = await db
    .select({ date: ledgerTransaction.date, total: sql<number>`sum(${posting.amount})`.mapWith(Number) })
    .from(posting)
    .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, posting.transactionId))
    .where(
      and(eq(posting.accountId, accountId), isNull(ledgerTransaction.voidedAt), gte(ledgerTransaction.date, first))
    )
    .groupBy(ledgerTransaction.date);
  const moved = new Map(moves.map(row => [row.date, row.total]));
  // Backwards from what it holds now. Later days are taken off first, in case something is dated ahead.
  const evening = new Map<Day, Paise>();
  let left = balance;
  const latest = moves.reduce((day, row) => (row.date > day ? row.date : day), today);
  for (let day = latest; day >= first; day = addDays(day, -1)) {
    evening.set(day, left);
    left -= moved.get(day) ?? 0;
  }
  return credits.slice(1).flatMap((row, index): Paid[] => {
    const from = credits[index]!.date;
    const days = daysBetween(from, row.date);
    // Monthly or quarterly. Two on one day belong to different things.
    if (days < 25 || days > 100 || (opening && from < opening.date)) return [];
    let sum = 0;
    for (let day = from; day < row.date; day = addDays(day, 1)) sum += Math.max(0, evening.get(day)!);
    return [{ row, from, sum }];
  });
}

async function checkSavings(
  db: Queryable,
  accounts: { id: string; name: string; spaceName: string; canEdit: boolean; balance: Paise }[],
  rows: Row[],
  today: Day
): Promise<{ found: Found[]; savings: SavingsCheck[] }> {
  const ids = accounts.map(account => account.id);
  const rates = new Map(
    ids.length === 0
      ? []
      : (await db.select().from(savingsRate).where(inArray(savingsRate.accountId, ids))).map(row => [
          row.accountId,
          row.rate,
        ])
  );
  const found: Found[] = [];
  const savings: SavingsCheck[] = [];
  for (const account of accounts) {
    const paid = await interestOf(db, account.id, account.balance, rows, today);
    const rate = rates.get(account.id) ?? null;
    const last = paid.at(-1);
    savings.push({
      accountId: account.id,
      account: account.name,
      spaceName: account.spaceName,
      canEdit: account.canEdit,
      rate,
      paid:
        last && last.sum > 0
          ? {
              from: last.from,
              to: last.row.date,
              interest: last.row.amount,
              rate: Math.round((last.row.amount / last.sum) * 365 * 10_000),
            }
          : null,
    });
    if (rate === null) continue;
    for (const { row, from, sum } of paid) {
      const expected = Math.round((sum * rate) / 10_000 / 365);
      // The bank may count to a day before it pays, and it rounds.
      if (expected - row.amount <= Math.max(10_00, expected * 0.05)) continue;
      found.push({
        ...base(row),
        key: `interest:${row.id}`,
        kind: 'interest',
        from,
        amount: expected - row.amount,
        expected,
        actual: row.amount,
      });
    }
  }
  return { found, savings };
}

/** Loans of which more is owed than the payments and the rate explain, and deposits that paid out too little. */
async function checkAssets(db: Queryable, actor: Actor, filter: SpaceFilter): Promise<Found[]> {
  const items = await listAssets(db, actor, filter);
  const loans = items.filter(item => item.kind.endsWith('_loan') && item.rate !== null);
  const deposits = items.filter(item => item.kind === 'fd' && item.closedOn);
  const ids = [...loans, ...deposits].map(item => item.accountId);
  if (ids.length === 0) return [];
  const values = await db
    .select()
    .from(assetValue)
    .where(inArray(assetValue.accountId, ids))
    .orderBy(asc(assetValue.date));
  const moves = await db
    .select({ accountId: posting.accountId, date: ledgerTransaction.date, amount: posting.amount })
    .from(posting)
    .innerJoin(ledgerTransaction, eq(ledgerTransaction.id, posting.transactionId))
    .where(
      and(
        inArray(posting.accountId, ids),
        isNull(ledgerTransaction.voidedAt),
        inArray(ledgerTransaction.type, ['transfer', 'income', 'expense'])
      )
    );
  const found: Found[] = [];
  for (const loan of loans) {
    const own = values.filter(value => value.accountId === loan.accountId);
    own.slice(1).forEach((value, index) => {
      const before = own[index]!;
      const payments = moves.filter(
        move => move.accountId === loan.accountId && move.date > before.date && move.date <= value.date
      );
      // Without the payments nothing can be said about it.
      if (payments.length === 0 || daysBetween(before.date, value.date) < 25) return;
      const expected = owedOn(before.value, loan.rate!, before.date, value.date, payments);
      if (value.value - expected <= Math.max(500_00, before.value * 0.005)) return;
      found.push({
        key: `loan:${loan.accountId}:${value.date}`,
        kind: 'loan',
        spaceId: loan.spaceId,
        accountId: loan.accountId,
        name: loan.name,
        date: value.date,
        from: before.date,
        amount: value.value - expected,
        expected,
        actual: value.value,
      });
    });
  }
  const closings = await db
    .select({ accountId: asset.accountId, amount: posting.amount })
    .from(asset)
    .innerJoin(posting, and(eq(posting.transactionId, asset.closingId), eq(posting.accountId, asset.accountId)))
    .where(and(inArray(asset.accountId, ids), isNotNull(asset.closingId)));
  for (const deposit of deposits) {
    const paid = closings.find(row => row.accountId === deposit.accountId);
    const first = values.find(value => value.accountId === deposit.accountId);
    // Broken early, the bank rightly pays less.
    if (!paid || !first || !deposit.maturesOn || deposit.closedOn! < deposit.maturesOn) continue;
    const expected =
      deposit.maturityValue ??
      (deposit.rate === null ? null : depositOn(first.value, deposit.rate, first.date, deposit.maturesOn));
    const actual = -paid.amount;
    if (expected === null || expected - actual <= Math.max(50_00, expected * 0.002)) continue;
    found.push({
      key: `maturity:${deposit.accountId}`,
      kind: 'maturity',
      spaceId: deposit.spaceId,
      accountId: deposit.accountId,
      name: deposit.name,
      date: deposit.closedOn!,
      from: first.date,
      amount: expected - actual,
      expected,
      actual,
    });
  }
  return found;
}

async function checkRewards(db: Queryable, actor: Actor, filter: SpaceFilter, today: Day): Promise<Found[]> {
  return (await listRewards(db, actor, filter, today)).flatMap((card): Found[] => {
    const { last } = card;
    if (!last || last.received === null || last.earned <= 0 || last.received >= last.earned) return [];
    const actual = Math.round((last.worth * last.received) / last.earned);
    if (last.worth - actual < 10_00) return [];
    return [
      {
        key: `reward:${card.accountId}:${last.to}`,
        kind: 'reward',
        spaceId: card.spaceId,
        accountId: card.accountId,
        name: card.account,
        date: last.to,
        from: last.from,
        amount: last.worth - actual,
        expected: last.worth,
        actual,
      },
    ];
  });
}

/** Everything worth asking the bank about, newest first. Amounts are estimates. */
export async function checkBanks(db: Queryable, actor: Actor, filter: SpaceFilter, today: Day): Promise<BankCheck> {
  await requireFeature(db, 'checks');
  const all = await listAccounts(db, actor, filter);
  const accounts = all.filter(item => (item.kind === 'bank' || item.kind === 'card') && !item.foreign);
  const rows = await readRows(
    db,
    accounts.map(item => item.id),
    addMonths(today, -LOOK_BACK_MONTHS),
    today
  );
  const recent = rows.filter(row => row.date >= addDays(today, -RECENT_DAYS));
  const { found, savings } = await checkSavings(
    db,
    accounts.filter(item => item.kind === 'bank'),
    rows,
    today
  );
  const features = await readFeatures(db);
  // A fee is one finding, also when it was taken twice or went up.
  const plain = recent.filter(row => !FEE.test(row.text));
  const findings = [
    ...findFees(recent),
    ...findDoubles(plain),
    ...findDearer(rows.filter(row => !FEE.test(row.text))),
    ...found,
    ...(features.investments ? await checkAssets(db, actor, filter) : []),
    ...(features.rewards ? await checkRewards(db, actor, filter, today) : []),
  ];
  const spaceIds = [...new Set(findings.map(item => item.spaceId))];
  const done = new Set(
    spaceIds.length === 0
      ? []
      : (await db.select().from(bankCheckDone).where(inArray(bankCheckDone.spaceId, spaceIds))).map(
          row => `${row.spaceId}|${row.key}`
        )
  );
  return {
    looked: rows.length,
    savings,
    findings: findings
      .flatMap((item): BankFinding[] => {
        const account = all.find(row => row.id === item.accountId);
        // Closed deposits have no account in the list any more, but still belong to the space.
        const canEdit = account?.canEdit ?? all.some(row => row.spaceId === item.spaceId && row.canEdit);
        return [
          { ...item, account: account?.name ?? item.name, canEdit, done: done.has(`${item.spaceId}|${item.key}`) },
        ];
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.amount - a.amount || a.key.localeCompare(b.key)),
  };
}

/** Puts a finding away for everyone in the space, or takes it out again. */
export async function setFindingDone(
  db: Database,
  actor: Actor,
  { spaceId, key, done }: { spaceId: string; key: string; done: boolean }
): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    await requireFeature(tx, 'checks');
    await requireRole(tx, actor, spaceId, 'editor');
    if (done) {
      await tx.insert(bankCheckDone).values({ spaceId, key, userId: actor.userId }).onConflictDoNothing();
    } else await tx.delete(bankCheckDone).where(and(eq(bankCheckDone.spaceId, spaceId), eq(bankCheckDone.key, key)));
    await audit(tx, actor, { action: done ? 'check.done' : 'check.undone', spaceId, detail: { key } });
  });
}

export async function setSavingsRate(
  db: Database,
  actor: Actor,
  accountId: string,
  rate: number | null
): Promise<void> {
  refuseAi(actor);
  await db.transaction(async tx => {
    await requireFeature(tx, 'checks');
    const account = await writableAccount(tx, actor, accountId);
    if (account.kind !== 'bank') throw new CoreError('invalid', 'Choose a bank account.');
    const before = await pictureOf(tx, 'check.rate', account.spaceId, accountId);
    if (rate === null) await tx.delete(savingsRate).where(eq(savingsRate.accountId, accountId));
    else {
      await tx
        .insert(savingsRate)
        .values({ accountId, rate })
        .onConflictDoUpdate({ target: savingsRate.accountId, set: { rate } });
    }
    await audit(tx, actor, { action: 'check.rate', spaceId: account.spaceId, subjectId: accountId, before });
  });
}
