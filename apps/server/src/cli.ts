import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { Client } from 'pg';
import { FILE_NAME } from '@/backup/format';
import { describeDatabase, readBackup, restoreInto } from '@/backup/read';
import { BackupService } from '@/backup/service';
import { listLocal, RemoteStorage } from '@/backup/storage';
import { readConfig, type Config } from '@/config';
import { createResetLink, turnOffTwoFactor } from '@/core/access';
import { connect, runMigrations } from '@/db/client';

const USAGE = `Commands:
  reset-password <email>   Print a link for setting a new password
  two-factor-off <email>   Turn off two-factor codes for someone who lost them
  backup                   Make a backup now
  backups                  List backups, newest first
  check-backup <file>      Check that a backup is complete and your key opens it
  restore <file>           Replace all data with a backup. Stop the app first

<file> is a name from the list, or "latest".`;

/** One reader for all questions. A new one each time would lose answers that were piped in together. */
const answers = createInterface({ input: process.stdin });
const lines = answers[Symbol.asyncIterator]();

async function ask(question: string): Promise<string> {
  process.stdout.write(question);
  const { value, done } = await lines.next();
  return done ? '' : value.trim();
}

const askForKey = () => ask('Backup key (starts with AGE-SECRET-KEY-1): ');

/** Finds a backup on this server or off it, and gives its path to `use`. A download is removed afterwards. */
async function withBackup(config: Config, wanted: string, use: (path: string) => Promise<void>): Promise<void> {
  const local = await listLocal(config.BACKUP_DIR);
  const remote = RemoteStorage.from(config);
  const name = wanted === 'latest' ? [...local, ...((await remote?.list()) ?? [])].sort().at(-1) : wanted;
  if (!name) throw new Error('There are no backups.');
  // Also stops a name from pointing outside the backup folder.
  if (!FILE_NAME.test(name)) throw new Error('That is not a backup name. See the list with: backups');
  console.log(`Using ${name}`);
  if (local.includes(name)) return use(join(config.BACKUP_DIR, name));
  if (!remote) throw new Error('That backup is not in the backup folder.');

  const folder = await mkdtemp(join(tmpdir(), 'financetracker-'));
  try {
    await remote.download(name, join(folder, name));
    await use(join(folder, name));
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

const amounts = (people: number, transactions: number) =>
  `${people} ${people === 1 ? 'person' : 'people'} and ${transactions} transactions`;

async function restore(config: Config, path: string): Promise<void> {
  const key = await askForKey();
  // Read all of it first. A damaged file or wrong key must be found before anything is replaced.
  const { header, footer } = await readBackup(path, key);
  const { auth_user: people = 0, ledger_transaction: transactions = 0 } = footer.rows;
  console.log(`\nThe backup from ${header.createdAt} holds ${amounts(people, transactions)}.`);

  const client = new Client({ connectionString: config.DATABASE_URL });
  await client.connect();
  try {
    const current = await describeDatabase(client);
    if (current && current.people > 0) {
      console.log(`The database now holds ${amounts(current.people, current.transactions)}.`);
      console.log('Restoring permanently replaces all of it. This cannot be undone.');
      if ((await ask('Type "replace" to continue: ')) !== 'replace') {
        console.log('Stopped. Nothing was changed.');
        process.exitCode = 1;
        return;
      }
    }
    await restoreInto(client, path, key);
  } finally {
    await client.end();
  }
  await runMigrations(config.DATABASE_URL);
  console.log('Restored. Start the app again. Everyone needs to log in again.');
}

async function run([command, value]: string[]): Promise<void> {
  const needsValue =
    command === 'reset-password' || command === 'two-factor-off' || command === 'check-backup' || command === 'restore';
  if (!needsValue && command !== 'backup' && command !== 'backups') return showUsage();
  if (needsValue && !value) return showUsage();
  const config = readConfig();

  if (command === 'backups') {
    const local = await listLocal(config.BACKUP_DIR);
    const remote = (await RemoteStorage.from(config)?.list()) ?? [];
    const names = [...new Set([...local, ...remote])].sort().reverse();
    for (const name of names) {
      const places = [local.includes(name) && 'this server', remote.includes(name) && 'off-server'].filter(Boolean);
      console.log(`${name}  (${places.join(', ')})`);
    }
    if (names.length === 0) console.log('There are no backups.');
  } else if (command === 'check-backup') {
    await withBackup(config, value!, async path => {
      const { header, footer } = await readBackup(path, await askForKey());
      const { auth_user: people = 0, ledger_transaction: transactions = 0 } = footer.rows;
      console.log(`\nGood. Made ${header.createdAt}, holds ${amounts(people, transactions)}.`);
    });
  } else if (command === 'restore') {
    await withBackup(config, value!, path => restore(config, path));
  } else {
    const { db, pool } = connect(config.DATABASE_URL);
    try {
      if (command === 'backup') {
        const result = await new BackupService(config, db, null).runFromServer();
        console.log(result.message);
        if (!result.ok) process.exitCode = 1;
      } else if (command === 'two-factor-off') {
        await turnOffTwoFactor(db, value!);
        console.log('Two-factor codes are off for this login. The password still works.');
      } else {
        const link = await createResetLink(db, 'cli', config.APP_URL, value!);
        console.log(`Open this link within 2 hours to set a new password:\n${link.url}`);
      }
    } finally {
      await pool.end();
    }
  }
}

function showUsage(): void {
  console.log(USAGE);
  process.exitCode = 1;
}

run(process.argv.slice(2))
  .catch((error: unknown) => {
    console.error(`\n${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  })
  .finally(() => answers.close());
