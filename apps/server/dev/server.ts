import { connect as openSocket } from 'node:net';
import { setTimeout as wait } from 'node:timers/promises';
import { Client } from 'pg';
import { DEV_ENV } from './settings';

// Always these values, so a DATABASE_URL or PORT left in the terminal cannot point development elsewhere.
Object.assign(process.env, DEV_ENV);

/** The database starts alongside this server, so give it a moment. */
async function databaseIsReady(): Promise<boolean> {
  const { hostname, port } = new URL(DEV_ENV.DATABASE_URL);
  const open = await new Promise<boolean>(resolve => {
    const socket = openSocket(Number(port || 5432), hostname, () => {
      socket.destroy();
      resolve(true);
    }).on('error', () => resolve(false));
  });
  if (!open) return false;
  const client = new Client({ connectionString: DEV_ENV.DATABASE_URL });
  try {
    await client.connect();
    return true;
  } catch {
    return false;
  } finally {
    await client.end().catch(() => {});
  }
}

for (let attempt = 0; attempt < 60 && !(await databaseIsReady()); attempt++) await wait(500);
await import('@/main');
