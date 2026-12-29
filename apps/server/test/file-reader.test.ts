import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { askModel } from '@/ai-model';
import type { Actor } from '@/core/actor';
import {
  checkAnswer,
  getReader,
  getReaderSettings,
  isLocalHost,
  moveReaderKey,
  readPart,
  removeReader,
  setReader,
  type AskModel,
} from '@/core/file-reader';
import { FieldCipher } from '@/core/secrets';
import type { Database } from '@/db/client';
import { auditLog, serverSetting } from '@/db/schema';
import { createAdmin, createDatabase, createMember, openAccount, privateSpace } from './helpers';

const cipher = new FieldCipher('a-secret-that-is-only-for-these-tests');
const KEY = 'made-up-key-1234';
const row = { date: '2026-11-05', description: 'TEA STALL', direction: 'out', amount: '40.00', balance: null };
const answers = (...transactions: unknown[]) => ({ transactions });

let db: Database;
let admin: Actor;
let asked: Parameters<AskModel>[] = [];
const fake: AskModel = async (...question) => {
  asked.push(question);
  return answers(row);
};
const claude = { provider: 'claude', address: '', model: 'claude-opus-5-6' } as const;

beforeAll(async () => {
  ({ db } = await createDatabase());
  admin = await createAdmin(db);
});
beforeEach(() => {
  asked = [];
});

describe('setting it up', () => {
  it('is only for admins, is tried first, and keeps the key encrypted', async () => {
    const member = await createMember(db, admin, 'member');
    await expect(setReader(db, cipher, fake, member, { ...claude, key: KEY })).rejects.toThrow('Only server admins');
    await expect(getReaderSettings(db, member)).rejects.toThrow('Only server admins');
    await expect(setReader(db, cipher, fake, admin, claude)).rejects.toThrow('Enter the API key');
    await expect(
      setReader(db, cipher, async () => answers({ ...row, amount: '4.00' }), admin, { ...claude, key: KEY })
    ).rejects.toThrow('could not read a simple test line');
    expect(await getReader(db, admin)).toBeNull();

    await setReader(db, cipher, fake, admin, { ...claude, key: KEY });
    expect(await getReader(db, member)).toEqual({
      model: 'claude-opus-5-6',
      host: 'api.anthropic.com',
      isLocal: false,
    });
    expect(await getReaderSettings(db, admin)).toEqual({ ...claude, hasKey: true });
    const [saved] = await db.select().from(serverSetting).where(eq(serverSetting.key, 'file_reader'));
    expect(JSON.stringify(saved)).not.toContain(KEY);
  });

  it('keeps the key for a new model, but never sends it to another address', async () => {
    await setReader(db, cipher, fake, admin, { ...claude, model: 'claude-haiku-5-5' });
    expect(asked[0]![0].key).toBe(KEY);
    await setReader(db, cipher, fake, admin, {
      provider: 'compatible',
      address: 'https://ai.example.com/v1/',
      model: 'some-model',
    });
    expect(asked[1]![0]).toMatchObject({ address: 'https://ai.example.com/v1', key: null });
  });

  it('refuses addresses that would show the key or reach where they should not', async () => {
    const at = (address: string) => setReader(db, cipher, fake, admin, { provider: 'compatible', address, model: 'm' });
    await expect(at('http://ai.example.com/v1')).rejects.toThrow('https');
    await expect(at('http://169.254.169.254/latest')).rejects.toThrow('cannot be used');
    await expect(at('file:///etc/passwd')).rejects.toThrow('plain http');
    await expect(at('https://me:secret@ai.example.com')).rejects.toThrow('plain http');
    await expect(at('ollama')).rejects.toThrow('whole address');
    expect(asked).toEqual([]);
    expect(
      ['localhost', 'ollama', '10.1.2.3', '192.168.1.20', '100.100.1.1', 'host.docker.internal', '[::1]'].every(
        isLocalHost
      )
    ).toBe(true);
    expect(['8.8.8.8', '172.40.0.1', 'example.com', 'local.example.com', '[2001:db8::1]'].some(isLocalHost)).toBe(
      false
    );
  });

  it('moves the key to a new APP_SECRET, and forgets one that is lost', async () => {
    await setReader(db, cipher, fake, admin, { ...claude, key: KEY });
    const next = new FieldCipher('another-secret-that-is-only-for-tests');
    await db.transaction(tx => moveReaderKey(tx, cipher, next));
    await setReader(db, next, fake, admin, claude);
    expect(asked.at(-1)![0].key).toBe(KEY);
    await db.transaction(tx => moveReaderKey(tx, null, cipher));
    expect(await getReader(db, admin)).toBeNull();
  });
});

