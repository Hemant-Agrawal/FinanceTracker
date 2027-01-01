import 'reflect-metadata';
import type { AddressInfo } from 'node:net';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { z } from 'zod';
import { createApp } from '@/app';
import { BackupService } from '@/backup/service';
import { readConfig } from '@/config';
import { loadMail as loadSavedMail, type ConnectMail } from '@/core/email-settings';
import type { Gmail } from '@/core/gmail';
import { FieldCipher } from '@/core/secrets';
import type { SendEmail } from '@/email';
import type { AskModel } from '@/core/file-reader';
import { createJobs } from '@/jobs';
import { APP_URL, createDatabase, mailBy, newUser, tokenOf } from './helpers';

export interface Answer {
  status: number;
  text: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- tests read whatever came back
  body: any;
  ms: number;
}
export type Call = (method: string, path: string, body?: unknown) => Promise<Answer>;

interface Around {
  /** Where text recognition answers. */
  ML_URL?: string;
  askModel?: AskModel;
  /** With it, email goes the way an admin sets it up in the app. */
  connectMail?: ConnectMail;
  /** Answers like Google. */
  gmail?: Gmail;
}

/** The real server on a free port, with a first admin who is logged in. */
export async function startServer(
  sendEmail: SendEmail | null = null,
  { askModel, connectMail, gmail, ...around }: Around = {}
) {
  const { url, db } = await createDatabase();
  const own = { DATABASE_URL: url, APP_SECRET: 'x'.repeat(32), APP_URL, REQUESTS_PER_MINUTE: '0' };
  const config = readConfig({ ...own, ...around });
  const cipher = new FieldCipher(config.APP_SECRET);
  const loadMail = connectMail ? () => loadSavedMail(db, cipher, connectMail, config) : mailBy(sendEmail);
  const backups = new BackupService(config, db, loadMail);
  const jobs = createJobs(db, {
    checkBackups: async () => {},
    loadMail,
    sendPush: async () => 'sent',
    appUrl: APP_URL,
    readGmail: async () => {},
  });
  // No test asks a real broker.
  const askBroker = async () => [
    { isin: 'INE000X01AA1', symbol: 'DEMOBANK', quantity: 5, averagePrice: 100, price: 120 },
  ];
  const app = await createApp({
    config,
    db,
    backups,
    jobs,
    askModel,
    loadMail,
    connectMail,
    askBroker,
    gmail,
    loadReleases: async () => [],
  });
  await app.listen(0, '127.0.0.1');
  const base = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;

  const callWith =
    (headers: Record<string, string>): Call =>
    async (method, path, body) => {
      const isRaw = typeof body === 'string' || body instanceof Uint8Array;
      const start = performance.now();
      const response = await fetch(base + path, {
        method,
        headers: { origin: APP_URL, 'content-type': isRaw ? 'text/plain' : 'application/json', ...headers },
        body: body === undefined ? undefined : isRaw ? body : JSON.stringify(body),
      });
      const text = await response.text();
      const isJson = response.headers.get('content-type')?.includes('json');
      const ms = performance.now() - start;
      return { status: response.status, text, body: text && isJson ? JSON.parse(text) : null, ms };
    };

  const visitor = callWith({});
  const login = async (user: { name: string; email: string; password: string }) => {
    const response = await fetch(`${base}/api/auth/sign-in/email`, {
      method: 'POST',
      headers: { origin: APP_URL, 'content-type': 'application/json' },
      body: JSON.stringify({ email: user.email, password: user.password }),
    });
    const cookies = response.headers.getSetCookie().map(item => item.split(';')[0]);
    const call = callWith({ cookie: cookies.join('; ') });
    const { id, spaces } = (await call('GET', '/api/me')).body;
    return { ...user, call, id: id as string, spaceId: spaces[0].id as string };
  };

  const first = newUser('admin');
  await visitor('POST', '/api/setup', first);
  const admin = await login(first);
  const join = async (name: string) => {
    const { body } = await admin.call('POST', '/api/invites', {});
    const user = newUser(name);
    await visitor('POST', '/api/join', { token: tokenOf(body.url), ...user });
    return login(user);
  };
  return { app, db, base, admin, join, visitor, callWith };
}
export type Server = Awaited<ReturnType<typeof startServer>>;
export type Person = Server['admin'];

export interface RouteInfo {
  /** Such as "PUT /api/bills/:id". */
  name: string;
  method: string;
  path: string;
  body?: z.ZodType;
  query?: z.ZodType;
}

/** Every address the app answers, read from the controllers, so a new one is tested without anyone thinking of it. */
export function routesOf(app: NestExpressApplication): RouteInfo[] {
  const METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'];
  // Nest keeps no public list of its addresses.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const modules = [...(app as any).container.getModules().values()] as any[];
  return modules
    .flatMap(module => [...module.controllers.keys()])
    .flatMap(controller => {
      const names = Object.getOwnPropertyNames(controller.prototype).filter(name => name !== 'constructor');
      return names.flatMap(name => {
        const handler = controller.prototype[name];
        const path = Reflect.getMetadata('path', handler);
        if (path === undefined) return [];
        const inputs = Object.entries<{ pipes: { schema?: z.ZodType }[] }>(
          Reflect.getMetadata('__routeArguments__', controller, name) ?? {}
        );
        const schemaOf = (kind: string) => inputs.find(([key]) => key.startsWith(`${kind}:`))?.[1].pipes[0]?.schema;
        const full = `/${Reflect.getMetadata('path', controller)}/${path}`.replace(/\/+/g, '/').replace(/\/$/, '');
        const method = METHODS[Reflect.getMetadata('method', handler)]!;
        return [{ name: `${method} ${full}`, method, path: full, body: schemaOf('3'), query: schemaOf('4') }];
      });
    });
}
