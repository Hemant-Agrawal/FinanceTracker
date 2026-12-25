import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';
import { DEV_DATABASE } from './settings';

/** Local Postgres for development, kept in apps/server/.data. Delete that folder to start fresh. */
const databaseDir = fileURLToPath(new URL('../.data', import.meta.url));
const isNew = !existsSync(databaseDir);
const postgres = new EmbeddedPostgres({
  ...DEV_DATABASE,
  databaseDir,
  persistent: true,
  // Only this computer can connect.
  postgresFlags: ['-c', 'listen_addresses=127.0.0.1'],
  onLog: () => {},
});

if (isNew) await postgres.initialise();
await postgres.start();
if (isNew) await postgres.createDatabase('financetracker');
console.log(`Development database on port ${DEV_DATABASE.port}`);
