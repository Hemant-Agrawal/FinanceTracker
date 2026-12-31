import { request } from '@/lib/http';
import { PasswordNeeded } from '@/lib/open-pdf';

/** The saved passwords in plain text, to try on a file. */
export const openPasswords = () => request<{ id: string; password: string }[]>('POST', '/file-passwords/open');

/**
 * Opens a file with the password given, or without one with those that were saved. Fails with PasswordNeeded when none
 * of them fits.
 */
export async function withPassword<T>(
  read: (password: string) => Promise<T>,
  given: string
): Promise<{ content: T; password: string }> {
  try {
    return { content: await read(given), password: given };
  } catch (error) {
    if (given || !(error instanceof PasswordNeeded)) throw error;
    // Without them, for example without a connection, the person is asked as before.
    for (const { password } of await openPasswords().catch(() => [])) {
      try {
        return { content: await read(password), password };
      } catch (next) {
        if (!(next instanceof PasswordNeeded)) throw next;
      }
    }
    throw error;
  }
}
