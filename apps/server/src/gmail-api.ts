import { z } from 'zod';
import { AccessEnded, GMAIL_SCOPE, RETURN_ADDRESS, type Gmail } from '@/core/gmail';
import type { Mail } from '@/core/bank-mail';
import { CoreError } from '@/core/errors';

// The only place that talks to Google. Errors never hold a token, or anything of a mail.

const TOKENS = 'https://oauth2.googleapis.com/token';
const REVOKE = 'https://oauth2.googleapis.com/revoke';
const MAILBOX = 'https://gmail.googleapis.com/gmail/v1/users/me';
const PATIENCE_MS = 30_000;

const tokens = z.object({
  access_token: z.string(),
  refresh_token: z.string().optional(),
  scope: z.string().optional(),
});
const refusal = z.object({ error: z.string() });

async function askForToken(body: Record<string, string>) {
  const response = await fetch(TOKENS, {
    method: 'POST',
    signal: AbortSignal.timeout(PATIENCE_MS),
    body: new URLSearchParams(body),
  });
  const answer: unknown = await response.json().catch(() => null);
  if (response.ok) return tokens.parse(answer);
  const reason = refusal.safeParse(answer).data?.error;
  if (reason === 'invalid_grant') throw new AccessEnded('Google ended the access');
  if (reason === 'invalid_client' || reason === 'unauthorized_client') {
    throw new CoreError('invalid', 'Google does not know this client. Check the client ID and its secret.');
  }
  throw new Error(`Google answered with status ${response.status}`);
}

async function read<T>(token: string, path: string): Promise<T> {
  const response = await fetch(MAILBOX + path, {
    signal: AbortSignal.timeout(PATIENCE_MS),
    headers: { authorization: `Bearer ${token}` },
  });
  if (response.ok) return (await response.json()) as T;
  await response.body?.cancel();
  if (response.status === 401) throw new AccessEnded('Google refused the access');
  throw new Error(`Gmail answered with status ${response.status}`);
}

export const gmailApi: Gmail = {
  async exchange({ clientId, clientSecret }, code, verifier) {
    let answer: z.infer<typeof tokens>;
    try {
      answer = await askForToken({
        grant_type: 'authorization_code',
        client_id: clientId,
        client_secret: clientSecret,
        code,
        code_verifier: verifier,
        redirect_uri: RETURN_ADDRESS,
      });
    } catch (error) {
      if (error instanceof CoreError) throw error;
      if (error instanceof AccessEnded) {
        throw new CoreError('invalid', 'This address was used before or is too old. Start again with the first step.');
      }
      throw new CoreError('conflict', 'Google cannot be reached right now. Try again later.');
    }
    // On Google's page, each permission can be left out.
    if (!answer.refresh_token || !answer.scope?.split(' ').includes(GMAIL_SCOPE)) {
      throw new CoreError('invalid', 'Google gave no permission to read mail. Start again, and tick the box for it.');
    }
    const token = answer.access_token;
    // Also shows whether the Gmail API was turned on for this client.
    await read(token, '/profile').catch(() => {
      throw new CoreError('conflict', 'Gmail did not answer. Turn on the Gmail API for your Google project first.');
    });
    return { refreshToken: answer.refresh_token, token };
  },

  async open({ clientId, clientSecret }, refreshToken) {
    const answer = await askForToken({
      grant_type: 'refresh_token',
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
    });
    return answer.access_token;
  },

  async addressOf(token) {
    return (await read<{ emailAddress: string }>(token, '/profile')).emailAddress;
  },

  async list(token, search, page) {
    const query = new URLSearchParams({ q: search, maxResults: '500', ...(page && { pageToken: page }) });
    const found = await read<{ messages?: { id: string }[]; nextPageToken?: string }>(token, `/messages?${query}`);
    return { ids: (found.messages ?? []).map(item => item.id), next: found.nextPageToken };
  },

  get: (token, id) => read<Mail>(token, `/messages/${encodeURIComponent(id)}?format=full`),

  async file(token, mailId, fileId) {
    const path = `/messages/${encodeURIComponent(mailId)}/attachments/${encodeURIComponent(fileId)}`;
    return Buffer.from((await read<{ data: string }>(token, path)).data, 'base64url');
  },

  async revoke(refreshToken) {
    await fetch(REVOKE, {
      method: 'POST',
      signal: AbortSignal.timeout(PATIENCE_MS),
      body: new URLSearchParams({ token: refreshToken }),
    });
  },
};
