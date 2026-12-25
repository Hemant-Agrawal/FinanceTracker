import { readConfig } from '@/config';
import { createResetLink } from '@/core/access';
import { connect } from '@/db/client';

/** For someone with access to the server, such as an admin who is locked out. */
async function run([command, email]: string[]) {
  if (command !== 'reset-password' || !email) {
    console.log('Usage: reset-password <email>');
    process.exitCode = 1;
    return;
  }
  const config = readConfig();
  const { db, pool } = connect(config.DATABASE_URL);
  try {
    const link = await createResetLink(db, 'cli', config.APP_URL, email);
    console.log(`Open this link within 2 hours to set a new password:\n${link.url}`);
  } finally {
    await pool.end();
  }
}

run(process.argv.slice(2)).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
