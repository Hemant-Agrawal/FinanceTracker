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
