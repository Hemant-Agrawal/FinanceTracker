import { randomBytes } from 'node:crypto';

let lastTime = 0;
let sequence = 0;

/**
 * An id that sorts by when it was made (UUID version 7). New rows then land next to each other in every index, instead of
 * all over it, which keeps indexes small and recent data in memory. Made here and not by the database, so any Postgres
 * version works and an id is known before its row is saved.
 */
export function newId(now = Date.now()): string {
  if (now > lastTime) {
    lastTime = now;
    // Starts in the lower half, so there is room to count up.
    sequence = randomBytes(2).readUInt16BE() & 0x7ff;
  } else if (++sequence > 0xfff) {
    // More than 2000 in a millisecond, or a clock that was set back. The order still holds.
    lastTime++;
    sequence = 0;
  }
  const bytes = Buffer.concat([Buffer.alloc(8), randomBytes(8)]);
  bytes.writeUIntBE(lastTime, 0, 6);
  bytes.writeUInt16BE(0x7000 | sequence, 6);
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  return bytes.toString('hex').replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5');
}
