import type { FeatureKey } from '@richebutler/contract';
import { FEATURE_KEYS, isFeature } from '@/core/features';
import { z } from 'zod';

const MISSING_DATABASE =
  'is missing, and so is DB_PASSWORD. Set DB_PASSWORD, or a whole address such as postgres://user:password@host:5432/richebutler';
const BAD_SECRET = 'must be at least 32 characters. Create one with: openssl rand -hex 32';

const schema = z
  .object({
    /** Usually put together from DB_HOSTNAME and the others, see databaseUrl. */
    DATABASE_URL: z.string(MISSING_DATABASE).min(1, MISSING_DATABASE),
    APP_SECRET: z.string(BAD_SECRET).min(32, BAD_SECRET),
    /** Only read by the command change-secret. */
    APP_SECRET_OLD: z.string().optional(),
    /**
     * Where people open the app. Only needed with a reverse proxy or email. When set, no other address works. Without it,
     * the app works at every address that leads to it, see http/address.ts.
     */
    APP_URL: z
      .url({ protocol: /^https?$/, message: 'must be a full address, such as https://money.example.com' })
      .optional(),
    /** The port on this computer that Docker passes on. Only used in links while there is no APP_URL. */
    APP_PORT: z.coerce.number().int().min(1).max(65535).default(7227),
    PORT: z.coerce.number().int().min(0).max(65535).default(3000),
    /** How many reverse proxies sit in front. Wrong values let visitors fake their address and dodge login limits. */
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
    /** From one visitor, over all addresses of the app. 0 when a proxy in front already sees to it. */
    REQUESTS_PER_MINUTE: z.coerce.number().int().min(0).default(1200),

    /** The first admin, for a server that is installed by a script. Only read while nobody has a login. */
    ADMIN_NAME: z.string().optional(),
    ADMIN_EMAIL: z.string().trim().optional(),
    ADMIN_PASSWORD: z.string().optional(),

    /** Where encrypted backups are written. */
    BACKUP_DIR: z.string().default('./backups'),
    /** Set when BACKUP_DIR is itself on another computer, so the app stops asking for an off-server copy. */
    BACKUP_DIR_IS_OFF_SERVER: z.stringbool().default(false),
    /** Optional second copy in S3-compatible storage. */
    BACKUP_S3_ENDPOINT: z.url({ protocol: /^https?$/, message: 'must be a full address' }).optional(),
    BACKUP_S3_BUCKET: z.string().optional(),
    BACKUP_S3_REGION: z.string().default('us-east-1'),
    BACKUP_S3_KEY_ID: z.string().optional(),
    BACKUP_S3_SECRET: z.string().optional(),

    /** Optional text recognition for scans and photos, see machine-learning. On its own computer or network only. */
    ML_URL: z
      .url({ protocol: /^https?$/, message: 'must be a full address, such as http://192.168.1.20:3003' })
      .optional(),

    /** Optional email, such as smtp://user:password@smtp.example.com:587. Used for backup alerts. */
    SMTP_URL: z.url({ protocol: /^smtps?$/, message: 'must start with smtp:// or smtps://' }).optional(),
    SMTP_FROM: z.string().optional(),
  })
  .superRefine((config, context) => {
    const together = (names: (keyof typeof config)[]) => {
      const missing = names.filter(name => !config[name]);
      if (missing.length === 0 || missing.length === names.length) return;
      for (const name of missing)
        context.addIssue({
          code: 'custom',
          path: [name],
          message: `is needed with ${names.find(item => config[item])}`,
        });
    };
    together(['BACKUP_S3_ENDPOINT', 'BACKUP_S3_BUCKET', 'BACKUP_S3_KEY_ID', 'BACKUP_S3_SECRET']);
    together(['SMTP_URL', 'SMTP_FROM']);
    // An email is read anywhere, so its links need an address that works there.
    if (config.SMTP_URL && !config.APP_URL)
      context.addIssue({
        code: 'custom',
        path: ['APP_URL'],
        message: 'is needed with SMTP_URL, for the links in emails',
      });
  });

/** Parts of the app that are always on or off here. Admins cannot change those in the app. */
export type FixedFeatures = Partial<Record<FeatureKey, boolean>>;
export type Config = z.infer<typeof schema> & { features: FixedFeatures };

const FEATURE = 'FEATURE_';
const onOrOff = z.stringbool('must be 1 for on, or 0 for off');

/** Reads settings such as FEATURE_SPLITTING=0. A misspelled one would leave something on that was meant to be off. */
function readFixedFeatures(given: Record<string, string | undefined>): { features: FixedFeatures; problems: string[] } {
  const features: FixedFeatures = {};
  const problems: string[] = [];
  for (const [name, value] of Object.entries(given)) {
    if (!name.startsWith(FEATURE)) continue;
    const key = name.slice(FEATURE.length).toLowerCase();
    const result = onOrOff.safeParse(value);
    if (!isFeature(key)) {
      const names = FEATURE_KEYS.map(item => FEATURE + item.toUpperCase());
      problems.push(`${name} does not exist. There are: ${names.join(', ')}`);
    } else if (result.success) features[key] = result.data;
    else problems.push(`${name} ${result.error.issues[0]!.message}`);
  }
  return { features, problems };
}

/** From separate settings, as other self-hosted apps have them. A whole DATABASE_URL wins, and can hold more, such as sslmode. */
function databaseUrl(given: Record<string, string | undefined>): string | undefined {
  if (given.DATABASE_URL || !given.DB_PASSWORD) return given.DATABASE_URL;
  const { DB_HOSTNAME = 'database', DB_PORT = '5432', DB_USERNAME = 'richebutler', DB_PASSWORD } = given;
  const { DB_DATABASE_NAME = DB_USERNAME } = given;
  // Any character may be in a password.
  const [user, password, name] = [DB_USERNAME, DB_PASSWORD, DB_DATABASE_NAME].map(encodeURIComponent);
  return `postgres://${user}:${password}@${DB_HOSTNAME}:${DB_PORT}/${name}`;
}

export function readConfig(env: NodeJS.ProcessEnv = process.env): Config {
  // Docker Compose passes settings that were left out as empty text.
  const given = Object.fromEntries(Object.entries(env).filter(([, value]) => value !== ''));
  const { features, problems } = readFixedFeatures(given);
  const result = schema.safeParse({ ...given, DATABASE_URL: databaseUrl(given) });
  if (!result.success) problems.push(...result.error.issues.map(issue => `${issue.path.join('.')} ${issue.message}`));
  if (result.success && problems.length === 0) return { ...result.data, features };
  throw new Error(`Settings need fixing:\n${problems.map(problem => `  ${problem}`).join('\n')}`);
}
