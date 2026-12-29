import { once } from 'node:events';
import { createWriteStream } from 'node:fs';
import { mkdir, open, rename, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { PassThrough, Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream } from 'node:stream/web';
import { createGzip } from 'node:zlib';
import { Encrypter } from 'age-encryption';
import { Client } from 'pg';
import { to as copyTo } from 'pg-copy-streams';
import {
  BACKED_UP,
  createDigest,
  FOOTER_PREFIX,
  HEADER_PREFIX,
  quote,
  type Footer,
  type Header,
} from '@/backup/format';

/** Tables ordered so that each comes after the ones it refers to. */
async function inDependencyOrder(client: Client): Promise<string[]> {
  const { rows } = await client.query<{ child: string; parent: string }>(
    `SELECT DISTINCT child.relname AS child, parent.relname AS parent
     FROM pg_constraint
     JOIN pg_class child ON child.oid = conrelid
     JOIN pg_class parent ON parent.oid = confrelid
     WHERE contype = 'f' AND conrelid <> confrelid AND connamespace = 'public'::regnamespace`
  );
  const ordered: string[] = [];
  let waiting = [...BACKED_UP];
  while (waiting.length > 0) {
    const ready = waiting.filter(table => !rows.some(row => row.child === table && waiting.includes(row.parent)));
    if (ready.length === 0) throw new Error('Tables refer to each other in a circle');
    ordered.push(...ready);
    waiting = waiting.filter(table => !ready.includes(table));
  }
  return ordered;
}

async function* dump(client: Client, createdAt: Date): AsyncGenerator<Buffer> {
  // One snapshot for every table, so entries saved while this runs cannot leave it half in.
  await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  await client.query(`SET LOCAL datestyle = 'ISO'`);
  const { rows: applied } = await client.query<{ hash: string }>(
    'SELECT hash FROM drizzle.__drizzle_migrations ORDER BY created_at'
  );
  const header: Header = { format: 1, createdAt: createdAt.toISOString(), migrations: applied.map(row => row.hash) };
  yield Buffer.from(`${HEADER_PREFIX}${JSON.stringify(header)}\n`);

  const digest = createDigest();
  const counts: Footer['rows'] = {};
  const counted = (text: string) => {
    const chunk = Buffer.from(text);
    digest.update(chunk);
    return chunk;
  };
  for (const table of await inDependencyOrder(client)) {
    const { rows: columns } = await client.query<{ name: string }>(
      `SELECT attname AS name FROM pg_attribute
       WHERE attrelid = $1::regclass AND attnum > 0 AND NOT attisdropped ORDER BY attnum`,
      [`public.${quote(table)}`]
    );
    const target = `${quote(table)} (${columns.map(column => quote(column.name)).join(', ')})`;
    yield counted(`COPY ${target} FROM stdin;\n`);
    const rows = client.query(copyTo(`COPY ${target} TO STDOUT`));
    for await (const chunk of rows as AsyncIterable<Buffer>) {
      digest.update(chunk);
      yield chunk;
    }
    counts[table] = rows.rowCount;
    yield counted('\\.\n');
  }
  await client.query('COMMIT');
  const footer: Footer = { rows: counts, sha256: digest.digest('hex') };
  yield Buffer.from(`${FOOTER_PREFIX}${JSON.stringify(footer)}\n`);
}

/**
 * Writes one encrypted backup and returns its size. It appears under its final name only once complete,
 * so a crash or a full disk never leaves something that looks like a good backup.
 */
export async function writeBackup(options: {
  databaseUrl: string;
  /** Public half of the backup key. It can lock a backup, but not open one. */
  recipient: string;
  folder: string;
  fileName: string;
  createdAt: Date;
}): Promise<number> {
  const { databaseUrl, recipient, folder, fileName, createdAt } = options;
  await mkdir(folder, { recursive: true });
  const finalPath = join(folder, fileName);
  const partialPath = `${finalPath}.partial`;
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    const encrypter = new Encrypter();
    encrypter.addRecipient(recipient);
    const compressed = new PassThrough();
    const compressing = pipeline(Readable.from(dump(client, createdAt)), createGzip(), compressed);
    // Handled below, together with the writing side.
    compressing.catch(() => {});
    const encrypted = await encrypter.encrypt(Readable.toWeb(compressed) as globalThis.ReadableStream<Uint8Array>);
    const output = createWriteStream(partialPath, { mode: 0o600 });
    await once(output, 'open');
    await Promise.all([compressing, pipeline(Readable.fromWeb(encrypted as ReadableStream), output)]);

    // Make sure it is really on the disk before giving it its final name.
    const file = await open(partialPath, 'r');
    await file.sync();
    await file.close();
    await rename(partialPath, finalPath);
    return (await stat(finalPath)).size;
  } catch (error) {
    await rm(partialPath, { force: true });
    throw error;
  } finally {
    await client.end().catch(() => {});
  }
}
