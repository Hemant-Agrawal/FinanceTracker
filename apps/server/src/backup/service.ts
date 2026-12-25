import type { BackupKey, BackupStatus } from '@financetracker/contract';
import { Encrypter, generateX25519Identity, identityToRecipient } from 'age-encryption';
import { desc, eq, isNull } from 'drizzle-orm';
import { Client } from 'pg';
import { fileNameFor } from '@/backup/format';
import { outdated } from '@/backup/retention';
import { deleteLocal, listLocal, RemoteStorage } from '@/backup/storage';
import { writeBackup } from '@/backup/write';
import type { Config } from '@/config';
import { isServerAdmin } from '@/core/access';
import { audit, type Actor } from '@/core/actor';
import { CoreError } from '@/core/errors';
import type { Database } from '@/db/client';
import { authUser, backupRun, serverSetting } from '@/db/schema';
import type { SendEmail } from '@/email';

const HOUR = 3_600_000;
const BACKUP_EVERY = 24 * HOUR;
const RETRY_AFTER = HOUR;
const TOO_OLD = 48 * HOUR;
const EMAIL_AGAIN_AFTER = 24 * HOUR;
const CHECK_EVERY = 10 * 60_000;
const BACKUP_LOCK = 7_264_903;

const SETTINGS = 'backup';
const LAST_ALERT = 'backup_alert';

/** Wording for people. Anything unexpected goes to the server log instead. */
function explain(error: unknown): string {
  const { code, message } = error as { code?: string; message?: string };
  if (code === 'EACCES' || code === 'EPERM' || code === 'EROFS')
    return 'The app is not allowed to write to the backup folder.';
  if (code === 'ENOSPC' || code === 'EDQUOT') return 'The backup folder is full.';
  if (message?.startsWith('Off-server storage')) return `${message}. The copy on this server was saved.`;
  return 'The backup could not be finished. The server log has details.';
}

export class BackupService {
  private readonly remote: RemoteStorage | null;
  private timer?: NodeJS.Timeout;

  constructor(
    private readonly config: Config,
    private readonly db: Database,
    private readonly sendEmail: SendEmail | null,
    private readonly now: () => Date = () => new Date()
  ) {
    this.remote = RemoteStorage.from(config);
  }

  /** Looks every few minutes whether a backup is due, instead of waiting for one exact time that a restart could miss. */
  start(): void {
    const check = () =>
      void this.tick().catch(error => console.error('Backup check failed:', (error as Error).message));
    check();
    this.timer = setInterval(check, CHECK_EVERY);
    this.timer.unref();
  }

  stop(): void {
    clearInterval(this.timer);
  }

  async tick(): Promise<void> {
    if (await this.isDue()) await this.run();
    await this.alertAdmins();
  }

  async createKey(actor: Actor): Promise<BackupKey> {
    await this.requireAdmin(actor);
    const key = await generateX25519Identity();
    return { key, recipient: await identityToRecipient(key) };
  }

  /** Turns backups on, or switches future ones to a new key. */
  async enable(actor: Actor, recipient: string): Promise<void> {
    await this.requireAdmin(actor);
    try {
      new Encrypter().addRecipient(recipient);
    } catch {
      throw new CoreError('invalid', 'That is not a valid backup key.');
    }
    await this.db.transaction(async tx => {
      const value = { recipient, enabledAt: this.now().toISOString() };
      await tx
        .insert(serverSetting)
        .values({ key: SETTINGS, value })
        .onConflictDoUpdate({ target: serverSetting.key, set: { value, updatedAt: this.now() } });
      await audit(tx, actor, { action: 'backup.enable' });
    });
  }

  async runNow(actor: Actor): Promise<void> {
    await this.requireAdmin(actor);
    if (!(await this.settings())) throw new CoreError('invalid', 'Turn on backups first.');
    if (!(await this.run())) throw new CoreError('conflict', 'A backup is already running.');
  }

  /** For the command line, where access to the server itself is the permission. */
  async runFromServer(): Promise<{ ok: boolean; message: string }> {
    if (!(await this.settings())) return { ok: false, message: 'Backups are off. Turn them on in Settings first.' };
    if (!(await this.run())) return { ok: false, message: 'A backup is already running.' };
    const last = (await this.look()).runs[0]!;
    return last.succeeded
      ? { ok: true, message: `Saved ${last.fileName}` }
      : { ok: false, message: last.problem ?? 'The backup failed.' };
  }

  async status(actor: Actor): Promise<BackupStatus> {
    await this.requireAdmin(actor);
    const { settings, runs, lastSuccess, warning } = await this.look();
    return {
      enabled: settings !== null,
      warning,
      lastSuccessAt: lastSuccess?.toISOString() ?? null,
      offServer: this.isOffServer,
      emailsAlerts: this.sendEmail !== null,
      runs: runs.map(run => ({
        id: run.id,
        startedAt: run.startedAt.toISOString(),
        succeeded: run.succeeded,
        sizeBytes: run.sizeBytes,
        problem: run.problem,
      })),
    };
  }

  /** Makes one backup. Returns false when another is already running. Failures are recorded, not thrown. */
  async run(): Promise<boolean> {
    const settings = await this.settings();
    if (!settings) return false;
    const lock = new Client({ connectionString: this.config.DATABASE_URL });
    await lock.connect();
    try {
      const { rows } = await lock.query<{ free: boolean }>('SELECT pg_try_advisory_lock($1) AS free', [BACKUP_LOCK]);
      if (!rows[0]!.free) return false;
      // We hold the lock, so anything still marked as running was cut off, for example by a restart.
      await this.db
        .update(backupRun)
        .set({ succeeded: false, finishedAt: this.now(), problem: 'The server stopped before the backup finished.' })
        .where(isNull(backupRun.succeeded));
      await this.recordRun(settings.recipient);
      return true;
    } finally {
      // Closing the connection also releases the lock.
      await lock.end().catch(() => {});
    }
  }

