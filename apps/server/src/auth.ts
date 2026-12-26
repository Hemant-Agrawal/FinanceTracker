import { APIError, betterAuth } from 'better-auth';
import { createAuthMiddleware } from 'better-auth/api';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import type { Config } from '@/config';
import { notify } from '@/core/notifications';
import type { Database } from '@/db/client';
import { authAccount, authRateLimit, authSession, authUser, authVerification } from '@/db/schema';

/** Set by our own server on every request, so a visitor cannot choose it. */
export const CLIENT_IP_HEADER = 'x-financetracker-client-ip';
export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 128;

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
        if (context.path !== '/change-password' || context.context.returned instanceof APIError) return;
        const userId = context.context.session?.user.id;
        if (!userId) return;
        await notify(db, [userId], {
          category: 'security',
          title: 'Your password was changed',
          body: 'Other devices were logged out. If this was not you, ask for a reset link now.',
        });
      }),
    },
    rateLimit: {
      enabled: true,
      storage: 'database',
      window: 60,
      max: 120,
      customRules: { '/sign-in/email': { window: 60, max: 5 }, '/change-password': { window: 60, max: 5 } },
    },
    advanced: { cookiePrefix: 'financetracker', ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] } },
    telemetry: { enabled: false },
  });
}

export type Auth = ReturnType<typeof createAuth>;