describe('reading a part of a file', () => {
  it('asks with the text only, for accounts the person may change, and logs no content', async () => {
    const actor = await createMember(db, admin, 'reader');
    const other = await createMember(db, admin, 'other');
    const accountId = await openAccount(db, actor, await privateSpace(db, actor), 'HDFC');
    const text = '05/11/2026 TEA STALL 40.00';
    const read = (who: Actor) => readPart(db, cipher, fake, who, { accountId, text });
    await expect(read(actor)).rejects.toThrow('not set up');
    await setReader(db, cipher, fake, admin, { ...claude, key: KEY });
    asked = [];
    await expect(read(other)).rejects.toThrow('Account not found');
    await expect(read({ ...actor, via: 'ai' })).rejects.toThrow('assistant');
    expect(asked).toEqual([]);
    expect(await read(actor)).toEqual({ rows: [row], leftOut: 0, doubts: [] });
    expect(asked[0]![1]).toMatchObject({ text, picture: undefined });
    const logged = await db.select().from(auditLog).where(eq(auditLog.action, 'reader.use'));
    expect(logged.map(item => item.detail)).toEqual([{ to: 'api.anthropic.com', what: 'text' }]);
    await removeReader(db, admin);
    await expect(read(actor)).rejects.toThrow('not set up');
  });

  it('trusts nothing in the answer', () => {
    const check = (...items: unknown[]) => checkAnswer(answers(...items), '2026-11-30', '05/11 TEA STALL 1,040.00');
    expect(check({ ...row, amount: '1,040.00' })).toEqual({
      rows: [{ ...row, amount: '1040.00' }],
      leftOut: 0,
      doubts: [],
    });
    // An amount the text does not have.
    expect(check(row).doubts).toEqual(['2026-11-05']);
    expect(
      check(
        { ...row, date: '2026-02-30' },
        { ...row, date: '2027-01-01' },
        { ...row, amount: '0' },
        { ...row, amount: 'lots' },
        { ...row, direction: 'sideways' },
        'nonsense'
      )
    ).toMatchObject({ rows: [], leftOut: 6 });
    expect(check({ ...row, description: 'a\u202Eb\n c' }).rows[0]!.description).toBe('a b c');
    for (const answer of [null, 'text', { rows: [] }]) {
      expect(() => checkAnswer(answer, '2026-11-30')).toThrow('no usable answer');
    }
  });
});

describe('a model on one’s own computer', () => {
  let server: Server;
  let address: string;
  const requests: { headers: IncomingMessage['headers']; body: Record<string, unknown> }[] = [];
  let respond: (body: Record<string, unknown>) => { status: number; content?: string; location?: string };

  beforeAll(async () => {
    server = createServer((request, response) => {
      let text = '';
      request.on('data', part => (text += part));
      request.on('end', () => {
        const body = JSON.parse(text) as Record<string, unknown>;
        requests.push({ headers: request.headers, body });
        const { status, content, location } = respond(body);
        response.writeHead(status, { 'content-type': 'application/json', ...(location && { location }) });
        response.end(
          JSON.stringify({ choices: [{ message: { content }, finish_reason: 'stop' }], error: 'secret detail' })
        );
      });
    });
    await new Promise<void>(done => server.listen(0, '127.0.0.1', done));
    address = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`;
  });
  afterAll(() => server.close());
  beforeEach(() => {
    requests.length = 0;
  });
  const ask = (question = {}) =>
    askModel(
      { provider: 'compatible', address, model: 'small', key: KEY },
      { instructions: 'Copy.', text: 'x', ...question }
    );

  it('sends the key and the schema, and reads answers with thoughts around them', async () => {
    respond = () => ({
      status: 200,
      content: `<think>{hm}</think>\`\`\`json\n${JSON.stringify(answers(row))}\n\`\`\``,
    });
    expect(await ask()).toEqual(answers(row));
    expect(requests[0]!.headers.authorization).toBe(`Bearer ${KEY}`);
    expect(requests[0]!.body).toMatchObject({ model: 'small', response_format: { type: 'json_schema' } });
    await ask({ text: undefined, picture: 'QUJD' });
    expect(JSON.stringify(requests[1]!.body)).toContain('data:image/jpeg;base64,QUJD');
  });

  it('tries again without a schema for programs that do not know it', async () => {
    respond = body => (body.response_format ? { status: 400 } : { status: 200, content: JSON.stringify(answers(row)) });
    expect(await ask()).toEqual(answers(row));
    expect(requests).toHaveLength(2);
  });

  it('explains failures without repeating what the other side said, and follows no redirect', async () => {
    for (const [status, message] of [
      [401, 'key was refused'],
      [404, 'not found'],
      [429, 'reached its limit'],
      [500, 'cannot be reached'],
    ] as const) {
      respond = () => ({ status });
      const error = await ask().catch((raised: Error) => raised);
      expect((error as Error).message).toContain(message);
      expect((error as Error).message).not.toContain('secret detail');
    }
    respond = () => ({ status: 200, content: 'Sorry, I cannot.' });
    await expect(ask()).rejects.toThrow('no usable answer');
    requests.length = 0;
    respond = () => ({ status: 307, location: `${address}/elsewhere` });
    await expect(ask()).rejects.toThrow('cannot be reached');
    expect(requests).toHaveLength(1);
  });
});
