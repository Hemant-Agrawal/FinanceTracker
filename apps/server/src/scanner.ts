import type { ScanPage } from '@richebutler/contract';
import { z } from 'zod';
import { CoreError } from '@/core/errors';

const point = z.tuple([z.number(), z.number()]);
const answer = z.object({
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  words: z
    .array(z.object({ text: z.string().max(1000), box: z.tuple([point, point, point, point]), score: z.number() }))
    .max(5000),
});

/** A Raspberry Pi needs a while for a full page. */
const PATIENCE_MS = 120_000;
const LOOK_AGAIN_MS = 30_000;

/** Talks to the text recognition in machine-learning. Everything else works without it. */
export class Scanner {
  private looked = { at: 0, isThere: false };

  constructor(private readonly url: string | undefined) {}

  /** Whether it is running. Asked at most every half minute, because people see it each time they open the page. */
  async isThere(): Promise<boolean> {
    if (!this.url) return false;
    if (Date.now() - this.looked.at < LOOK_AGAIN_MS) return this.looked.isThere;
    const isThere = await fetch(new URL('/ping', this.url), { redirect: 'error', signal: AbortSignal.timeout(2000) })
      .then(async response => ((await response.json()) as { name?: unknown }).name === 'richebutler-ml')
      .catch(() => false);
    this.looked = { at: Date.now(), isThere };
    return isThere;
  }

  /** Finds the text in a JPEG. The picture is not kept anywhere. */
  async read(picture: string): Promise<ScanPage> {
    if (!(await this.isThere())) throw new CoreError('conflict', 'Text recognition is not running on this server.');
    const response = await fetch(new URL('/read-text', this.url), {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(PATIENCE_MS),
      headers: { 'content-type': 'image/jpeg' },
      body: Buffer.from(picture, 'base64'),
    }).catch(() => null);
    if (response?.status === 400) throw new CoreError('invalid', 'This picture cannot be opened. Take it again.');
    const page = response?.ok ? answer.safeParse(await response.json().catch(() => null)).data : undefined;
    if (page) return page;
    // It may have stopped, so the next look is a real one.
    this.looked.at = 0;
    throw new CoreError('conflict', 'Text recognition did not answer. Try again in a minute.');
  }
}
