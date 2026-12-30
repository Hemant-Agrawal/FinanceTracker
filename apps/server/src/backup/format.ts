import { createHash } from 'node:crypto';
import { getTableName, is } from 'drizzle-orm';
import { PgTable } from 'drizzle-orm/pg-core';
import { z } from 'zod';
import * as schema from '@/db/schema';

/**
 * A backup is a plain SQL file, compressed with gzip and encrypted with age (https://age-encryption.org).
 * Both are open standards, so the data can be recovered even without this app.
 */
/** The second one is from when the app was called FinanceTracker. Every backup ever made is still found and opened. */
export const FILE_PREFIXES = ['richebutler-', 'financetracker-'];
export const FILE_NAME =
  /^(?:richebutler|financetracker)-(\d{4})-(\d{2})-(\d{2})T(\d{2})(\d{2})(\d{2})Z\.sql\.gz\.age$/;

export function fileNameFor(time: Date): string {
  return `richebutler-${time.toISOString().slice(0, 19).replaceAll(':', '')}Z.sql.gz.age`;
}

export function timeOf(fileName: string): Date | null {
  const match = FILE_NAME.exec(fileName);
  if (!match) return null;
  const [, year, month, day, hour, minute, second] = match;
  return new Date(`${year}-${month}-${day}T${hour}:${minute}:${second}Z`);
}

/** Left out on purpose. People log in again after a restore, and run history describes the old server. */
export const NOT_BACKED_UP = [
  'auth_session',
  'auth_verification',
  'auth_rate_limit',
  'backup_run',
  'job_status',
  'email_outbox',
  'push_device',
  'push_outbox',
];

export const ALL_TABLES = Object.values(schema)
  .filter(item => is(item, PgTable))
  .map(table => getTableName(table as PgTable));

export const BACKED_UP = ALL_TABLES.filter(name => !NOT_BACKED_UP.includes(name));

export const headerSchema = z.object({
  format: z.literal(1),
  createdAt: z.string(),
  /** Fingerprints of the migrations the data was saved under, in order. */
  migrations: z.array(z.string()).min(1),
});
export type Header = z.infer<typeof headerSchema>;

export const footerSchema = z.object({ rows: z.record(z.string(), z.number()), sha256: z.string() });
export type Footer = z.infer<typeof footerSchema>;

export const HEADER_PREFIX = '-- FinanceTracker backup ';
export const FOOTER_PREFIX = '-- End of backup ';

/** Fingerprint of everything between header and footer. */
export const createDigest = () => createHash('sha256');

export const quote = (name: string) => `"${name.replaceAll('"', '""')}"`;
