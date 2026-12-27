import { APIError, betterAuth } from 'better-auth';
import { createAuthMiddleware } from 'better-auth/api';
import { symmetricDecrypt, symmetricEncrypt } from 'better-auth/crypto';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { twoFactor } from 'better-auth/plugins/two-factor';
import type { Config } from '@/config';
import { notify } from '@/core/notifications';
import { audit } from '@/core/actor';
import type { CodeCipher } from '@/core/secret-change';
import type { Database } from '@/db/client';
import { newId } from '@/db/ids';
import { authAccount, authRateLimit, authSession, authTwoFactor, authUser, authVerification } from '@/db/schema';

/** Set by our own server on every request, so a visitor cannot choose it. */
export const CLIENT_IP_HEADER = 'x-financetracker-client-ip';
export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 128;

/** The same encryption the library uses for two-factor secrets and backup codes. */
export const codeCipher: CodeCipher = {
  encrypt: (key, data) => symmetricEncrypt({ key, data }),
  decrypt: (key, data) => symmetricDecrypt({ key, data }),
};

/** What people are told after a change to how they log in. */
const MESSAGES: Record<string, { title: string; body: string; action?: string }> = {
  '/change-password': {
    title: 'Your password was changed',
    body: 'Other devices were logged out. If this was not you, ask for a reset link now.',
  },
  '/two-factor/verify-totp': {
    action: 'two_factor.on',
    title: 'Two-factor codes are on',
    body: 'From now on, logging in also needs a code from your authenticator app.',
  },
  '/two-factor/disable': {
    action: 'two_factor.off',
    title: 'Two-factor codes are off',
    body: 'Your password alone is enough to log in again. If this was not you, change your password now.',
  },
  '/two-factor/verify-backup-code': {
    title: 'A backup code was used to log in',
    body: 'Each code works once. If this was not you, change your password now.',
  },
};

export function createAuth(db: Database, config: Config) {
  return betterAuth({
    appName: 'FinanceTracker',
    baseURL: config.APP_URL,
    basePath: '/api/auth',
    secret: config.APP_SECRET,
    database: drizzleAdapter(db, {
      provider: 'pg',
      schema: {
        user: authUser,
        session: authSession,
        account: authAccount,
        verification: authVerification,
        rateLimit: authRateLimit,
        twoFactor: authTwoFactor,
      },
    }),
    user: {
      additionalFields: {
        role: { type: 'string', input: false, defaultValue: 'member' },
        blockedAt: { type: 'date', input: false, required: false },
        mustChangePassword: { type: 'boolean', input: false, defaultValue: false },
      },
    },
    emailAndPassword: {
      enabled: true,
      // Logins are created only by the setup code or an invite, in core/access.ts.
      disableSignUp: true,
      minPasswordLength: PASSWORD_MIN,
      maxPasswordLength: PASSWORD_MAX,
    },
    session: { expiresIn: 60 * 60 * 24 * 14, updateAge: 60 * 60 * 24 },
    databaseHooks: {
      session: {
        create: {
          // Runs after the password was found right, so it does not reveal who has a login.
          before: async session => {
            const user = await db.query.authUser.findFirst({ where: (table, { eq }) => eq(table.id, session.userId) });
            if (!user || user.blockedAt) {
              throw new APIError('FORBIDDEN', {
                message: 'This login is blocked. Ask the person who runs this server.',
              });
            }
          },
        },
      },
    },
    hooks: {
      after: createAuthMiddleware(async context => {
        if (context.context.returned instanceof APIError) return;
        const user = (context.context.session ?? context.context.newSession)?.user;
        const message = MESSAGES[context.path];
        if (!user || !message) return;
        // The same request also signs people in. Only the first code, sent while signed in, turns it on.
        if (context.path === '/two-factor/verify-totp' && (!context.context.session || user.twoFactorEnabled)) return;
        if (message.action) await audit(db, { userId: user.id, via: 'app' }, { action: message.action });
        await notify(db, [user.id], { category: 'security', title: message.title, body: message.body });
      }),
    },
    rateLimit: {
      enabled: true,
      storage: 'database',
      window: 60,
      max: 120,
      customRules: { '/sign-in/email': { window: 60, max: 5 }, '/change-password': { window: 60, max: 5 } },
    },
    plugins: [
      twoFactor({
        issuer: 'FinanceTracker',
        // Ten wrong codes in a row lock the login for 15 minutes, whichever address they come from.
        accountLockout: { enabled: true, maxFailedAttempts: 10, durationSeconds: 15 * 60 },
      }),
    ],
    // The secret is shown once, when it is set up. Codes by email are not offered.
    disabledPaths: ['/two-factor/get-totp-uri', '/two-factor/send-otp', '/two-factor/verify-otp'],
    advanced: {
      cookiePrefix: 'financetracker',
      database: { generateId: () => newId() },
      ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] },
    },
    telemetry: { enabled: false },
  });
}

export type Auth = ReturnType<typeof createAuth>;
