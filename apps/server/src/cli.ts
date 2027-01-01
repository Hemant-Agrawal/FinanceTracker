import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { Client } from 'pg';
import { FILE_NAME } from '@/backup/format';
import { describeDatabase, readBackup, restoreInto } from '@/backup/read';
import { BackupService } from '@/backup/service';
import { listLocal, RemoteStorage } from '@/backup/storage';
import { codeCipher } from '@/auth';
import { fixedAddress } from '@/http/address';
import { readConfig, type Config } from '@/config';
import { createResetLink, turnOffTwoFactor } from '@/core/access';
import { acceptLostSecret, changeSecret, countLost } from '@/core/secret-change';
import { connect, runMigrations, type Database } from '@/db/client';

const USAGE = `Commands:
  reset-password <email>   Print a link for setting a new password
  two-factor-off <email>   Turn off two-factor codes for someone who lost them
  change-secret            Move saved cards and codes from APP_SECRET_OLD to APP_SECRET. Stop the app first
  lost-secret              Go on with a new APP_SECRET when the old one is lost. Stop the app first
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
  console.log('If it does not start because of APP_SECRET, the backup was made with another one. See the readme.');
}

const entries = (count: number) =>
  `${count} saved ${count === 1 ? 'detail' : 'details'} (cards, bank details, handover notes, statements and their passwords)`;
const logins = (count: number) => `two-factor codes of ${count} ${count === 1 ? 'person' : 'people'}`;

async function moveSecret(db: Database, config: Config): Promise<void> {
  if (!config.APP_SECRET_OLD) {
    throw new Error('Put the old secret in .env as APP_SECRET_OLD, and a new one as APP_SECRET. Then run this again.');
  }
  const { vaultItems, twoFactor, unreadable } = await changeSecret(
    db,
    codeCipher,
    config.APP_SECRET_OLD,
    config.APP_SECRET
  );
  console.log(`Done. Saved again with the new secret: ${entries(vaultItems)}, and ${logins(twoFactor)}.`);
  if (unreadable > 0) console.log(`${unreadable} could not be read with either secret and were left as they are.`);
  console.log('Next: start the app, make a new backup, and remove APP_SECRET_OLD from .env.');
  console.log('Keep the old secret for as long as you keep older backups. Everyone needs to log in again.');
}

async function giveUpSecret(db: Database, config: Config): Promise<void> {
  const { vaultItems, twoFactor } = await countLost(db, codeCipher, config.APP_SECRET);
  console.log(`Without the old secret, ${entries(vaultItems)} can never be read again.`);
  console.log(`The ${logins(twoFactor)} will be turned off. All other data stays as it is.`);
  if ((await ask('Type "lost" to continue: ')) !== 'lost') {
    console.log('Stopped. Nothing was changed.');
    process.exitCode = 1;
    return;
  }
  await acceptLostSecret(db, codeCipher, config.APP_SECRET);
  console.log('\nDone. Start the app. Everyone needs to log in again.');
}

async function run([command, value]: string[]): Promise<void> {
  const needsValue =
    command === 'reset-password' || command === 'two-factor-off' || command === 'check-backup' || command === 'restore';
  const simple = ['backup', 'backups', 'change-secret', 'lost-secret'];
  if (!needsValue && !simple.includes(command ?? '')) return showUsage();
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
  } else if (command === 'change-secret' || command === 'lost-secret') {
    await runMigrations(config.DATABASE_URL);
    const { db, pool } = connect(config.DATABASE_URL);
    try {
      await (command === 'change-secret' ? moveSecret(db, config) : giveUpSecret(db, config));
    } finally {
      await pool.end();
    }
  } else {
    const { db, pool } = connect(config.DATABASE_URL);
    try {
      if (command === 'backup') {
        const result = await new BackupService(config, db, async () => null).runFromServer();
        console.log(result.message);
        if (!result.ok) process.exitCode = 1;
      } else if (command === 'two-factor-off') {
        await turnOffTwoFactor(db, value!);
        console.log('Two-factor codes are off for this login. The password still works.');
      } else {
        const link = await createResetLink(db, 'cli', fixedAddress(config), value!);
        console.log(`Open this link within 2 hours to set a new password:\n${link.url}`);
        if (!config.APP_URL) console.log('On another device, write the address of this server instead of localhost.');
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
