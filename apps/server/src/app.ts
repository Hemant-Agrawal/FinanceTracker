import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { toNodeHandler } from 'better-auth/node';
import compression from 'compression';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { CLIENT_IP_HEADER, createAuth, OPEN_PATHS } from '@/auth';
import { Scanner } from '@/scanner';
import { askModel as askAiModel } from '@/ai-model';
import { askBroker as askRealBroker } from '@/broker-apis';
import type { AskBroker } from '@/core/brokers';
import type { AskModel } from '@/core/file-reader';
import type { BackupService } from '@/backup/service';
import type { Config } from '@/config';
import { fixFeatures } from '@/core/features';
import { MOST_BYTES } from '@/core/attachments';
import { MOST_PICTURE_BYTES } from '@/core/profile';
import type { Database } from '@/db/client';
import type { SendEmail } from '@/email';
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
import { EverydayController } from '@/http/everyday-controller';
import { createMcpHandler } from '@/mcp/http';
import { AccessController, BackupsController, LedgerController, SpacesController } from '@/http/controllers';
import { ErrorFilter } from '@/http/errors';
import { TagsController } from '@/http/tags-controller';
import { HistoryController } from '@/http/history-controller';
import { addressOf, wrongOrigin } from '@/http/address';
import { SameOriginGuard, SessionGuard } from '@/http/guards';
import type { Jobs } from '@/jobs';
import { loadFromGitHub, type LoadReleases } from '@/updates';
import {
  ASK_BROKER,
  ASK_MODEL,
  AUTH,
  BACKUPS,
  CONFIG,
  DATABASE,
  JOBS,
  LOAD_RELEASES,
  MAILER,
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
    ApiKeysController,
    TagsController,
    HistoryController,
  ],
})
class AppModule {}

interface AppParts {
  config: Config;
  db: Database;
  backups: BackupService;
  jobs: Jobs;
  /** Empty when email is not set up. */
  sendEmail: SendEmail | null;
  /** Replaced in tests, so they never ask a real AI model. */
  askModel?: AskModel;
  /** Replaced in tests, so they never ask GitHub. */
  loadReleases?: LoadReleases;
  /** Replaced in tests, so they never ask a real broker. */
  askBroker?: AskBroker;
  /** Holds the built web app. Left out in development. */
  webFolder?: string;
}

export async function createApp({
  config,
  db,
  backups,
  jobs,
  sendEmail,
  webFolder,
  askModel = askAiModel,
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
        { provide: MAILER, useValue: sendEmail },
        { provide: SCANNER, useValue: new Scanner(config.ML_URL) },
        { provide: ASK_MODEL, useValue: askModel },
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
  app.use('/api', (_: Request, response: Response, next: NextFunction) => {
    response.setHeader('Cache-Control', 'no-store');
    next();
  });
  // The login library reads the raw body, so it goes before the JSON parser.
  const answerLogin = toNodeHandler(auth);
  app.use('/api/auth', (request: Request, response: Response) => {
    if (!OPEN_PATHS.has(request.path)) return void response.status(404).json({ message: 'There is no such address.' });
    const problem = wrongOrigin(config, request);
    if (problem) return void response.status(403).json({ message: problem });
    answerLogin(request, response);
  });
  // Statements are larger than anything else that is sent.
  app.use(
    ['/api/imports', '/api/brokers', '/api/investments/statements', '/api/investments/trades'],
    express.json({ limit: '8mb' })
  );
  app.use('/api/transactions/:id/files', express.raw({ type: () => true, limit: MOST_BYTES }));
  app.use('/api/me/picture', express.raw({ type: () => true, limit: MOST_PICTURE_BYTES }));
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
  return app;
}
