import { createServer, type AddressInfo } from 'node:net';
import { expect, it } from 'vitest';
import { createMailer } from '@/email';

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
        } else if (line === 'STARTTLS') socket.write('502 not here\r\n');
        else if (line === 'QUIT') socket.end('221 bye\r\n');
        else socket.write('250 ok\r\n');
      }
    });
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  const email = { to: ['a@example.test', 'b@example.test'], subject: 'Backup', text: 'It failed' };
  await createMailer(`smtp://127.0.0.1:${port}`, 'money@example.test')(email);

  // This server offers no encryption, so nothing may be sent when that was asked for.
  const plain = { host: '127.0.0.1', port, ignoreCertificate: false, user: '', password: null };
  const count = received.length;
  await createMailer({ ...plain, security: 'none' }, 'money@example.test')({ ...email, to: ['c@example.test'] });
  expect(received.slice(count)).toContain('RCPT TO:<c@example.test>');
  await expect(
    createMailer({ ...plain, security: 'starttls' }, 'money@example.test')({ ...email, to: ['d@example.test'] })
  ).rejects.toMatchObject({ code: expect.stringMatching(/ETLS|ESOCKET/) });
  expect(received).not.toContain('RCPT TO:<d@example.test>');
  server.close();

  expect(received.filter(line => line.startsWith('RCPT'))).toEqual([
    'RCPT TO:<a@example.test>',
    'RCPT TO:<b@example.test>',
    'RCPT TO:<c@example.test>',
  ]);
  expect(received.filter(line => line === 'From: money@example.test')).toHaveLength(3);
  expect(received.filter(line => line.startsWith('To:')).every(line => line.split('@').length === 2)).toBe(true);
});
