import { expect, it } from 'vitest';
import { decodeText } from '@/lib/read-file';

it('reads the encodings banks use', () => {
  expect(decodeText(new TextEncoder().encode('Café ₹500'))).toBe('Café ₹500');
  expect(decodeText(new Uint8Array([0x43, 0x61, 0x66, 0xe9]))).toBe('Café');
  expect(decodeText(new Uint8Array([0xff, 0xfe, 0x41, 0x00, 0xb9, 0x20]))).toBe('A₹');
});
