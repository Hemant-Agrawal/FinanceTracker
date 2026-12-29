import { createTransport } from 'nodemailer';
import type { Config } from '@/config';

export interface Email {
  to: string[];
  subject: string;
  text: string;
}
export type SendEmail = (email: Email) => Promise<void>;

/** The server itself cannot be used right now, so no other email would get through either. */
export const isServerProblem = (error: unknown): boolean =>
  ['ECONNECTION', 'ECONNREFUSED', 'ETIMEDOUT', 'ESOCKET', 'EDNS', 'EAUTH', 'ENOAUTH', 'ETLS'].includes(
    String((error as { code?: unknown } | null)?.code)
  );

/** Empty when email is not set up. */
export function createMailer({ SMTP_URL, SMTP_FROM }: Config): SendEmail | null {
  if (!SMTP_URL || !SMTP_FROM) return null;
  const transport = createTransport(
    { url: SMTP_URL, connectionTimeout: 15_000, greetingTimeout: 15_000, socketTimeout: 30_000 },
    { from: SMTP_FROM }
  );
  return async ({ to, subject, text }) => {
    // One message each, so admins do not see each other's addresses.
    for (const address of to) await transport.sendMail({ to: address, subject, text });
  };
}
