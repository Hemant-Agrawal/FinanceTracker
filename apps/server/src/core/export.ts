import type { Day, Transaction } from '@richebutler/contract';
import { eq } from 'drizzle-orm';
import { audit, refuseAi, type Actor } from '@/core/actor';
import { listAssets, listAssetValues } from '@/core/assets';
import { listBills } from '@/core/bills';
import { listBudgets } from '@/core/budgets';
import { listAllCategories } from '@/core/categories';
import { decimalsOf, RUPEE } from '@/core/currency';
import { readFeatures } from '@/core/features';
import { listGoalEntries, listGoals } from '@/core/goals';
import { getPortfolio, listHoldingEntries } from '@/core/holdings';
import { eachTransaction, listAccounts } from '@/core/ledger';
import { listRewardEntries, listRewards } from '@/core/rewards';
import { listSpaces, visibleSpaces } from '@/core/spaces';
import { getGroup, listGroups, listShared } from '@/core/splitting';
import type { Database, Queryable } from '@/db/client';
import { authUser } from '@/db/schema';

// People take their own data with them: everything they can see in the app, and nothing more. Cards and bank details
// stay out, because a file in the downloads folder would undo their encryption.

const PAGE = 500;

async function allTransactions(db: Queryable, actor: Actor): Promise<Transaction[]> {
  const spaceIds = await visibleSpaces(db, actor, 'all');
  const rows: Transaction[] = [];
  for await (const chunk of eachTransaction(db, actor, spaceIds)) rows.push(...chunk);
  return rows;
}

/** Runs the reads on one state of the database, so nothing is twice in the file or missing when someone adds more. */
async function snapshot<T>(db: Database, actor: Actor, kind: string, read: (tx: Queryable) => Promise<T>): Promise<T> {
  refuseAi(actor);
  return db.transaction(
    async tx => {
      const result = await read(tx);
      await audit(tx, actor, { action: 'data.export', detail: { kind } });
      return result;
    },
    { isolationLevel: 'repeatable read' }
  );
}

/** A decimal number as text. Worked out on the digits, so no rounding can creep in. */
export function decimal(amount: number, currency = RUPEE): string {
  const decimals = decimalsOf(currency);
  const digits = String(Math.abs(amount)).padStart(decimals + 1, '0');
  const whole = digits.slice(0, digits.length - decimals);
  return `${amount < 0 ? '-' : ''}${whole}${decimals ? `.${digits.slice(-decimals)}` : ''}`;
}

/** Quotes a text. Banks and shops write some of them, and spreadsheets would run one that starts like a formula. */
export function csvText(text: string): string {
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

const COLUMNS = [
  'Date',
  'Description',
  'Type',
  'Amount in rupees',
  'Account amount',
  'Account currency',
  'Account',
  'Category',
  'To account',
  'Arrived',
  'Arrived currency',
  'Space',
  'Added by',
  'Bank text',
  'Tags',
];

export function exportTransactions(db: Database, actor: Actor): Promise<string> {
  return snapshot(db, actor, 'csv', async tx => {
    const spaces = new Map((await listSpaces(tx, actor)).map(item => [item.id, item.name]));
    const lines = (await allTransactions(tx, actor)).map(row => {
      const own = row.foreign ?? { currency: RUPEE, amount: row.amount };
      const arrived = row.received ?? { currency: RUPEE, amount: row.amount };
      const isTransfer = row.type === 'transfer';
      return [
        row.date,
        csvText(row.description),
        row.type,
        decimal(row.amount),
        decimal(own.amount, own.currency),
        own.currency,
        csvText(row.account),
        isTransfer
          ? ''
          : csvText(row.parts?.map(part => `${part.category} ${decimal(part.amount)}`).join('; ') ?? row.category),
        isTransfer ? csvText(row.category) : '',
        isTransfer ? decimal(arrived.amount, arrived.currency) : '',
        isTransfer ? arrived.currency : '',
        csvText(spaces.get(row.spaceId) ?? ''),
        csvText(row.addedByName),
        csvText(row.bankText ?? ''),
        csvText(row.tags.join('; ')),
      ].join(',');
    });
    // The mark at the start tells Excel that Hindi and ₹ are UTF-8.
    return `\uFEFF${[COLUMNS.join(','), ...lines].join('\r\n')}\r\n`;
  });
}

export function exportEverything(db: Database, actor: Actor, today: Day): Promise<object> {
  return snapshot(db, actor, 'json', async tx => {
    const [person] = await tx
      .select({ name: authUser.name, email: authUser.email })
      .from(authUser)
      .where(eq(authUser.id, actor.userId));
    const spaces = await listSpaces(tx, actor);
    const categories = [];
    for (const space of spaces) {
      const own = await listAllCategories(tx, actor, space.id);
      categories.push(...own.map(item => ({ spaceId: space.id, ...item })));
    }
    const holdings = [];
    for (const item of (await getPortfolio(tx, actor, 'all')).holdings) {
      holdings.push({ ...item, entries: await listHoldingEntries(tx, actor, item.id) });
    }
    const assets = [];
    for (const item of await listAssets(tx, actor, 'all')) {
      assets.push({ ...item, values: await listAssetValues(tx, actor, item.accountId) });
    }
    const goals = [];
    for (const item of await listGoals(tx, actor, 'all', today)) {
      goals.push({ ...item, entries: await listGoalEntries(tx, actor, item.id) });
    }
    const rewards = [];
    if ((await readFeatures(tx)).rewards) {
      for (const card of await listRewards(tx, actor, 'all', today)) {
        if (card.plan) rewards.push({ ...card, entries: await listRewardEntries(tx, actor, card.accountId) });
      }
    }
    const groups = [];
    if ((await readFeatures(tx)).splitting) {
      for (const { id } of await listGroups(tx, actor)) {
        const entries = [];
        for (let page = 1; ; page++) {
          const found = await listShared(tx, actor, id, { page, pageSize: PAGE });
          entries.push(...found.rows);
          if (page >= found.pageCount) break;
        }
        groups.push({ ...(await getGroup(tx, actor, id)), entries });
      }
    }
    return {
      format: 1,
      exportedOn: today,
      notes: {
        amounts:
          'Whole paise, so 12550 is 125.50 rupees. Amounts with a currency next to them are in the smallest coin of that currency, with `decimals` telling how many there are.',
        units: 'Units and prices of investments have 4 decimals, as a whole number. Exchange rates have 6.',
        leftOut: 'Cards, bank details and attached files are not in this file.',
      },
      person,
      spaces,
      accounts: await listAccounts(tx, actor, 'all'),
      categories,
      transactions: await allTransactions(tx, actor),
      bills: await listBills(tx, actor, 'all'),
      budgets: await listBudgets(tx, actor, 'all', today),
      rewards,
      goals,
      holdings,
      assets,
      groups,
    };
  });
}
