import { t } from '@/lib/i18n';
import { startAuthentication, startRegistration, WebAuthnError } from '@simplewebauthn/browser';
import { request } from '@/lib/http';

export interface Passkey {
  id: string;
  name: string | null;
  createdAt: string;
}

/** Browsers tie a passkey to a name, so it does not work at a bare address such as 192.168.1.5. */
const hasName = !/^[\d.]+$|^\[/.test(location.hostname);
export const canUsePasskeys = window.isSecureContext && 'PublicKeyCredential' in window && hasName;

/** The browser's own messages are long and technical. */
function explain(error: unknown): never {
  if (error instanceof WebAuthnError) {
    if (error.code === 'ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED') {
      throw new Error('This device already has a passkey for your login.');
    }
    throw new Error('Your device did not finish that. Try again.');
  }
  // Closed by the person, or nothing was chosen in time.
  if (error instanceof DOMException || (error as Error)?.name === 'NotAllowedError') {
    throw new Error('Nothing was chosen. Try again, or use your password.');
  }
  throw error;
}

type RegistrationOptions = Parameters<typeof startRegistration>[0]['optionsJSON'];
type AuthenticationOptions = Parameters<typeof startAuthentication>[0]['optionsJSON'];

export async function addPasskey({ name, password }: { name: string; password: string }): Promise<void> {
  // First, so that a wrong password does not leave a passkey on the device that opens nothing.
  await request('POST', '/auth/passkey/check-password', { password });
  const optionsJSON = await request<RegistrationOptions>('GET', '/auth/passkey/generate-register-options');
  const response = await startRegistration({ optionsJSON }).catch(explain);
  await request('POST', '/auth/passkey/verify-registration', { response, name, password });
}

export async function askForPasskey(): Promise<void> {
  const optionsJSON = await request<AuthenticationOptions>('GET', '/auth/passkey/generate-authenticate-options');
  const response = await startAuthentication({ optionsJSON }).catch(explain);
  await request('POST', '/auth/passkey/verify-authentication', { response });
}

/** A first name for it, which can be changed before it is saved. */
export function deviceName(): string {
  const agent = navigator.userAgent;
  const kinds: [RegExp, string][] = [
    [/iPhone/, 'iPhone'],
    [/iPad/, 'iPad'],
    [/Android/, t('Android phone')],
    [/Mac/, t('Mac')],
    [/Windows/, t('Windows computer')],
    [/Linux/, t('Linux computer')],
  ];
  return kinds.find(([pattern]) => pattern.test(agent))?.[1] ?? t('This device');
}
