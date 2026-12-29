import { fileURLToPath } from 'node:url';

/** Settings for a developer's own computer only. A real server must set its own. */
export const DEV_DATABASE = { user: 'postgres', password: 'postgres', port: 5439 };
const { user, password, port } = DEV_DATABASE;

export const DEV_ENV = {
  DATABASE_URL: `postgres://${user}:${password}@127.0.0.1:${port}/financetracker`,
  APP_SECRET: 'only-for-development-never-use-on-a-server',
  APP_URL: 'http://localhost:5180',
  PORT: '3210',
  // Only there when it was started, see machine-learning/README.md.
  ML_URL: 'http://127.0.0.1:3003',
  BACKUP_DIR: fileURLToPath(new URL('../.backups', import.meta.url)),
};

/** Made-up logins for the development database. They exist nowhere else. */
export const DEV_PEOPLE = {
  admin: { name: 'Asha', email: 'asha@example.test', password: 'dev-only-password' },
  member: { name: 'Ravi', email: 'ravi@example.test', password: 'dev-only-password' },
};
