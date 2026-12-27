import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';
import { Client } from 'pg';
import * as access from '@/core/access';
import type { Actor } from '@/core/actor';
import { listBudgets } from '@/core/budgets';
import { exportTransactions } from '@/core/export';
import { addEntry, createAccount, listAccounts, listTransactions } from '@/core/ledger';
import { getNetWorth } from '@/core/net-worth';
import { spendingReport } from '@/core/report';
import { listSpaces } from '@/core/spaces';
import { getToday } from '@/core/today';
import { connect, runMigrations, type Database } from '@/db/client';

// Measures the slowest screens with far more data than one family makes, in a throwaway database.
// Run with: npm run measure -w @financetracker/server

/** One big space, and many others around it that must not slow it down. */
const HEAVY = 100_000;
const OTHERS = { spaces: 1000, each: 500 };
const TODAY = '2026-12-27';
const ROUNDS = 20;

const run = process.argv.includes('--random-ids') ? 'random' : 'ordered';
/** Ids as they would have been made on the day of the transaction. */
const ID = run === 'random' ? 'gen_random_uuid()' : 'uuidv7((day + clock) - now())';

async function fill(url: string, heavySpace: string, bank: string, userId: string): Promise<void> {
  const client = new Client({ connectionString: url });
  await client.connect();
  // Only here: the balance of every row is right by design, and checking a million of them takes minutes.
  await client.query("SET session_replication_role = 'replica'");
  await client.query(
    `INSERT INTO space (kind, name) SELECT 'private', 'Other ' || n FROM generate_series(1, ${OTHERS.spaces}) n`
  );
  await client.query(
    `INSERT INTO ledger_account (space_id, name, kind) SELECT id, 'Bank', 'bank' FROM space WHERE name LIKE 'Other %'`
  );
  await client.query(
    `INSERT INTO ledger_account (space_id, name, kind, standard_name) SELECT id, 'Groceries', 'expense', 'Groceries' FROM space WHERE name LIKE 'Other %'`
  );
  await client.query(`
    CREATE TEMP TABLE plan AS
    SELECT ${ID} AS id, * FROM (
      SELECT space_id, bank, category, DATE '2016-12-28' + (random() * 3650)::int AS day, random() * interval '1 day' AS clock,
        (100 + random() * 500000)::bigint AS amount, 'Shop ' || (random() * 300)::int AS description
      FROM (
        SELECT '${heavySpace}'::uuid AS space_id, '${bank}'::uuid AS bank,
          (SELECT array_agg(id) FROM ledger_account WHERE space_id = '${heavySpace}' AND kind = 'expense') AS categories, n
        FROM generate_series(1, ${HEAVY}) n
        UNION ALL
        SELECT s.id, (SELECT id FROM ledger_account WHERE space_id = s.id AND kind = 'bank'),
          (SELECT array_agg(id) FROM ledger_account WHERE space_id = s.id AND kind = 'expense'), n
        FROM space s, generate_series(1, ${OTHERS.each}) n WHERE s.name LIKE 'Other %'
      ) source, LATERAL (SELECT categories[1 + (n % array_length(categories, 1))] AS category) c
    ) made ORDER BY day, clock`);
  const started = performance.now();
  await client.query(`INSERT INTO ledger_transaction (id, space_id, date, description, type, added_by, created_by, created_at)
    SELECT id, space_id, day, description, 'expense', 'user', '${userId}', day + clock FROM plan`);
  await client.query(`INSERT INTO posting (transaction_id, position, space_id, account_id, amount)
    SELECT id, side, space_id, CASE side WHEN 0 THEN bank ELSE category END, CASE side WHEN 0 THEN -amount ELSE amount END
    FROM plan, generate_series(0, 1) side`);
  console.log(`Filled in ${((performance.now() - started) / 1000).toFixed(1)} s`);
  const search = await client.query(
    "SELECT pg_size_pretty(pg_relation_size(to_regclass('ledger_transaction_search'))) AS size"
  );
  console.log(`Search index: ${search.rows[0].size ?? 'none'}`);
  await client.query('VACUUM ANALYZE');
  const { rows } = await client.query(`
    SELECT relname AS table, pg_size_pretty(pg_relation_size(relid)) AS rows, pg_size_pretty(pg_indexes_size(relid)) AS indexes
    FROM pg_stat_user_tables WHERE relname IN ('ledger_transaction', 'posting')`);
  console.table(rows);
  await client.end();
}

