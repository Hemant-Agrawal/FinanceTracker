import { fileURLToPath } from 'node:url';
import { hashPassword } from 'better-auth/crypto';
import { createApp } from '@/app';
import { BackupService } from '@/backup/service';
import { readConfig } from '@/config';
import { needsSetup } from '@/core/access';
import { createAdminFromSettings } from '@/core/first-admin';
import { loadMail as loadSavedMail } from '@/core/email-settings';
import { syncGmail } from '@/core/gmail';
import { FieldCipher } from '@/core/secrets';
import { requireSameSecret } from '@/core/secret-change';
import { connect, runMigrations } from '@/db/client';
import { gmailApi } from '@/gmail-api';
import { createMailer } from '@/email';
import { fixedAddress } from '@/http/address';
import { createJobs } from '@/jobs';
import { createPushSender } from '@/push';

async function start() {
  const config = readConfig();
  await runMigrations(config.DATABASE_URL);
  const { db, pool } = connect(config.DATABASE_URL);
  await requireSameSecret(db, config.APP_SECRET);
  // Before the server listens, so there is no moment in which someone else could be first.
  if (await createAdminFromSettings(db, config, hashPassword)) {
    console.log('Created the first admin from ADMIN_EMAIL. ADMIN_PASSWORD is not needed any more, so remove it.');
  }
  const cipher = new FieldCipher(config.APP_SECRET);
  const loadMail = () => loadSavedMail(db, cipher, createMailer, config);
  const backups = new BackupService(config, db, loadMail);
  const jobs = createJobs(db, {
    checkBackups: () => backups.tick(),
    loadMail,
    sendPush: createPushSender(config.APP_SECRET),
    appUrl: fixedAddress(config),
    readGmail: () => syncGmail(db, cipher, gmailApi),
  });
  const webFolder = fileURLToPath(new URL('../../web/dist', import.meta.url));
  const app = await createApp({ config, db, backups, jobs, loadMail, webFolder });
  await app.listen(config.PORT);
  jobs.start();
  // After the last answer was sent. Open connections would keep the process alive until Docker kills it.
  app.getHttpServer().once('close', () => {
    jobs.stop();
    void pool.end();
  });

  const address = fixedAddress(config);
  console.log(`Ready at ${address}`);
  if (!config.APP_URL) console.log('On another device, open the address of this server instead of localhost.');
  if (await needsSetup(db)) {
    console.log(`\n  First time here? Open ${address} and create your admin login.\n`);
  }
}

start().catch((error: unknown) => {
  // Refuse to run on settings or a database that are not right.
  const cause = error instanceof Error && error.cause instanceof Error ? `\n${error.cause.message}` : '';
  console.error(`Could not start. ${error instanceof Error ? error.message : String(error)}${cause}`);
  process.exit(1);
});