  private async recordRun(recipient: string): Promise<void> {
    const startedAt = this.now();
    const fileName = fileNameFor(startedAt);
    const [run] = await this.db.insert(backupRun).values({ startedAt, fileName }).returning({ id: backupRun.id });
    const finish = (result: { succeeded: boolean; sizeBytes?: number; problem?: string }) =>
      this.db
        .update(backupRun)
        .set({ ...result, finishedAt: this.now() })
        .where(eq(backupRun.id, run!.id));
    const folder = this.config.BACKUP_DIR;
    let sizeBytes: number | undefined;
    try {
      sizeBytes = await writeBackup({
        databaseUrl: this.config.DATABASE_URL,
        recipient,
        folder,
        fileName,
        createdAt: startedAt,
      });
      if (this.remote) {
        try {
          await this.remote.upload(folder, fileName);
        } catch (error) {
          const message = (error as Error).message;
          throw new Error(message.startsWith('Off-server') ? message : 'Off-server storage could not be reached', {
            cause: error,
          });
        }
      }
      await finish({ succeeded: true, sizeBytes });
    } catch (error) {
      console.error('Backup failed:', (error as Error).message);
      await finish({ succeeded: false, sizeBytes, problem: explain(error) });
      return;
    }
    // Only after a good backup, so a broken setup can never clear out the old ones.
    try {
      for (const name of outdated(await listLocal(folder))) await deleteLocal(folder, name);
      if (this.remote) for (const name of outdated(await this.remote.list())) await this.remote.delete(name);
    } catch (error) {
      console.error('Old backups could not be removed:', (error as Error).message);
    }
  }

  private get isOffServer(): boolean {
    return this.remote !== null || this.config.BACKUP_DIR_IS_OFF_SERVER;
  }

  private async requireAdmin(actor: Actor): Promise<void> {
    if (!(await isServerAdmin(this.db, actor)))
      throw new CoreError('forbidden', 'Only server admins can manage backups.');
  }

  private async settings(): Promise<{ recipient: string; enabledAt: string } | null> {
    const [found] = await this.db.select().from(serverSetting).where(eq(serverSetting.key, SETTINGS));
    return (found?.value as { recipient: string; enabledAt: string } | undefined) ?? null;
  }

  private async look() {
    const settings = await this.settings();
    const runs = await this.db.select().from(backupRun).orderBy(desc(backupRun.startedAt)).limit(10);
    const [good] = await this.db
      .select({ at: backupRun.startedAt })
      .from(backupRun)
      .where(eq(backupRun.succeeded, true))
      .orderBy(desc(backupRun.startedAt))
      .limit(1);
    const lastSuccess = good?.at ?? null;
    const lastFinished = runs.find(run => run.succeeded !== null);

    let warning: BackupStatus['warning'] = null;
    if (!settings) {
      warning = { message: 'Backups are off. If this server breaks, all data is lost.', urgent: false };
    } else if (this.now().getTime() - (lastSuccess ?? new Date(settings.enabledAt)).getTime() > TOO_OLD) {
      const reason = lastFinished?.problem ? ` ${lastFinished.problem}` : '';
      warning = { message: `There has been no good backup for more than 2 days.${reason}`, urgent: true };
    } else if (lastFinished?.succeeded === false) {
      warning = { message: `The last backup failed. ${lastFinished.problem}`, urgent: true };
    } else if (!this.isOffServer) {
      warning = { message: 'Backups are only on this server. Keep a copy somewhere else too.', urgent: false };
    }
    return { settings, runs, lastSuccess, warning };
  }

  private async isDue(): Promise<boolean> {
    const { settings, runs, lastSuccess } = await this.look();
    if (!settings) return false;
    const age = (time: Date) => this.now().getTime() - time.getTime();
    if (lastSuccess && age(lastSuccess) < BACKUP_EVERY) return false;
    const last = runs[0];
    return !last || last.succeeded !== false || age(last.startedAt) >= RETRY_AFTER;
  }

  /** Emails every admin about an urgent problem, at most once a day. */
  private async alertAdmins(): Promise<void> {
    if (!this.sendEmail) return;
    const { warning } = await this.look();
    if (!warning?.urgent) {
      await this.db.delete(serverSetting).where(eq(serverSetting.key, LAST_ALERT));
      return;
    }
    const [last] = await this.db.select().from(serverSetting).where(eq(serverSetting.key, LAST_ALERT));
    if (last && this.now().getTime() - last.updatedAt.getTime() < EMAIL_AGAIN_AFTER) return;
    const admins = await this.db.select({ email: authUser.email }).from(authUser).where(eq(authUser.role, 'admin'));
    await this.sendEmail({
      to: admins.map(admin => admin.email),
      subject: 'FinanceTracker backup needs attention',
      text: `${warning.message}\n\nSee Settings in the app: ${new URL('/settings', this.config.APP_URL).href}\n`,
    });
    // Recorded only once sent, so a failed email is tried again.
    await this.db
      .insert(serverSetting)
      .values({ key: LAST_ALERT, value: true, updatedAt: this.now() })
      .onConflictDoUpdate({ target: serverSetting.key, set: { updatedAt: this.now() } });
  }
}
