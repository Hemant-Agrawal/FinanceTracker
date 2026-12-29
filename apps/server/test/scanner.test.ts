import { createServer, type RequestListener, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { Scanner } from '@/scanner';

const PAGE = {
  width: 100,
  height: 50,
  words: [
    {
      text: 'TOTAL',
      box: [
        [1, 1],
        [9, 1],
        [9, 5],
        [1, 5],
      ],
      score: 0.98,
    },
  ],
};
let server: Server | undefined;
afterEach(() => server?.close());

async function start(answerTo: RequestListener): Promise<Scanner> {
  server = createServer(answerTo);
  await new Promise<void>(done => server!.listen(0, '127.0.0.1', done));
  return new Scanner(`http://127.0.0.1:${(server.address() as AddressInfo).port}`);
}
const running =
  (status: number, body: unknown, seen: Buffer[] = []): RequestListener =>
  (request, response) => {
    request.on('data', part => seen.push(part as Buffer));
    request.on('end', () => {
      const isPing = request.url === '/ping';
      response.writeHead(isPing ? 200 : status);
      response.end(JSON.stringify(isPing ? { name: 'richebutler-ml' } : body));
    });
  };

describe('text recognition', () => {
  it('sends the picture and gives back the words with their place', async () => {
    const seen: Buffer[] = [];
    const scanner = await start(running(200, PAGE, seen));
    expect(await scanner.isThere()).toBe(true);
    expect(await scanner.read(Buffer.from('a picture').toString('base64'))).toEqual(PAGE);
    expect(Buffer.concat(seen).toString()).toBe('a picture');
  });

  it('is simply not there when it is not set up, stopped, or something else answers', async () => {
    for (const scanner of [new Scanner(undefined), new Scanner('http://127.0.0.1:9')]) {
      expect(await scanner.isThere()).toBe(false);
      await expect(scanner.read('QUJD')).rejects.toThrow('not running');
    }
    const other = await start((_, response) => response.end('{"name":"something else"}'));
    expect(await other.isThere()).toBe(false);
  });

  it('explains a bad picture, and does not trust a strange answer', async () => {
    await expect((await start(running(400, {}))).read('QUJD')).rejects.toThrow('cannot be opened');
    server!.close();
    await expect((await start(running(500, {}))).read('QUJD')).rejects.toThrow('did not answer');
    server!.close();
    await expect((await start(running(200, { words: 'all of them' }))).read('QUJD')).rejects.toThrow('did not answer');
  });
});
