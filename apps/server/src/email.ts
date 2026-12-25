import { createTransport } from 'nodemailer';
import type { Config } from '@/config';

export interface Email {
  to: string[];
  subject: string;
  text: string;
}
export type SendEmail = (email: Email) => Promise<void>;

/** Empty when email is not set up. */
export function createMailer({ SMTP_URL, SMTP_FROM }: Config): SendEmail | null {
  if (!SMTP_URL || !SMTP_FROM) return null;
  const transport = createTransport(
    { url: SMTP_URL, connectionTimeout: 15_000, socketTimeout: 30_000 },
    { from: SMTP_FROM }
  );
  return async ({ to, subject, text }) => {
    // One message each, so admins do not see each other's addresses.
    for (const address of to) await transport.sendMail({ to: address, subject, text });
  };
}
