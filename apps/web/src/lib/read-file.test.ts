import { expect, it } from 'vitest';
import { readFile } from '@/lib/read-file';

it('reads the encodings banks use', async () => {
  expect(await readFile(new Blob(['Café ₹500']))).toBe('Café ₹500');
  expect(await readFile(new Blob([new Uint8Array([0x43, 0x61, 0x66, 0xe9])]))).toBe('Café');
  expect(await readFile(new Blob([new Uint8Array([0xff, 0xfe, 0x41, 0x00, 0xb9, 0x20])]))).toBe('A₹');
});
