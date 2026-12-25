import { z } from 'zod';

const MISSING_DATABASE = 'is missing. Example: postgres://user:password@host:5432/financetracker';
const BAD_SECRET = 'must be at least 32 characters. Create one with: openssl rand -hex 32';

const schema = z.object({
  DATABASE_URL: z.string(MISSING_DATABASE).min(1, MISSING_DATABASE),
  APP_SECRET: z.string(BAD_SECRET).min(32, BAD_SECRET),
  /** Where people open the app. Used in links, and to refuse requests sent from other sites. */
  APP_URL: z.url({ protocol: /^https?$/, message: 'must be a full address, such as https://money.example.com' }),
  PORT: z.coerce.number().int().min(0).max(65535).default(3000),
  /** How many reverse proxies sit in front. Wrong values let visitors fake their address and dodge login limits. */
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
});

export type Config = z.infer<typeof schema>;

export function readConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const result = schema.safeParse(env);
  if (result.success) return result.data;
  const problems = result.error.issues.map(issue => `  ${issue.path.join('.')} ${issue.message}`);
  throw new Error(`Settings need fixing:\n${problems.join('\n')}`);
}
