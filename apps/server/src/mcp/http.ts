import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import type { Request, Response } from 'express';
import { openConnection } from '@/core/ai';
import { cleaned } from '@/core/clean-text';
import type { Database } from '@/db/client';
import { createMcpServer } from '@/mcp/server';

/** Counts requests per connection. Enough for any conversation, and a stop for one that runs in circles. */
export class Limiter {
  constructor(private readonly perMinute: number) {}

  private counts = new Map<string, number>();
  private minute = 0;

  allows(id: string): boolean {
    const minute = Math.floor(Date.now() / 60_000);
    if (minute !== this.minute) {
      this.minute = minute;
      this.counts.clear();
    }
    const count = (this.counts.get(id) ?? 0) + 1;
    this.counts.set(id, count);
    return count <= this.perMinute;
  }
}

/** The address AI assistants connect to. Each request stands alone, so there are no sessions to keep or to steal. */
export function createMcpHandler(db: Database) {
  const limiter = new Limiter(120);
  const refuse = (response: Response, status: number, message: string) =>
    response.status(status).json({ jsonrpc: '2.0', error: { code: -32000, message }, id: null });

  return async (request: Request, response: Response): Promise<void> => {
    response.setHeader('Cache-Control', 'no-store');
    try {
      // Only from the header. A token in the address would end up in logs.
      const token = /^Bearer (\S{1,200})$/i.exec(request.headers.authorization ?? '')?.[1];
      const connection = token ? await openConnection(db, token) : null;
      if (!connection) {
        response.setHeader('WWW-Authenticate', 'Bearer');
        refuse(response, 401, 'This needs a valid access token. Create one in the app under AI assistants.');
        return;
      }
      if (request.method !== 'POST') {
        response.setHeader('Allow', 'POST');
        refuse(response, 405, 'Only POST is supported.');
        return;
      }
      if (!limiter.allows(connection.id)) {
        response.setHeader('Retry-After', '60');
        refuse(response, 429, 'Too many requests. Wait a minute.');
        return;
      }
      const server = createMcpServer(db, connection);
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
      response.on('close', () => {
        void transport.close();
        void server.close();
      });
      await server.connect(transport);
      await transport.handleRequest(request, response, cleaned(request.body));
    } catch (error) {
      console.error('AI assistant request failed:', error instanceof Error ? error.name : 'unknown reason');
      if (!response.headersSent) refuse(response, 500, 'Something went wrong on the server. Nothing was saved.');
    }
  };
}
