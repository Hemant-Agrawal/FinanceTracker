import { createTransport } from 'nodemailer';
import type { EmailSettings } from '@richebutler/contract';

export interface Email {
  to: string[];
  subject: string;
  text: string;
}
export type SendEmail = (email: Email) => Promise<void>;

export type SmtpServer = Pick<EmailSettings, 'host' | 'port' | 'security' | 'ignoreCertificate' | 'user'> & {
  password: string | null;
};

/** The server itself cannot be used right now, so no other email would get through either. */
export const isServerProblem = (error: unknown): boolean =>
  ['ECONNECTION', 'ECONNREFUSED', 'ETIMEDOUT', 'ESOCKET', 'EDNS', 'EAUTH', 'ENOAUTH', 'ETLS'].includes(
    String((error as { code?: unknown } | null)?.code)
  );

const LIMITS = { connectionTimeout: 15_000, greetingTimeout: 15_000, socketTimeout: 30_000 };

/** The way to one mail server: as an admin entered it in the app, or as a whole address from SMTP_URL. */
export function createMailer(server: SmtpServer | string, from: string): SendEmail {
  const transport =
    typeof server === 'string'
      ? createTransport({ url: server, ...LIMITS }, { from })
      : createTransport(
          {
            host: server.host,
            port: server.port,
            secure: server.security === 'tls',
            // Without it, a mail server or someone in between could quietly go on unencrypted.
            requireTLS: server.security === 'starttls',
            ignoreTLS: server.security === 'none',
            tls: { rejectUnauthorized: !server.ignoreCertificate },
            ...(server.user && { auth: { user: server.user, pass: server.password ?? '' } }),
            ...LIMITS,
          },
          { from }
        );
  return async ({ to, subject, text }) => {
    // One message each, so admins do not see each other's addresses.
    for (const address of to) await transport.sendMail({ to: address, subject, text });
  };
}
