import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { toNodeHandler } from 'better-auth/node';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { CLIENT_IP_HEADER, createAuth } from '@/auth';
import type { BackupService } from '@/backup/service';
import type { Config } from '@/config';
import { SetupCode } from '@/core/access';
import type { Database } from '@/db/client';
import { AccessController, BackupsController, LedgerController, SpacesController } from '@/http/controllers';
import { ErrorFilter } from '@/http/errors';
import { SameOriginGuard, SessionGuard } from '@/http/guards';
import { AUTH, BACKUPS, CONFIG, DATABASE, SETUP_CODE } from '@/http/tokens';

@Module({ controllers: [AccessController, SpacesController, LedgerController, BackupsController] })
class AppModule {}

interface AppParts {
  config: Config;
  db: Database;
  setupCode: SetupCode;
  backups: BackupService;
  /** Holds the built web app. Left out in development. */
  webFolder?: string;
}

export async function createApp({ config, db, setupCode, backups, webFolder }: AppParts) {
  const auth = createAuth(db, config);
  const app = await NestFactory.create<NestExpressApplication>(
    {
      module: AppModule,
      providers: [
        { provide: CONFIG, useValue: config },
        { provide: DATABASE, useValue: db },
        { provide: AUTH, useValue: auth },
        { provide: SETUP_CODE, useValue: setupCode },
        { provide: BACKUPS, useValue: backups },
        SameOriginGuard,
        SessionGuard,
      ],
    },
    { bodyParser: false, logger: ['error', 'warn'] }
  );
  const secure = config.APP_URL.startsWith('https:');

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
  app.use('/api/auth', toNodeHandler(auth));
  app.use(express.json({ limit: '100kb' }));

  if (webFolder && existsSync(webFolder)) {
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
