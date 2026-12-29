import { hashPassword } from 'better-auth/crypto';
import { eq } from 'drizzle-orm';
import * as access from '@/core/access';
import type { Actor } from '@/core/actor';
import { createBill, type BillInput } from '@/core/bills';
import { addEntry, createAccount } from '@/core/ledger';
import { createFamilySpace, listSpaces } from '@/core/spaces';
import { connect, runMigrations, type Database } from '@/db/client';
import { authUser } from '@/db/schema';
import { DEV_ENV, DEV_PEOPLE } from './settings';

// Always the development database, whatever DATABASE_URL is set to, so real data is never touched.
const { DATABASE_URL, APP_URL } = DEV_ENV;

async function actorFor(db: Database, email: string): Promise<Actor> {
  const [user] = await db.select({ id: authUser.id }).from(authUser).where(eq(authUser.email, email));
  return { userId: user!.id, via: 'app' };
}

const dayOf = (monthsBack: number, day: number) => {
  const now = new Date();
  const date = new Date(Date.UTC(now.getFullYear(), now.getMonth() - monthsBack, day));
  return date > now ? null : date.toISOString().slice(0, 10);
};

/** Small seeded generator, so the made-up data is the same every time. */
let state = 7;
const random = () => {
  state = (state * 1664525 + 1013904223) >>> 0;
  return state / 2 ** 32;
};

const SPENDING: [string, string, 'card' | 'bank' | 'joint', number, number][] = [
  ['Blinkit', 'Groceries', 'card', 240, 1450],
  ['Swiggy', 'Eating out', 'card', 180, 890],
  ['Namma Metro', 'Travel', 'bank', 30, 90],
  ['Indian Oil', 'Fuel', 'card', 800, 2200],
  ['Apollo Pharmacy', 'Health', 'bank', 150, 1200],
  ['Nandini Milk', 'Groceries', 'joint', 60, 180],
  ['DMart', 'Groceries', 'joint', 900, 3800],
  ['Amazon', 'Shopping', 'card', 299, 3499],
  ['BookMyShow', 'Fun', 'card', 300, 1200],
];

async function seed(db: Database) {
  if (!(await access.needsSetup(db))) {
    console.log('The development database already has people in it. Nothing was changed.');
    return;
  }
  const code = new access.SetupCode();
  await access.createFirstAdmin(db, code, code.value, DEV_PEOPLE.admin, hashPassword);
  const asha = await actorFor(db, DEV_PEOPLE.admin.email);
  const family = await createFamilySpace(db, asha, 'Family');
  const invite = await access.createInvite(db, asha, APP_URL, { spaceId: family.id, role: 'viewer' });
  await access.joinWithInvite(db, new URL(invite.url).hash.slice(1), DEV_PEOPLE.member, hashPassword);

  const own = (await listSpaces(db, asha)).find(item => item.kind === 'private')!.id;
  const date = dayOf(5, 1)!;
  const open = (spaceId: string, name: string, kind: 'bank' | 'card' | 'investment', rupees: number) =>
    createAccount(db, asha, { spaceId, name, kind, holder: 'Asha', openingBalance: rupees * 100, date });
  const accounts = {
    bank: await open(own, 'HDFC Savings', 'bank', 60_000),
    card: await open(own, 'ICICI Credit Card', 'card', -8_000),
    funds: await open(own, 'Mutual funds', 'investment', 14_00_000),
    joint: await open(family.id, 'SBI Joint', 'bank', 90_000),
  };

  for (let back = 5; back >= 0; back--) {
    const add = async (day: number, entry: Omit<Parameters<typeof addEntry>[2], 'date'>) => {
      const on = dayOf(back, day);
      if (on) await addEntry(db, asha, { ...entry, date: on });
    };
    const bank = accounts.bank;
    await add(1, { type: 'income', accountId: bank, category: 'Salary', amount: 1_45_000_00, description: 'Salary' });
    await add(2, { type: 'expense', accountId: bank, category: 'Home', amount: 32_000_00, description: 'Rent' });
    await add(5, {
      type: 'transfer',
      accountId: bank,
      toAccountId: accounts.funds,
      amount: 15_000_00,
      description: 'Flexi Cap SIP',
    });
    await add(12, {
      type: 'expense',
      accountId: bank,
      category: 'Bills',
      amount: 1_179_00,
      description: 'Airtel Fiber',
    });
    await add(20, {
      type: 'transfer',
      accountId: bank,
      toAccountId: accounts.card,
      amount: 24_000_00,
      description: 'Card payment',
    });
    for (let n = 0; n < 30; n++) {
      const [description, category, from, low, high] = SPENDING[Math.floor(random() * SPENDING.length)]!;
      const amount = Math.round(low + random() * (high - low)) * 100;
      await add(1 + Math.floor(random() * 28), {
        type: 'expense',
        accountId: accounts[from],
        category,
        amount,
        description,
      });
    }
  }
  const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
  const bill = (details: Pick<BillInput, 'name' | 'kind' | 'amount' | 'accountId' | 'nextDue'> & Partial<BillInput>) =>
    createBill(db, asha, {
      category: 'Bills',
      frequency: 'monthly',
      endDate: null,
      remindDaysBefore: 3,
      responsibleId: asha.userId,
      ...details,
    });
  await bill({
    name: 'BESCOM electricity',
    kind: 'bill',
    amount: 1_840_00,
    accountId: accounts.joint,
    nextDue: inDays(-1),
  });
  await bill({
    name: 'UTI Nifty 50 SIP',
    kind: 'sip',
    amount: 10_000_00,
    accountId: accounts.bank,
    toAccountId: accounts.funds,
    nextDue: inDays(1),
  });
  await bill({ name: 'Car loan', kind: 'emi', amount: 1_15_000_00, accountId: accounts.joint, nextDue: inDays(4) });
  await bill({
    name: 'LIC premium',
    kind: 'insurance',
    amount: 14_500_00,
    accountId: accounts.bank,
    frequency: 'yearly',
    nextDue: inDays(40),
  });
  console.log('Added made-up people and money. Their logins are in apps/server/dev/settings.ts.');
}

await runMigrations(DATABASE_URL);
const { db, pool } = connect(DATABASE_URL);
await seed(db);
await pool.end();
