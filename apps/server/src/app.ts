import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { fromNodeHeaders, toNodeHandler } from 'better-auth/node';
import compression from 'compression';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { CLIENT_IP_HEADER, createAuth, OPEN_PATHS } from '@/auth';
import { Scanner } from '@/scanner';
import { askModel as askAiModel } from '@/ai-model';
import { askBroker as askRealBroker } from '@/broker-apis';
import type { AskBroker } from '@/core/brokers';
import { gmailApi } from '@/gmail-api';
import type { Gmail } from '@/core/gmail';
import type { AskModel } from '@/core/file-reader';
import type { BackupService } from '@/backup/service';
import type { Config } from '@/config';
import { fixFeatures } from '@/core/features';
import { MOST_BYTES } from '@/core/attachments';
import { MOST_PICTURE_BYTES } from '@/core/profile';
import { MOST_STATEMENT_BYTES } from '@/core/statement-files';
import type { Database } from '@/db/client';
import type { ConnectMail, LoadMail } from '@/core/email-settings';
import { createMailer } from '@/email';
import { AdminController, NotificationsController } from '@/http/admin-controllers';
import { BillsController } from '@/http/bills-controller';
import { AssistantsController } from '@/http/assistants-controller';
import { AssetsController } from '@/http/assets-controller';
import { GoalsController } from '@/http/goals-controller';
import { SplittingController } from '@/http/splitting-controller';
import { BudgetsController } from '@/http/budgets-controller';
import { DashboardsController } from '@/http/dashboards-controller';
import { RewardsController } from '@/http/rewards-controller';
import { VaultController } from '@/http/vault-controller';
import { HandoverController } from '@/http/handover-controller';
import { InvestmentsController } from '@/http/investments-controller';
import { BrokersController } from '@/http/brokers-controller';
import { ImportsController } from '@/http/imports-controller';
import { ApiKeysController } from '@/http/api-keys-controller';
import { createMessageHandler } from '@/http/bank-messages';
import { createApiHandler } from '@/api/handler';
import { GmailController } from '@/http/gmail-controller';
import { EverydayController } from '@/http/everyday-controller';
import { createMcpHandler } from '@/mcp/http';
import { AccessController, BackupsController, LedgerController, SpacesController } from '@/http/controllers';
import { ErrorFilter } from '@/http/errors';
import { StatementsController } from '@/http/statements-controller';
import { TagsController } from '@/http/tags-controller';
import { HistoryController } from '@/http/history-controller';
import { addressOf, wrongOrigin } from '@/http/address';
import { limitVisitors } from '@/http/limits';
import { SameOriginGuard, SessionGuard } from '@/http/guards';
import type { Jobs } from '@/jobs';
import { loadFromGitHub, type LoadReleases } from '@/updates';
import {
  ASK_BROKER,
  ASK_MODEL,
  AUTH,
  BACKUPS,
  CONFIG,
  CONNECT_MAIL,
  DATABASE,
  GMAIL,
  JOBS,
  LOAD_MAIL,
  LOAD_RELEASES,
  SCANNER,
} from '@/http/tokens';

@Module({
  controllers: [
    AccessController,
    SpacesController,
    LedgerController,
    BackupsController,
    NotificationsController,
    AdminController,
    BillsController,
    ImportsController,
    InvestmentsController,
    BrokersController,
    AssetsController,
    GoalsController,
    SplittingController,
    BudgetsController,
    DashboardsController,
    RewardsController,
    VaultController,
    HandoverController,
    AssistantsController,
    EverydayController,
    GmailController,
    ApiKeysController,
    TagsController,
    StatementsController,
    HistoryController,
  ],
})
class AppModule {}

interface AppParts {
  config: Config;
  db: Database;
  backups: BackupService;
  jobs: Jobs;
  loadMail: LoadMail;
  /** Replaced in tests, so they never reach a real mail server. */
  connectMail?: ConnectMail;
  /** Replaced in tests, so they never ask a real AI model. */
  askModel?: AskModel;
  /** Replaced in tests, so they never ask Google. */
  gmail?: Gmail;
  /** Replaced in tests, so they never ask GitHub. */
  loadReleases?: LoadReleases;
  /** Replaced in tests, so they never ask a real broker. */
  askBroker?: AskBroker;
  /** Holds the built web app. Left out in development. */
  webFolder?: string;
}

/** Tries to get in with a link, from one visitor. */
const ENTRIES_PER_MINUTE = 20;
/** Where statements are sent, up to 8 MB. */
const STATEMENTS = [
  '/api/imports',
  '/api/brokers',
  '/api/investments/statements',
  '/api/investments/trades',
  '/api/gmail/statements',
];
const FILES = '/api/transactions/:id/files';
const PICTURE = '/api/me/picture';
const ORIGINALS = '/api/statements';

