import { createServer, type AddressInfo } from 'node:net';
import { expect, it } from 'vitest';
import { readConfig } from '@/config';
import { createMailer } from '@/email';

const base = { DATABASE_URL: 'postgres://x', APP_SECRET: 'x'.repeat(32), APP_URL: 'http://localhost:3000' };

it('sends one message per person through the configured server', async () => {
  const received: string[] = [];
  const server = createServer(socket => {
    let inData = false;
    let buffer = '';
    socket.write('220 test\r\n');
    socket.on('data', chunk => {
      buffer += chunk;
      for (let end = buffer.indexOf('\r\n'); end !== -1; end = buffer.indexOf('\r\n')) {
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        received.push(line);
        if (inData) {
          if (line !== '.') continue;
          inData = false;
          socket.write('250 ok\r\n');
        } else if (line === 'DATA') {
          inData = true;
          socket.write('354 go\r\n');
        } else if (line === 'QUIT') socket.end('221 bye\r\n');
        else socket.write('250 ok\r\n');
      }
    });
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  const send = createMailer(
    readConfig({ ...base, SMTP_URL: `smtp://127.0.0.1:${port}`, SMTP_FROM: 'money@example.test' })
  );
  await send!({ to: ['a@example.test', 'b@example.test'], subject: 'Backup', text: 'It failed' });
  server.close();

  expect(received.filter(line => line.startsWith('RCPT'))).toEqual([
    'RCPT TO:<a@example.test>',
    'RCPT TO:<b@example.test>',
  ]);
  expect(received.filter(line => line === 'From: money@example.test')).toHaveLength(2);
  expect(received.filter(line => line.startsWith('To:')).every(line => line.split('@').length === 2)).toBe(true);
});

it('stays off when email is not set up', () => {
  expect(createMailer(readConfig(base))).toBeNull();
});
