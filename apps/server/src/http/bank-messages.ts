import express, { type Request, type Response, type Router } from 'express';
import { openMessageKey, receiveMessage } from '@/core/messages';
import type { Database } from '@/db/client';
import { Limiter } from '@/http/limits';
import { cleaned } from '@/core/clean-text';

/**
 * The address phones send bank messages to, as plain text or as JSON with a `text`. A key opens only this, and the
 * answer never says anything about someone's money.
 */
export function createMessageHandler(db: Database): Router {
  const router = express.Router();
  const limiter = new Limiter(60);
  router.use(express.text({ type: 'text/plain', limit: '10kb' }));
  router.all('/', async (request: Request, response: Response) => {
    response.setHeader('Cache-Control', 'no-store');
    try {
      const token = /^Bearer (\S{1,200})$/i.exec(request.headers.authorization ?? '')?.[1];
      const key = token ? await openMessageKey(db, token) : null;
      if (!key)
        return void response.status(401).json({ message: 'This needs a key from the app, under Bank messages.' });
      if (request.method !== 'POST') return void response.status(405).json({ message: 'Only POST is supported.' });
      if (!limiter.allows(key.id))
        return void response.status(429).json({ message: 'Too many messages. Wait a minute.' });
      const body: unknown = request.body;
      const text = typeof body === 'string' ? body : (body as { text?: unknown } | undefined)?.text;
      if (typeof text !== 'string' || !text.trim()) {
        return void response.status(400).json({ message: 'Send the message as text.' });
      }
      response.json(await receiveMessage(db, key.actor, cleaned(text.slice(0, 5000))));
    } catch (error) {
      // Never the message, and no database error, because that would hold it.
      console.error('A bank message could not be read:', error instanceof Error ? error.name : 'unknown reason');
      response.status(500).json({ message: 'Something went wrong on the server.' });
    }
  });
  return router;
}
