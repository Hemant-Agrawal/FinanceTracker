import express, { type Request, type Response, type Router } from 'express';
import { z } from 'zod';
import { openApi } from '@/api/openapi';
import { ROUTES, type Route } from '@/api/routes';
import { openApiKey } from '@/core/api-keys';
import { CoreError, explained } from '@/core/errors';
import { localTime } from '@/core/schedule';
import type { Database } from '@/db/client';
import { STATUS } from '@/http/errors';
import { sendFile } from '@/http/tags-controller';
import { Limiter } from '@/http/limits';
import { cleaned } from '@/core/clean-text';
import { explain, plainWords } from '@/http/plain-words';

const PER_MINUTE = 120;

class Refused extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
  }
}

function check(schema: z.ZodType | undefined, value: unknown): unknown {
  if (!schema) return undefined;
  const result = schema.safeParse(cleaned(value ?? {}), { error: plainWords });
  if (result.success) return result.data;
  const { path, message } = explain(result.error);
  // A program needs to know which field it was.
  throw new Refused(400, `${path || 'Request'}: ${message}`);
}

/** The address for people's own scripts and tools. Only a key opens it, never a login cookie. */
export function createApiHandler(db: Database, addressFor: (host?: string) => string): Router {
  const router = express.Router();
  const limiter = new Limiter(PER_MINUTE);

  const answer = (route: Route) => async (request: Request, response: Response) => {
    try {
      const token = /^Bearer (\S{1,200})$/i.exec(request.headers.authorization ?? '')?.[1];
      const key = token ? await openApiKey(db, token) : null;
      if (!key) {
        response.setHeader('WWW-Authenticate', 'Bearer');
        throw new Refused(401, 'This needs a key. Create one in the app under Settings.');
      }
      if (!limiter.allows(key.id)) {
        response.setHeader('Retry-After', '60');
        throw new Refused(429, 'Too many requests. Wait a minute.');
      }
      if (route.writes && key.access !== 'write') throw new Refused(403, 'This key may only read.');
      const result = await route.run({
        db,
        actor: key.actor,
        today: localTime(new Date(), key.timezone).day,
        id: route.path.includes('{id}') ? String(check(z.uuid('Not a valid id.'), request.params.id)) : '',
        query: check(route.query, request.query),
        body: check(route.body, request.body),
      });
      if (route.isFile) sendFile(response, result as Parameters<typeof sendFile>[1]);
      else if (result === undefined) response.status(204).end();
      else response.json(result);
    } catch (raised) {
      const error = explained(raised);
      if (error instanceof Refused) return void response.status(error.status).json({ message: error.message });
      if (error instanceof CoreError) {
        return void response.status(STATUS[error.kind]).json({ message: error.message });
      }
      // Database errors carry the values being saved, so only the outline is logged.
      console.error('API request failed:', (error as { cause?: { code?: string } })?.cause?.code ?? 'unknown reason');
      response.status(500).json({ message: 'Something went wrong on the server. Nothing was saved.' });
    }
  };

  // Says what there is, and nothing about anyone. The same for every server of this version.
  router.get(
    '/openapi.json',
    (request: Request, response: Response) => void response.json(openApi(addressFor(request.headers.host)))
  );
  for (const route of ROUTES) router[route.method](route.path.replace('{id}', ':id'), answer(route));
  router.use(
    (_: Request, response: Response) => void response.status(404).json({ message: 'There is no such address.' })
  );
  return router;
}
