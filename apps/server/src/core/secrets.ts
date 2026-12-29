import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes } from 'node:crypto';
import { CoreError } from '@/core/errors';

const VERSION = 'v1';
const IV_BYTES = 12;
const TAG_BYTES = 16;

/**
 * Encrypts single values before they reach the database, with AES-256-GCM. The key comes from APP_SECRET, which is only
 * in the server's settings, so a copy of the database or a backup alone shows nothing. Whoever runs the server has both.
 */
export class FieldCipher {
  private readonly key: Buffer;
  /** Says which key a value needs, without telling anything about the key. */
  readonly keyName: string;

  constructor(secret: string) {
    // The app's old name is part of the key. With any other, nothing that was saved can be opened again.
    this.key = Buffer.from(hkdfSync('sha256', secret, 'financetracker', 'field encryption v1', 32));
    this.keyName = createHash('sha256').update('key name').update(this.key).digest('base64url').slice(0, 8);
  }

  /** `place` ties the value to where it is stored, so it cannot be copied into another row and read there. */
  encrypt(text: string, place: string): string {
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv('aes-256-gcm', this.key, iv).setAAD(Buffer.from(place));
    const body = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
    return [VERSION, this.keyName, Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url')].join('.');
  }

  canRead(stored: string, place: string): boolean {
    try {
      this.decrypt(stored, place);
      return true;
    } catch {
      return false;
    }
  }

  decrypt(stored: string, place: string): string {
    const [version, keyName, data] = stored.split('.');
    if (version !== VERSION || !data) throw new CoreError('invalid', 'These details cannot be read.');
    if (keyName !== this.keyName) {
      throw new CoreError(
        'conflict',
        'These details were saved with another APP_SECRET. Put the old one back to read them.'
      );
    }
    const bytes = Buffer.from(data, 'base64url');
    try {
      const decipher = createDecipheriv('aes-256-gcm', this.key, bytes.subarray(0, IV_BYTES))
        .setAAD(Buffer.from(place))
        .setAuthTag(bytes.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
      const body = decipher.update(bytes.subarray(IV_BYTES + TAG_BYTES));
      return Buffer.concat([body, decipher.final()]).toString('utf8');
    } catch {
      throw new CoreError('conflict', 'These details were changed outside the app and cannot be trusted.');
    }
  }
}