export async function createApp({
  config,
  db,
  backups,
  jobs,
  loadMail,
  connectMail = createMailer,
  webFolder,
  askModel = askAiModel,
  gmail = gmailApi,
  loadReleases = loadFromGitHub,
  askBroker = askRealBroker,
}: AppParts) {
  fixFeatures(config.features);
  const auth = createAuth(db, config);
  const app = await NestFactory.create<NestExpressApplication>(
    {
      module: AppModule,
      providers: [
        { provide: CONFIG, useValue: config },
        { provide: DATABASE, useValue: db },
        { provide: AUTH, useValue: auth },
        { provide: BACKUPS, useValue: backups },
        { provide: JOBS, useValue: jobs },
        { provide: LOAD_MAIL, useValue: loadMail },
        { provide: CONNECT_MAIL, useValue: connectMail },
        { provide: SCANNER, useValue: new Scanner(config.ML_URL) },
        { provide: ASK_MODEL, useValue: askModel },
        { provide: GMAIL, useValue: gmail },
        { provide: LOAD_RELEASES, useValue: loadReleases },
        { provide: ASK_BROKER, useValue: askBroker },
        SameOriginGuard,
        SessionGuard,
      ],
    },
    { bodyParser: false, logger: ['error', 'warn'] }
  );
  const secure = config.APP_URL?.startsWith('https:') ?? false;

  app.set('config', config);
  app.set('trust proxy', config.TRUST_PROXY);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          // Menus and dialogs add small style tags while open.
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:'],
          fontSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          upgradeInsecureRequests: secure ? [] : null,
        },
      },
      strictTransportSecurity: secure,
    })
  );
  app.use((request: Request, _: Response, next: NextFunction) => {
    request.headers[CLIENT_IP_HEADER] = request.ip ?? 'unknown';
    next();
  });
  app.use(limitVisitors(config.REQUESTS_PER_MINUTE));
  app.use('/api', (_: Request, response: Response, next: NextFunction) => {
    response.setHeader('Cache-Control', 'no-store');
    next();
  });
  // The login library reads the text itself, so it goes before the JSON parser. It has no limit of its own.
  const answerLogin = toNodeHandler(auth);
  app.use('/api/auth', express.text({ type: () => true, limit: '100kb' }), (request: Request, response: Response) => {
    if (!OPEN_PATHS.has(request.path)) return void response.status(404).json({ message: 'There is no such address.' });
    const problem = wrongOrigin(config, request);
    if (problem) return void response.status(403).json({ message: problem });
    // An empty text would count as content of an unknown type. Logging out sends none.
    if (request.body === '') request.body = undefined;
    answerLogin(request, response);
  });
  // Open to strangers, and nobody needs them often.
  if (config.REQUESTS_PER_MINUTE > 0) {
    app.use(['/api/setup', '/api/join', '/api/reset', '/api/links/check'], limitVisitors(ENTRIES_PER_MINUTE));
  }
  // Statements and files are larger than anything else that is sent. The server only takes them in for someone who is
  // logged in, or strangers could fill its memory. The real check of who may do what comes later, as everywhere.
  app.use(
    [...STATEMENTS, FILES, PICTURE, ORIGINALS],
    async (request: Request, response: Response, next: NextFunction) => {
      const session = await auth.api.getSession({ headers: fromNodeHeaders(request.headers) });
      if (session) next();
      else response.status(401).json({ message: 'Log in first.' });
    }
  );
  app.use(STATEMENTS, express.json({ limit: '8mb' }));
  app.use(FILES, express.raw({ type: () => true, limit: MOST_BYTES }));
  app.use(ORIGINALS, express.raw({ type: () => true, limit: MOST_STATEMENT_BYTES }));
  app.use(PICTURE, express.raw({ type: () => true, limit: MOST_PICTURE_BYTES }));
  app.use(express.json({ limit: '100kb' }));

  // AI assistants bring their own token instead of a login, so this stays outside the session checks below.
  app.use('/mcp', createMcpHandler(db));
  app.use('/bank-messages', createMessageHandler(db));
  // Other programs bring a key too. Cookies are not looked at there, so no other site can use someone's login.
  app.use(
    '/api/v1',
    createApiHandler(db, host => addressOf(config, host))
  );

  if (webFolder && existsSync(webFolder)) {
    // Only the app's own files. Answers with people's data stay uncompressed, so their size gives nothing away.
    app.use('/assets', compression());
    // File names in assets/ change with their content, so they can be kept forever.
    app.use(
      '/assets',
      express.static(join(webFolder, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false })
    );
    app.use(express.static(webFolder, { index: false }));
    app.use((request: Request, response: Response, next: NextFunction) => {
      if (request.method !== 'GET' || request.path.startsWith('/api/')) return next();
      response.sendFile('index.html', { root: webFolder });
    });
  }

  app.useGlobalGuards(app.get(SameOriginGuard), app.get(SessionGuard));
  app.useGlobalFilters(new ErrorFilter());
  app.enableShutdownHooks();
  // Someone who sends very slowly on purpose would otherwise keep connections busy for minutes. Answers may take longer.
  const server = app.getHttpServer();
  server.headersTimeout = 15_000;
  server.requestTimeout = 120_000;
  return app;
}
