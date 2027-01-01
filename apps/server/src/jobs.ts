import type { Job } from '@richebutler/contract';
import { and, isNotNull, lt, or, sql } from 'drizzle-orm';
import type { Database } from '@/db/client';
import { accessLink, authRateLimit, authSession, jobStatus, notification } from '@/db/schema';
import { updateRates } from '@/exchange-rates';
import { updatePrices } from '@/fund-prices';
import { checkForUpdates } from '@/updates';
import { sendQueued } from '@/outbox';
import { sendPushes, type SendPush } from '@/push';
import { sendReminders } from '@/reminders';
import type { LoadMail } from '@/core/email-settings';
import { runHandovers } from '@/core/handover';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

export interface JobDefinition {
  name: string;
  label: string;
  /** Shown to admins, such as "every day". */
  every: string;
  intervalMs: number;
  run: () => Promise<void>;
}

/** Runs background work inside the server, and remembers how each job went. */
export class Jobs {
  private timers: NodeJS.Timeout[] = [];
  private readonly running = new Set<string>();

  constructor(
    private readonly db: Database,
    private readonly definitions: JobDefinition[]
  ) {}

  start(): void {
    for (const job of this.definitions) {
      void this.run(job);
      const timer = setInterval(() => void this.run(job), job.intervalMs);
      // Never the reason the process stays alive.
      timer.unref();
      this.timers.push(timer);
    }
  }

  stop(): void {
    this.timers.forEach(timer => clearInterval(timer));
    this.timers = [];
  }

  /** Never throws. A job that is still busy is not started twice. */
  async run(job: JobDefinition): Promise<void> {
    if (this.running.has(job.name)) return;
    this.running.add(job.name);
    let problem: string | null = null;
    try {
      await job.run();
    } catch (error) {
      console.error(`Background job "${job.label}" failed:`, (error as Error).message);
      problem = 'The last run failed. The server log has details.';
    }
    const result = { lastRunAt: new Date(), problem };
    try {
      await this.db
        .insert(jobStatus)
        .values({ name: job.name, ...result })
        .onConflictDoUpdate({ target: jobStatus.name, set: result });
    } catch (error) {
      console.error('Could not save how a background job went:', (error as Error).message);
    } finally {
      this.running.delete(job.name);
    }
  }

  async status(): Promise<Job[]> {
    const saved = new Map((await this.db.select().from(jobStatus)).map(row => [row.name, row]));
    return this.definitions.map(({ name, label, every }) => {
      const last = saved.get(name);
      return { name, label, every, lastRunAt: last?.lastRunAt.toISOString() ?? null, problem: last?.problem ?? null };
    });
  }
}

/** Removes leftovers that no one can use any more. Never touches money, people or the audit log. */
export async function cleanUp(db: Database, now = new Date()): Promise<void> {
  const daysAgo = (days: number) => new Date(now.getTime() - days * DAY);
  await db
    .delete(notification)
    .where(
      or(
        and(isNotNull(notification.readAt), lt(notification.createdAt, daysAgo(90))),
        lt(notification.createdAt, daysAgo(365))
      )
    );
  await db.delete(accessLink).where(lt(accessLink.expiresAt, daysAgo(30)));
  await db.delete(authSession).where(lt(authSession.expiresAt, now));
  await db.delete(authRateLimit).where(lt(authRateLimit.lastRequest, sql`${daysAgo(1).getTime()}`));
}

interface JobParts {
  checkBackups: () => Promise<void>;
  loadMail: LoadMail;
  sendPush: SendPush;
  appUrl: string;
  readGmail: () => Promise<void>;
}

export function createJobs(db: Database, { checkBackups, loadMail, sendPush, appUrl, readGmail }: JobParts): Jobs {
  const mailOptions = async () => {
    const mail = await loadMail();
    return { appUrl: mail?.appUrl ?? appUrl, emailReady: mail !== null };
  };
  return new Jobs(db, [
    {
      name: 'reminders',
      label: 'Payment reminders',
      every: 'every 5 minutes',
      intervalMs: 5 * MINUTE,
      run: async () => sendReminders(db, await mailOptions()),
    },
    {
      name: 'handover',
      label: 'Family handover',
      every: 'every hour',
      intervalMs: 60 * MINUTE,
      run: async () => runHandovers(db, await mailOptions()),
    },
    {
      name: 'email',
      label: 'Sending email',
      every: 'every minute',
      intervalMs: MINUTE,
      run: async () => sendQueued(db, (await loadMail())?.send ?? null),
    },
    {
      name: 'push',
      label: 'Phone notifications',
      every: 'every minute',
      intervalMs: MINUTE,
      run: () => sendPushes(db, sendPush),
    },
    {
      name: 'gmail',
      label: 'Bank mail from Gmail',
      every: 'every 15 minutes, for people who connected it',
      intervalMs: 15 * MINUTE,
      run: readGmail,
    },
    {
      name: 'backups',
      label: 'Backup check',
      every: 'every 10 minutes',
      intervalMs: 10 * MINUTE,
      run: checkBackups,
    },
    {
      name: 'rates',
      label: 'Exchange rates',
      every: 'once a day, when turned on',
      intervalMs: 60 * MINUTE,
      run: () => updateRates(db),
    },
    {
      name: 'prices',
      label: 'Fund prices',
      every: 'once a day, when turned on',
      intervalMs: 60 * MINUTE,
      run: () => updatePrices(db),
    },
    {
      name: 'updates',
      label: 'Update check',
      every: 'once a day, when turned on',
      intervalMs: 60 * MINUTE,
      run: () => checkForUpdates(db),
    },
    { name: 'cleanup', label: 'Clean-up', every: 'every day', intervalMs: DAY, run: () => cleanUp(db) },
  ]);
}
