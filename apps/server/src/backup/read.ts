import { createReadStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
import type { ReadableStream } from 'node:stream/web';
import { createGunzip } from 'node:zlib';
import { Decrypter } from 'age-encryption';
import type { Client } from 'pg';
import { from as copyFrom } from 'pg-copy-streams';
import {
  ALL_TABLES,
  BACKED_UP,
  createDigest,
  FOOTER_PREFIX,
  footerSchema,
  HEADER_PREFIX,
  headerSchema,
  quote,
  type Footer,
  type Header,
} from '@/backup/format';
import { MIGRATION_LOCK, readMigrations } from '@/db/client';

/** A problem with the backup or the key, worded for the person restoring. */
export class RestoreError extends Error {}

export interface BackupContents {
  header: Header;
  footer: Footer;
}

async function* linesOf(path: string, key: string): AsyncGenerator<Buffer> {
  const decrypter = new Decrypter();
  try {
    decrypter.addIdentity(key.trim());
  } catch {
    throw new RestoreError('That is not a backup key. It starts with AGE-SECRET-KEY-1.');
  }
  let plain: ReadableStream;
  try {
    const file = Readable.toWeb(createReadStream(path)) as globalThis.ReadableStream<Uint8Array>;
    plain = (await decrypter.decrypt(file)) as ReadableStream;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') throw new RestoreError('The backup file is missing.');
    throw new RestoreError('This key does not open this backup, or the file is damaged.');
  }
  const unzipped = createGunzip();
  const decrypting = pipeline(Readable.fromWeb(plain), unzipped);
  decrypting.catch(() => {});
  try {
    // A line with a file in it is spread over hundreds of chunks, so they are only put together at its end.
    let rest: Buffer[] = [];
    for await (const chunk of unzipped as AsyncIterable<Buffer>) {
      let start = 0;
      for (let end = chunk.indexOf(10); end !== -1; end = chunk.indexOf(10, start)) {
        const last = chunk.subarray(start, end + 1);
        yield rest.length > 0 ? Buffer.concat([...rest, last]) : last;
        rest = [];
        start = end + 1;
      }
      if (start < chunk.length) rest.push(chunk.subarray(start));
    }
    await decrypting;
    if (rest.length > 0) yield Buffer.concat(rest);
  } catch {
    throw new RestoreError('The backup is damaged. Use another one.');
  }
}

/**
 * Reads a backup from start to end and checks it. With `onTable`, also hands over the rows of each table.
 * That function must read all the rows it is given.
 */
export async function readBackup(
  path: string,
  key: string,
  onHeader?: (header: Header) => Promise<void>,
  onTable?: (table: string, copyStatement: string, rows: AsyncGenerator<Buffer>) => Promise<number>
): Promise<BackupContents> {
  const lines = linesOf(path, key);
  const damaged = () => new RestoreError('The backup is incomplete or damaged. Use another one.');
  const next = async () => {
    const { value, done } = await lines.next();
    if (done) throw damaged();
    return value;
  };
  try {
    const first = (await next()).toString();
    if (!first.startsWith(HEADER_PREFIX)) throw new RestoreError('This file is not a RicheButler backup.');
    const header = headerSchema.safeParse(JSON.parse(first.slice(HEADER_PREFIX.length)));
    if (!header.success)
      throw new RestoreError('This backup was made by a newer version. Update the app, then try again.');
    await onHeader?.(header.data);

    const digest = createDigest();
    const counts: Footer['rows'] = {};
    for (;;) {
      const line = await next();
      const text = line.toString();
      if (text.startsWith(FOOTER_PREFIX)) {
        const footer = footerSchema.parse(JSON.parse(text.slice(FOOTER_PREFIX.length)));
        const sameRows = JSON.stringify(footer.rows) === JSON.stringify(counts);
        if (footer.sha256 !== digest.digest('hex') || !sameRows) throw damaged();
        return { header: header.data, footer };
      }
      digest.update(line);
      const table = /^COPY "(\w+)" \(("\w+"(?:, "\w+")*)\) FROM stdin;\n$/.exec(text)?.[1];
      if (!table || table in counts) throw damaged();

      let count = 0;
      const rows = (async function* () {
        for (;;) {
          const row = await next();
          digest.update(row);
          if (row.length === 3 && row.toString() === '\\.\n') return;
          count++;
          yield row;
        }
      })();
      if (onTable) {
        const saved = await onTable(table, text.trim(), rows);
        if (saved !== count) throw new Error(`Saved ${saved} of ${count} rows into ${table}`);
      } else {
        while (!(await rows.next()).done);
      }
      counts[table] = count;
    }
  } finally {
    await lines.return(undefined);
  }
}

/** Created by the migrations, and removed together with the tables before a restore. */
const OUR_FUNCTIONS = [
  'check_transaction_balances',
  'refuse_audit_change',
  'refuse_history_change',
  'keep_account_locks',
  'check_account_lock',
];

export async function describeDatabase(client: Client): Promise<{ people: number; transactions: number } | null> {
  const { rows } = await client.query<{ exists: boolean }>(
    `SELECT to_regclass('public.auth_user') IS NOT NULL AS exists`
  );
  if (!rows[0]!.exists) return null;
  const count = async (table: string) => Number((await client.query(`SELECT count(*) FROM ${table}`)).rows[0].count);
  return { people: await count('auth_user'), transactions: await count('ledger_transaction') };
}

/**
 * Replaces this app's data with the backup. Everything happens in one database transaction: if any step fails,
 * what was there before is untouched. Tables of other apps in the same database are never touched.
 */
export async function restoreInto(
  client: Client,
  path: string,
  key: string,
  waitSeconds = 10
): Promise<BackupContents> {
  const migrations = readMigrations();
  try {
    await client.query('BEGIN');
    // Waiting forever for a running app to let go would look like a hang.
    await client.query(`SET LOCAL lock_timeout = '${waitSeconds}s'`);
    await client.query('SELECT pg_advisory_xact_lock($1)', [MIGRATION_LOCK]);

    const contents = await readBackup(
      path,
      key,
      async header => {
        const known = header.migrations.every((hash, index) => migrations[index]?.hash === hash);
        if (!known) throw new RestoreError('This backup was made by a newer version. Update the app, then try again.');
        await client.query(`DROP TABLE IF EXISTS ${ALL_TABLES.map(quote).join(', ')} CASCADE`);
        for (const name of OUR_FUNCTIONS) await client.query(`DROP FUNCTION IF EXISTS ${quote(name)}`);
        await client.query('CREATE SCHEMA IF NOT EXISTS drizzle');
        await client.query('DROP TABLE IF EXISTS drizzle.__drizzle_migrations');
        await client.query(
          'CREATE TABLE drizzle.__drizzle_migrations (id SERIAL PRIMARY KEY, hash text NOT NULL, created_at bigint)'
        );
        // Rebuild the tables exactly as they were then. Newer migrations run on top afterwards.
        for (const migration of migrations.slice(0, header.migrations.length)) {
          for (const statement of migration.sql) await client.query(statement);
          await client.query('INSERT INTO drizzle.__drizzle_migrations (hash, created_at) VALUES ($1, $2)', [
            migration.hash,
            migration.folderMillis,
          ]);
        }
      },
      async (table, statement, rows) => {
        if (!BACKED_UP.includes(table))
          throw new RestoreError(`The backup holds a table this version does not know: ${table}`);
        const target = client.query(copyFrom(statement));
        await pipeline(Readable.from(rows), target);
        return target.rowCount;
      }
    );

    // Numbered rows were restored with their old numbers, so counting has to continue after them.
    const { rows: numbered } = await client.query<{ table: string; column: string }>(
      `SELECT table_name AS table, column_name AS column FROM information_schema.columns
       WHERE table_schema = 'public' AND is_identity = 'YES' AND table_name = ANY($1)`,
      [BACKED_UP]
    );
    for (const { table, column } of numbered) {
      await client.query(
        `SELECT setval(pg_get_serial_sequence($1, $2), coalesce(max(${quote(column)}), 0) + 1, false) FROM ${quote(table)}`,
        [quote(table), column]
      );
    }
    await client.query(`INSERT INTO audit_log (via, action, detail) VALUES ('cli', 'server.restore', $1)`, [
      { backupFrom: contents.header.createdAt },
    ]);
    await client.query('COMMIT');
    return contents;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    if ((error as { code?: string }).code === '55P03') {
      throw new RestoreError('The database is in use. Stop the app first, then try again. Nothing was changed.');
    }
    throw error;
  }
}
