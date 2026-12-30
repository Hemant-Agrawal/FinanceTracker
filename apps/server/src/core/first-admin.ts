import { z } from 'zod';
import type { Config } from '@/config';
import { PASSWORD_MAX, PASSWORD_MIN } from '@/auth';
import { createFirstAdmin, needsSetup, type HashPassword } from '@/core/access';
import type { Database } from '@/db/client';

const settings = z.object({
  ADMIN_NAME: z.string().trim().min(1).max(80, 'can have at most 80 characters').default('Admin'),
  ADMIN_EMAIL: z.email('must be a whole email address, and is needed with ADMIN_PASSWORD'),
  ADMIN_PASSWORD: z
    .string('is needed with ADMIN_EMAIL')
    .min(PASSWORD_MIN, `must have at least ${PASSWORD_MIN} characters`)
    .max(PASSWORD_MAX, `can have at most ${PASSWORD_MAX} characters`),
});

/**
 * Creates the first admin from the settings, before anyone can open the server. Returns whether it did. Once someone has a
 * login, the settings are not even looked at: taking the password out again, or leaving it in, changes nothing.
 */
export async function createAdminFromSettings(db: Database, config: Config, hash: HashPassword): Promise<boolean> {
  if (!config.ADMIN_EMAIL && !config.ADMIN_PASSWORD) return false;
  if (!(await needsSetup(db))) return false;
  const given = settings.safeParse(config);
  if (!given.success) {
    const problems = given.error.issues.map(issue => `  ${issue.path.join('.')} ${issue.message}`);
    throw new Error(`Settings need fixing:\n${problems.join('\n')}`);
  }
  const { ADMIN_NAME: name, ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = given.data;
  await createFirstAdmin(db, { name, email, password }, hash);
  return true;
}
