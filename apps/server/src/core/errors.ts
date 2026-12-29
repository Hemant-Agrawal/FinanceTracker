export type ErrorKind = 'invalid' | 'forbidden' | 'missing' | 'conflict';

/** A problem the person can understand and act on. The message is safe to show. */
export class CoreError extends Error {
  constructor(
    readonly kind: ErrorKind,
    message: string
  ) {
    super(message);
  }
}

/** Raised by the database itself, see migration 0020. */
const LOCK_CODE = 'FT001';

export const LOCKED =
  'This would change a balance that was already checked against the bank. Unlock that account first, on its own page.';

/** Turns a refusal of the database into words. Anything else stays what it is. */
export function explained(error: unknown): unknown {
  for (let cause = error; cause instanceof Error; cause = cause.cause) {
    if ((cause as { code?: string }).code === LOCK_CODE) return new CoreError('conflict', LOCKED);
  }
  return error;
}
