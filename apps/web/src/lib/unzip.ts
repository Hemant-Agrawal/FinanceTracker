/** More than any statement, and little enough that a file made to fill the memory does no harm. */
const MOST_BYTES = 60_000_000;

async function inflate(packed: Uint8Array, room: number): Promise<Uint8Array> {
  const stream = new Blob([packed as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const pieces: Uint8Array[] = [];
  let size = 0;
  const reader = stream.getReader();
  for (let next = await reader.read(); !next.done; next = await reader.read()) {
    size += next.value.length;
    if (size > room) {
      await reader.cancel();
      throw new Error('This file is too large.');
    }
    pieces.push(next.value);
  }
  const whole = new Uint8Array(size);
  let at = 0;
  for (const piece of pieces) {
    whole.set(piece, at);
    at += piece.length;
  }
  return whole;
}

/** The texts in a zip file whose names are wanted. */
export async function unzip(bytes: Uint8Array, wanted: (name: string) => boolean): Promise<Map<string, string>> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u16 = (at: number) => view.getUint16(at, true);
  const u32 = (at: number) => view.getUint32(at, true);
  let end = bytes.length - 22;
  while (end >= 0 && u32(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error('This is not a zip file.');
  const files = new Map<string, string>();
  let room = MOST_BYTES;
  let at = u32(end + 16);
  for (let left = u16(end + 10); left > 0 && u32(at) === 0x02014b50; left--) {
    const nameLength = u16(at + 28);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength));
    if (wanted(name)) {
      const start = u32(at + 42);
      const from = start + 30 + u16(start + 26) + u16(start + 28);
      const packed = bytes.subarray(from, from + u32(at + 20));
      const content = u16(at + 10) === 0 ? packed : await inflate(packed, room);
      room -= content.length;
      files.set(name, new TextDecoder().decode(content));
    }
    at += 46 + nameLength + u16(at + 30) + u16(at + 32);
  }
  return files;
}
