import { APIError, betterAuth } from 'better-auth';
import { createAuthEndpoint, createAuthMiddleware, getSessionFromCtx, sessionMiddleware } from 'better-auth/api';
import type { AuthContext, BetterAuthPlugin } from 'better-auth';
import { symmetricDecrypt, symmetricEncrypt } from 'better-auth/crypto';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { twoFactor } from 'better-auth/plugins/two-factor';
import { passkey } from '@better-auth/passkey';
import { z } from 'zod';
import type { Config } from '@/config';
import { addressOf, fixedAddress } from '@/http/address';
import { notify } from '@/core/notifications';
import { PasswordGuesses } from '@/core/password-guesses';
import { visitorOf } from '@/http/limits';
import { audit } from '@/core/actor';
import type { CodeCipher } from '@/core/secret-change';
import type { Database } from '@/db/client';
import { newId } from '@/db/ids';
import {
  authAccount,
  authPasskey,
  authRateLimit,
  authSession,
  authTwoFactor,
  authUser,
  authVerification,
} from '@/db/schema';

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
    action: 'user.password',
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
  '/passkey/verify-registration': {
    action: 'passkey.add',
    title: 'A passkey was added',
    body: 'It can log in without your password. If this was not you, remove it under Settings and change your password now.',
  },
  '/passkey/delete-passkey': {
    action: 'passkey.remove',
    title: 'A passkey was removed',
    body: 'It can no longer log in. If this was not you, change your password now.',
  },
  '/two-factor/verify-backup-code': {
    title: 'A backup code was used to log in',
    body: 'Each code works once. If this was not you, change your password now.',
  },
};

/** Requests that let someone in. */
const LOGINS: Record<string, boolean> = {
  '/sign-in/email': true,
  '/passkey/verify-authentication': true,
  '/two-factor/verify-totp': true,
  '/two-factor/verify-backup-code': true,
};

/**
 * What the app itself uses. The library answers many more, such as one that changes a name without any limit, and an
 * update of it can bring new ones. All of those stay closed.
 */
export const OPEN_PATHS = new Set([
  '/sign-in/email',
  '/sign-out',
  '/get-session',
  '/list-sessions',
  '/revoke-other-sessions',
  '/change-password',
  '/two-factor/enable',
  '/two-factor/disable',
  '/two-factor/verify-totp',
  '/two-factor/verify-backup-code',
  '/two-factor/generate-backup-codes',
  '/passkey/check-password',
  '/passkey/generate-register-options',
  '/passkey/verify-registration',
  '/passkey/generate-authenticate-options',
  '/passkey/verify-authentication',
  '/passkey/list-user-passkeys',
  '/passkey/delete-passkey',
]);

/** A passkey opens everything on its own, so an unlocked phone is not enough to add or remove one. */
const NEEDS_PASSWORD = ['/passkey/verify-registration', '/passkey/delete-passkey'];

async function requirePassword(context: AuthContext, userId: string, password: unknown): Promise<void> {
  const account = await context.internalAdapter.findCredentialAccount(userId);
  const isRight =
    typeof password === 'string' &&
    password.length <= PASSWORD_MAX &&
    !!account?.password &&
    (await context.password.verify({ hash: account.password, password }));
  if (!isRight) throw new APIError('BAD_REQUEST', { message: 'That password is not right.' });
}

/** Asked before the device makes a passkey, so a typing mistake leaves none behind that the server does not know. */
const passwordCheck = {
  id: 'password-check',
  endpoints: {
    checkPassword: createAuthEndpoint(
      '/passkey/check-password',
      { method: 'POST', body: z.object({ password: z.string() }), use: [sessionMiddleware] },
      async context => {
        await requirePassword(context.context, context.context.session.user.id, context.body.password);
        return context.json({ status: true });
      }
    ),
  },
} satisfies BetterAuthPlugin;

export function createAuth(db: Database, config: Config) {
  const guesses = new PasswordGuesses(db);
  return betterAuth({
    appName: 'RicheButler',
    baseURL: fixedAddress(config),
    trustedOrigins: request => (request ? [addressOf(config, request.headers.get('host') ?? undefined)] : []),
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
        passkey: authPasskey,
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
      // Logins are created only by the first setup or an invite, in core/access.ts.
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
      before: createAuthMiddleware(async context => {
        if (context.path === '/sign-in/email') {
          const { email } = (context.body ?? {}) as { email?: unknown };
          const visitor = visitorOf(context.headers?.get(CLIENT_IP_HEADER) ?? undefined);
          if (typeof email === 'string' && !(await guesses.allows(email, visitor, visitorOf))) {
            throw new APIError('TOO_MANY_REQUESTS', {
              message: 'Too many wrong passwords for this email. Wait an hour, or use a passkey.',
            });
          }
          return;
        }
        if (!NEEDS_PASSWORD.includes(context.path)) return;
        const session = await getSessionFromCtx(context);
        if (!session) throw new APIError('UNAUTHORIZED', { message: 'Log in first.' });
        const { password } = (context.body ?? {}) as { password?: unknown };
        await requirePassword(context.context, session.user.id, password);
      }),
      after: createAuthMiddleware(async context => {
        if (context.context.returned instanceof APIError) return;
        if (context.path === '/sign-in/email') guesses.right((context.body as { email: string }).email);
        const user = (context.context.session ?? context.context.newSession)?.user;
        const message = MESSAGES[context.path];
        const login = context.context.newSession && LOGINS[context.path];
        if (user && login && !context.context.session) {
          // With two-factor codes on, the right password alone does not open anything yet.
          const isHalf = context.path === '/sign-in/email' && user.twoFactorEnabled;
          await audit(db, { userId: user.id, via: 'app' }, { action: isHalf ? 'user.password_used' : 'user.login' });
        }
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
      customRules: {
        '/sign-in/email': { window: 60, max: 5 },
        '/change-password': { window: 60, max: 5 },
        '/passkey/check-password': { window: 60, max: 5 },
        '/passkey/verify-registration': { window: 60, max: 5 },
        '/passkey/delete-passkey': { window: 60, max: 5 },
        '/passkey/verify-authentication': { window: 60, max: 10 },
      },
    },
    plugins: [
      twoFactor({
        issuer: 'RicheButler',
        // Ten wrong codes in a row lock the login for 15 minutes, whichever address they come from.
        accountLockout: { enabled: true, maxFailedAttempts: 10, durationSeconds: 15 * 60 },
      }),
      passkey({
        rpName: 'RicheButler',
        // The device asks for a finger, face or PIN each time. So a passkey is two steps in one, and needs no code.
        authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
      }),
      passwordCheck,
    ],
    // The secret is shown once, when it is set up. Codes by email are not offered.
    advanced: {
      cookiePrefix: 'financetracker',
      database: { generateId: () => newId() },
      ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] },
    },
    telemetry: { enabled: false },
  });
}

export type Auth = ReturnType<typeof createAuth>;
