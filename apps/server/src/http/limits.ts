import { isIPv6 } from 'node:net';
import type { NextFunction, Request, RequestHandler, Response } from 'express';

/** Counts requests per key. Enough for any ordinary use, and a stop for whoever runs in circles. */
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

/**
 * Who counts as one visitor. With IPv6 that is a whole home network (/64), because every device there can use as many
 * addresses as it likes.
 */
export function visitorOf(address: string | undefined): string {
  if (!address) return 'unknown';
  const plain = address.replace(/%.*$/, '').toLowerCase();
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(plain)?.[1];
  if (mapped) return mapped;
  if (!isIPv6(plain)) return plain;
  const [start, end] = plain.split('::').map(side => side.split(':').filter(Boolean));
  const groups = end ? [...start!, ...Array<string>(8 - start!.length - end.length).fill('0'), ...end] : start!;
  return groups
    .slice(0, 4)
    .map(group => parseInt(group, 16).toString(16))
    .join(':');
}

/** Refuses a visitor who asks too often, before anything they sent is read. Zero turns it off. */
export function limitVisitors(perMinute: number): RequestHandler {
  const limiter = new Limiter(perMinute);
  return (request: Request, response: Response, next: NextFunction) => {
    if (perMinute === 0 || limiter.allows(visitorOf(request.ip))) return next();
    response.setHeader('Retry-After', '60');
    response.setHeader('Cache-Control', 'no-store');
    response.status(429).json({ message: 'That was a lot at once. Wait a minute.' });
  };
}
