import { afterEach, describe, expect, it, vi } from 'vitest';
import { withPassword } from '@/lib/with-password';
import { PasswordNeeded } from '@/lib/open-pdf';

const reader = (right: string) => (password: string) =>
  password === right ? Promise.resolve('rows') : Promise.reject(new PasswordNeeded('Password needed'));
const saved = (...passwords: string[]) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(Response.json(passwords.map((password, id) => ({ id: String(id), password })))))
  );
afterEach(() => vi.unstubAllGlobals());

describe('withPassword', () => {
  it('opens a file with a saved password, and says which one fitted', async () => {
    saved('WRONG', 'RIGHT');
    expect(await withPassword(reader('RIGHT'), '')).toEqual({ content: 'rows', password: 'RIGHT' });
  });

  it('does not fetch any password for a file without one, or when one was typed', async () => {
    saved('RIGHT');
    expect(await withPassword(reader(''), '')).toEqual({ content: 'rows', password: '' });
    await expect(withPassword(reader('RIGHT'), 'TYPED')).rejects.toThrow(PasswordNeeded);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('asks when no saved one fits or they cannot be fetched', async () => {
    saved('WRONG');
    await expect(withPassword(reader('RIGHT'), '')).rejects.toThrow(PasswordNeeded);
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new TypeError('offline')))
    );
    await expect(withPassword(reader('RIGHT'), '')).rejects.toThrow(PasswordNeeded);
  });
});
