import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readMigrationFiles, type MigrationMeta } from 'drizzle-orm/migrator';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Client, Pool } from 'pg';
import * as schema from '@/db/schema';

export type Database = NodePgDatabase<typeof schema>;
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];
/** Anything a query can run on: the pool, or an open database transaction. */
export type Queryable = Database | Transaction;

/** Any fixed number works, as long as nothing else in the database uses it. */
export const MIGRATION_LOCK = 7_264_901;

export function connect(url: string): { db: Database; pool: Pool } {
  const pool = new Pool({
    connectionString: url,
    max: 10,
    // Better a clear error than requests that pile up behind one that never ends.
    connectionTimeoutMillis: 10_000,
    statement_timeout: 60_000,
    idle_in_transaction_session_timeout: 60_000,
  });
  // A dropped idle connection is replaced by the pool. Without a listener it would crash the server.
  pool.on('error', error => console.error('Database connection lost:', error.message));
  return { db: drizzle(pool, { schema }), pool };
}

function migrationsFolder(): string {
  // One level up from dist/ when built, two from src/db/ when not.
  const folder = ['../drizzle', '../../drizzle']
    .map(path => fileURLToPath(new URL(path, import.meta.url)))
    .find(existsSync);
  if (!folder) throw new Error('Migration files are missing');
  return folder;
}

export function readMigrations(): MigrationMeta[] {
  return readMigrationFiles({ migrationsFolder: migrationsFolder() });
}

/** Applies pending migrations. A lock makes a second server starting at the same time wait its turn. */
export async function runMigrations(url: string): Promise<void> {
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    await client.query('SELECT pg_advisory_lock($1)', [MIGRATION_LOCK]);
    await migrate(drizzle(client), { migrationsFolder: migrationsFolder() });
  } finally {
    // Closing the connection also releases the lock.
    await client.end();
  }
}
