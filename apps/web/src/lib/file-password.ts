// The passwords of investment statements, for reading new ones without asking. They never leave this device. The key
// that opens them is kept by the browser and cannot be read out, not even by this app.

/** cas: from CAMS or KFintech. demat: from NSDL or CDSL, where it usually is the PAN. */
export type PasswordKind = 'cas' | 'demat';

const NAME = 'file-passwords';
const STORE = 'kept';

interface Kept {
  key: CryptoKey;
  iv: Uint8Array<ArrayBuffer>;
  data: ArrayBuffer;
}

/** Browsers only offer this with https, or on the computer that runs the server. */
export const canKeepPasswords = typeof indexedDB !== 'undefined' && globalThis.crypto?.subtle !== undefined;

const place = (userId: string, kind: PasswordKind) => `${userId}:${kind}`;

function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open(NAME, 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore(STORE);
    opening.onerror = () => reject(opening.error ?? new Error('Not available'));
    opening.onsuccess = () => {
      const db = opening.result;
      const change = db.transaction(STORE, mode);
      const asked = run(change.objectStore(STORE));
      change.oncomplete = () => {
        db.close();
        resolve(asked.result);
      };
      change.onabort = () => {
        db.close();
        reject(change.error ?? new Error('Not available'));
      };
    };
  });
}

/** Not being able to keep it is no reason to stop: the person is asked again next time. */
export async function keepPassword(userId: string, kind: PasswordKind, password: string): Promise<void> {
  if (!canKeepPasswords) return;
  try {
    const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(password));
    await withStore('readwrite', store => store.put({ key, iv, data } satisfies Kept, place(userId, kind)));
  } catch {
    // For example in a private window.
  }
}

export async function keptPassword(userId: string, kind: PasswordKind): Promise<string | null> {
  if (!canKeepPasswords) return null;
  try {
    const kept = await withStore<Kept | undefined>('readonly', store => store.get(place(userId, kind)));
    if (!kept) return null;
    return new TextDecoder().decode(
      await crypto.subtle.decrypt({ name: 'AES-GCM', iv: kept.iv }, kept.key, kept.data)
    );
  } catch {
    return null;
  }
}

export async function dropPassword(userId: string, kind: PasswordKind): Promise<void> {
  if (canKeepPasswords) await withStore('readwrite', store => store.delete(place(userId, kind))).catch(() => {});
}

/** After logging out, nothing of the person stays here. */
export async function forgetPasswords(): Promise<void> {
  if (canKeepPasswords) await withStore('readwrite', store => store.clear()).catch(() => {});
}