async function measure(db: Database, actor: Actor, space: string, bank: string): Promise<void> {
  const list = { space, search: '', type: 'all', sort: 'date', direction: 'desc', page: 1, pageSize: 25 } as const;
  const screens: Record<string, () => Promise<unknown>> = {
    Today: () => getToday(db, actor, space, TODAY),
    Accounts: () => listAccounts(db, actor, space),
    'Net worth': () => getNetWorth(db, actor, space),
    Budgets: () => listBudgets(db, actor, space, TODAY),
    'Transactions, first page': () => listTransactions(db, actor, list),
    'Transactions, last page': () => listTransactions(db, actor, { ...list, page: 1_000_000 }),
    'Search, one shop': () => listTransactions(db, actor, { ...list, search: 'shop 42' }),
    'Search, every shop': () => listTransactions(db, actor, { ...list, search: 'shop' }),
    'Search, not there': () => listTransactions(db, actor, { ...list, search: 'zebra' }),
    'Search, a category': () => listTransactions(db, actor, { ...list, search: 'groceries' }),
    'Search, two letters': () => listTransactions(db, actor, { ...list, search: '42' }),
    'Category of a month': () =>
      listTransactions(db, actor, { ...list, category: 'Groceries', from: '2026-11-01', to: '2026-11-30' }),
    'Report, month': () => spendingReport(db, actor, { space, period: 'month', day: TODAY, today: TODAY }),
    'Report, year': () => spendingReport(db, actor, { space, period: 'fy', day: TODAY, today: TODAY }),
    'Add an expense': () =>
      addEntry(db, actor, {
        type: 'expense',
        accountId: bank,
        category: 'Groceries',
        amount: 100_00,
        date: TODAY,
        description: 'Milk',
      }),
  };
  const results: Record<string, { 'usual ms': number; 'slowest ms': number }> = {};
  for (const [name, load] of Object.entries(screens)) {
    const times: number[] = [];
    await load();
    for (let round = 0; round < ROUNDS; round++) {
      const started = performance.now();
      await load();
      times.push(performance.now() - started);
    }
    times.sort((a, b) => a - b);
    results[name] = {
      'usual ms': Number(times[ROUNDS / 2]!.toFixed(1)),
      'slowest ms': Number(times.at(-1)!.toFixed(1)),
    };
  }
  const started = performance.now();
  const csv = await exportTransactions(db, actor);
  const seconds = performance.now() - started;
  results['Export as CSV'] = { 'usual ms': Math.round(seconds), 'slowest ms': Math.round(seconds) };
  console.table(results);
  console.log(
    `CSV of ${(csv.length / 1e6).toFixed(1)} MB. Memory in use: ${Math.round(process.memoryUsage().rss / 1e6)} MB`
  );
}

const folder = await mkdtemp(join(tmpdir(), 'financetracker-measure-'));
const port = 5441 + Math.floor(Math.random() * 500);
const postgres = new EmbeddedPostgres({
  databaseDir: join(folder, 'data'),
  user: 'postgres',
  password: 'postgres',
  port,
  persistent: false,
  onLog: () => {},
});
await postgres.initialise();
await postgres.start();
try {
  await postgres.createDatabase('measure');
  const url = `postgres://postgres:postgres@127.0.0.1:${port}/measure`;
  await runMigrations(url);
  const { db, pool } = connect(url);
  const code = new access.SetupCode();
  const person = { name: 'Asha', email: 'asha@example.test', password: 'not a real password' };
  await access.createFirstAdmin(db, code, code.value, person, async () => 'none');
  const actor: Actor = { userId: (await db.query.authUser.findFirst())!.id, via: 'app' };
  const space = (await listSpaces(db, actor))[0]!.id;
  const account = { spaceId: space, holder: null, openingBalance: 0, date: '2016-12-01' };
  const bank = await createAccount(db, actor, { ...account, name: 'Bank', kind: 'bank' });
  console.log(`Ids: ${run}. ${HEAVY} transactions in one space, ${OTHERS.spaces * OTHERS.each} in others.`);
  await fill(url, space, bank, actor.userId);
  await measure(db, actor, space, bank);
  await pool.end();
} finally {
  await postgres.stop();
  await rm(folder, { recursive: true, force: true });
}
