import { and, eq, gt } from 'drizzle-orm';
import { notify } from '@/core/notifications';
import type { Database } from '@/db/client';
import { authSession, authUser } from '@/db/schema';

/** Far more than anyone mistypes, and far too few to find a password. */
export const MOST_GUESSES = 50;
const HOUR = 3_600_000;
/** So that made-up emails cannot fill the memory. */
const MOST_EMAILS = 20_000;

const keyOf = (email: string) => email.trim().toLowerCase().slice(0, 320);

/**
 * Counts wrong passwords for each email, wherever they come from. The limit for each address does not stop someone who
 * guesses from thousands of them. Emails without a login count the same, so this tells nobody who has one.
 */
export class PasswordGuesses {
  private readonly tries = new Map<string, { count: number; until: number }>();

  constructor(private readonly db: Database) {}

  private current(key: string, now: number) {
    const found = this.tries.get(key);
    return found && found.until > now ? found : undefined;
  }

  /**
   * Whether another password may be tried. Counts it as wrong until `right` is called, so many at once cannot slip by.
   * Someone on a network where they are logged in already gets in, or a stranger could lock them out by guessing.
   */
  async allows(email: string, visitor: string, networkOf: (address: string) => string): Promise<boolean> {
    const key = keyOf(email);
    const now = Date.now();
    let found = this.current(key, now);
    if (!found) {
      this.tries.delete(key);
      if (this.tries.size >= MOST_EMAILS) this.tries.delete(this.tries.keys().next().value!);
      found = { count: 0, until: now + HOUR };
      this.tries.set(key, found);
    }
    found.count++;
    if (found.count <= MOST_GUESSES) return true;
    if (found.count === MOST_GUESSES + 1) await this.warn(key);
    const known = await this.db
      .select({ address: authSession.ipAddress })
      .from(authSession)
      .innerJoin(authUser, eq(authUser.id, authSession.userId))
      .where(and(eq(authUser.email, key), gt(authSession.expiresAt, new Date(now))));
    return known.some(({ address }) => address && networkOf(address) === visitor);
  }

  right(email: string): void {
    this.tries.delete(keyOf(email));
  }

  private async warn(email: string): Promise<void> {
    const [user] = await this.db.select({ id: authUser.id }).from(authUser).where(eq(authUser.email, email));
    if (!user) return;
    await notify(this.db, [user.id], {
      category: 'security',
      title: 'Someone is guessing your password',
      body: 'Logging in with it is paused for up to an hour on new devices. A passkey still works. Turn on two-factor codes if they are off.',
    });
  }
}
