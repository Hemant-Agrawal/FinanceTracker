import { fileURLToPath } from 'node:url';
import { createApp } from '@/app';
import { BackupService } from '@/backup/service';
import { readConfig } from '@/config';
import { needsSetup, SetupCode } from '@/core/access';
import { requireSameSecret } from '@/core/secret-change';
import { connect, runMigrations } from '@/db/client';
import { createMailer } from '@/email';
import { createJobs } from '@/jobs';
import { createPushSender } from '@/push';

async function start() {
  const config = readConfig();
  await runMigrations(config.DATABASE_URL);
  const { db, pool } = connect(config.DATABASE_URL);
  await requireSameSecret(db, config.APP_SECRET);
  const setupCode = new SetupCode();
  const sendEmail = createMailer(config);
  const backups = new BackupService(config, db, sendEmail);
  const jobs = createJobs(db, {
    checkBackups: () => backups.tick(),
    sendEmail,
    sendPush: createPushSender(config.APP_SECRET),
    appUrl: config.APP_URL,
  });
  const webFolder = fileURLToPath(new URL('../../web/dist', import.meta.url));
  const app = await createApp({ config, db, setupCode, backups, jobs, sendEmail, webFolder });
  await app.listen(config.PORT);
  jobs.start();
  // After the last answer was sent. Open connections would keep the process alive until Docker kills it.
  app.getHttpServer().once('close', () => {
    jobs.stop();
    void pool.end();
  });

  console.log(`Ready at ${config.APP_URL}`);
  if (await needsSetup(db)) {
    console.log(`\n  First time here? Open ${config.APP_URL} and enter this setup code:\n\n      ${setupCode.value}\n`);
  }
}

start().catch((error: unknown) => {
  // Refuse to run on settings or a database that are not right.
  const cause = error instanceof Error && error.cause instanceof Error ? `\n${error.cause.message}` : '';
  console.error(`Could not start. ${error instanceof Error ? error.message : String(error)}${cause}`);
  process.exit(1);
});
