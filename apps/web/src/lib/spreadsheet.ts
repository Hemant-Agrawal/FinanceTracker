import { t } from '@/lib/i18n';
import { unzip } from '@/lib/unzip';

// Reads the cells of Excel files, inside the browser. Only what a statement needs: text, numbers and dates. There is no
// library for it, because the usual one is large and its public version has known weaknesses.

export type Table = string[][];

const LOCKED = t(
  'This Excel file has a password. Open it in Excel, save it without the password, and choose that file.'
);
const BROKEN = t('This Excel file could not be read. Open it in Excel, save it as CSV, and choose that file.');

/** The sheet with most rows that look like a table. Banks like to add sheets with legal text. */
function largest(sheets: Table[]): Table {
  const size = (sheet: Table) => sheet.filter(row => row.filter(cell => cell !== '').length >= 3).length;
  return sheets.reduce((best, sheet) => (size(sheet) > size(best) ? sheet : best), []);
}

export function toCsv(table: Table): string {
  const cell = (text: string) => (/[",;|\t\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text);
  return table.map(row => row.map(cell).join(',')).join('\n');
}

const DAY_MS = 86_400_000;
/** Excel counts days from the end of 1899, or from 1904 in files from old Macs. */
const EPOCH = 25_569;
const FROM_1904 = 1462;

/** Whether a number format shows a day. Colours, conditions and quoted words are no part of it. */
const showsDay = (format: string) => /[dy]/i.test(format.replace(/"[^"]*"|\[[^\]]*\]|\\./g, ''));
const DAY_FORMATS = new Set([14, 15, 16, 17, 22, 27, 28, 29, 30, 31, 34, 35, 36, 50, 51, 52, 53, 54, 57, 58]);
const isDay = (id: number, formats: Map<number, string>) => {
  const format = formats.get(id);
  return format === undefined ? DAY_FORMATS.has(id) : showsDay(format);
};

function numberText(value: number, asDay: boolean, is1904: boolean): string {
  if (!Number.isFinite(value)) return '';
  if (asDay && value >= 1) {
    const days = Math.floor(value) + (is1904 ? FROM_1904 : 0) - EPOCH;
    const date = new Date(days * DAY_MS);
    if (!Number.isNaN(date.getTime())) return date.toISOString().slice(0, 10);
  }
  // 0.1 + 0.2 is stored as 0.30000000000000004.
  return String(Number(value.toFixed(6)));
}

// Excel since 2007: XML files in a zip

interface Tag {
  name: string;
  /** Closes an element. */
  end: boolean;
  /** Has no content. */
  empty: boolean;
  attributes: string;
  /** What stands between this tag and the next one. */
  text: string;
}

function* tagsOf(xml: string): Generator<Tag> {
  for (const match of xml.matchAll(/<(\/?)(?:[\w.-]+:)?([\w.-]+)((?:\s[^>]*?)?)(\/?)>([^<]*)/g)) {
    yield {
      end: match[1] === '/',
      name: match[2]!,
      attributes: match[3]!,
      empty: match[4] === '/',
      text: decode(match[5]!),
    };
  }
}

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (text: string) =>
  text.replace(/&(#x[\da-f]{1,6}|#\d{1,7}|\w{2,6});/gi, (whole, code: string) => {
    if (!code.startsWith('#')) return NAMED[code.toLowerCase()] ?? whole;
    const point = /^#x/i.test(code) ? parseInt(code.slice(2), 16) : Number(code.slice(1));
    return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : '';
  });

const attribute = (tag: Tag, name: string) => new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(tag.attributes)?.[1];

/** AB is column 27, counted from 0. */
const columnOf = (reference: string) =>
  [...(/^[A-Z]{1,3}/.exec(reference)?.[0] ?? 'A')].reduce((sum, letter) => sum * 26 + letter.charCodeAt(0) - 64, 0) - 1;

async function readXlsx(bytes: Uint8Array): Promise<Table> {
  const files = await unzip(bytes, name => /^xl\/(workbook|styles|sharedStrings|worksheets\/[^/]+)\.xml$/i.test(name));
  const shared = readShared(files.get('xl/sharedStrings.xml') ?? '');
  const days = readDayStyles(files.get('xl/styles.xml') ?? '');
  const is1904 = /date1904="(1|true)"/.test(files.get('xl/workbook.xml') ?? '');
  const sheets = [...files].filter(([name]) => name.startsWith('xl/worksheets/')).map(([, xml]) => xml);
  if (sheets.length === 0) throw new Error(BROKEN);
  return largest(sheets.map(xml => readSheet(xml, shared, days, is1904)));
}

function readShared(xml: string): string[] {
  const texts: string[] = [];
  let reading = '';
  /** Hints on how to pronounce the text. */
  let isHint = false;
  for (const tag of tagsOf(xml)) {
    if (tag.name === 'si') {
      if (tag.end || tag.empty) texts.push(reading);
      reading = '';
    } else if (tag.name === 'rPh') isHint = !tag.end;
    else if (tag.name === 't' && !tag.end && !isHint) reading += tag.text;
  }
  return texts;
}

/** For each style, whether it shows a day. */
function readDayStyles(xml: string): boolean[] {
  const formats = new Map<number, string>();
  const styles: boolean[] = [];
  let inCells = false;
  for (const tag of tagsOf(xml)) {
    if (tag.name === 'numFmt')
      formats.set(Number(attribute(tag, 'numFmtId')), decode(attribute(tag, 'formatCode') ?? ''));
    else if (tag.name === 'cellXfs') inCells = !tag.end;
    else if (tag.name === 'xf' && inCells && !tag.end)
      styles.push(isDay(Number(attribute(tag, 'numFmtId') ?? 0), formats));
  }
  return styles;
}

function readSheet(xml: string, shared: string[], days: boolean[], is1904: boolean): Table {
  const table: Table = [];
  let row: string[] = [];
  let column = -1;
  let cell: Tag | undefined;
  for (const tag of tagsOf(xml)) {
    if (tag.name === 'row' && !tag.end) {
      row = [];
      column = -1;
      table.push(row);
    } else if (tag.name === 'c' && !tag.end) {
      const reference = attribute(tag, 'r');
      column = reference ? columnOf(reference) : column + 1;
      while (row.length <= column) row.push('');
      cell = tag;
    } else if ((tag.name === 'v' || tag.name === 't') && !tag.end && cell) {
      const type = attribute(cell, 't') ?? 'n';
      if (type === 's') row[column] = shared[Number(tag.text)] ?? '';
      else if (type === 'n')
        row[column] = numberText(Number(tag.text), days[Number(attribute(cell, 's') ?? 0)] ?? false, is1904);
      else if (type !== 'e' && type !== 'b') row[column] += tag.text;
    }
  }
  return table;
}

// Many banks send a web page or plain text with the name of an Excel file

function readWebPage(html: string): Table {
  const table: Table = [];
  let cell: string | undefined;
  const close = () => {
    if (cell !== undefined) table.at(-1)?.push(cell.replace(/\s+/g, ' ').trim());
    cell = undefined;
  };
  for (const tag of tagsOf(html.replace(/<!--[^]*?-->|<(style|script)\b[^]*?<\/\1>/gi, ''))) {
    const name = tag.name.toLowerCase();
    if (name === 'tr' || name === 'row') {
      close();
      if (!tag.end) table.push([]);
    } else if (name === 'td' || name === 'th' || name === 'cell') {
      close();
      if (!tag.end) cell = tag.text;
    } else if (cell !== undefined) cell += `${name === 'br' ? ' ' : ''}${tag.text}`;
  }
  close();
  return table;
}

// Excel until 2003: records in a file system of its own

class Reader {
  readonly view: DataView;
  constructor(readonly bytes: Uint8Array) {
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }
  u16 = (at: number) => this.view.getUint16(at, true);
  u32 = (at: number) => this.view.getUint32(at, true);
  f64 = (at: number) => this.view.getFloat64(at, true);
}

const END_OF_CHAIN = 0xfffffffa;
const wide = new TextDecoder('utf-16le');
const narrow = new TextDecoder('windows-1252');

/** The named parts inside the file. */
function readParts(bytes: Uint8Array): Map<string, Uint8Array> {
  const file = new Reader(bytes);
  const size = 1 << file.u16(30);
  const smallSize = 1 << file.u16(32);
  const smallLimit = file.u32(56);
  const sector = (number: number) => bytes.subarray((number + 1) * size, (number + 2) * size);

  const tableSectors: number[] = [];
  for (let i = 0; i < 109; i++) tableSectors.push(file.u32(76 + i * 4));
  let more = file.u32(68);
  for (let i = 0; i < file.u32(72) && more < END_OF_CHAIN; i++) {
    const part = new Reader(sector(more));
    for (let at = 0; at < size - 4; at += 4) tableSectors.push(part.u32(at));
    more = part.u32(size - 4);
  }
  const numbersOf = (part: Uint8Array) => {
    const reader = new Reader(part);
    return Array.from({ length: part.length >> 2 }, (_, index) => reader.u32(index * 4));
  };
  const table = tableSectors.filter(number => number < END_OF_CHAIN).flatMap(number => numbersOf(sector(number)));
  const follow = (start: number, next: number[], read: (number: number) => Uint8Array, length = Infinity) => {
    const pieces: Uint8Array[] = [];
    // A broken file could send this in circles.
    for (let at = start; at < END_OF_CHAIN && pieces.length <= next.length; at = next[at] ?? END_OF_CHAIN)
      pieces.push(read(at));
    const whole = new Uint8Array(pieces.reduce((sum, piece) => sum + piece.length, 0));
    let filled = 0;
    for (const piece of pieces) {
      whole.set(piece, filled);
      filled += piece.length;
    }
    return whole.subarray(0, length);
  };

  const folder = follow(file.u32(48), table, sector);
  const reader = new Reader(folder);
  const entries = [];
  for (let at = 0; at + 128 <= folder.length; at += 128) {
    const length = reader.u16(at + 64);
    const name = wide.decode(folder.subarray(at, at + Math.max(0, Math.min(64, length) - 2)));
    entries.push({ name, type: folder[at + 66], start: reader.u32(at + 116), size: reader.u32(at + 120) });
  }
  const root = entries.find(entry => entry.type === 5);
  const smallTable = numbersOf(follow(file.u32(60), table, sector));
  const small = root ? follow(root.start, table, sector) : new Uint8Array();
  const smallSector = (number: number) => small.subarray(number * smallSize, (number + 1) * smallSize);
  return new Map(
    entries
      .filter(entry => entry.type === 2)
      .map(({ name, start, size: length }) => [
        name,
        length < smallLimit ? follow(start, smallTable, smallSector, length) : follow(start, table, sector, length),
      ])
  );
}

interface Part {
  type: number;
  data: Uint8Array;
}

/** Texts that are used more than once are kept in one list. It is cut wherever a record is full, even inside a text. */
function readTextList(parts: Uint8Array[]): string[] {
  let part = 0;
  let at = 0;
  const step = () => {
    if (at >= parts[part]!.length && part < parts.length - 1) {
      part++;
      at = 0;
      return true;
    }
    return false;
  };
  const byte = () => {
    step();
    return parts[part]![at++] ?? 0;
  };
  const u16 = () => byte() | (byte() << 8);
  const u32 = () => u16() + u16() * 65_536;
  const skip = (count: number) => {
    for (let i = 0; i < count; i++) byte();
  };
  skip(4);
  const count = u32();
  const texts: string[] = [];
  while (texts.length < count && (part < parts.length - 1 || at < parts[part]!.length)) {
    const length = u16();
    let flags = byte();
    const runs = flags & 8 ? u16() : 0;
    const extra = flags & 4 ? u32() : 0;
    let text = '';
    for (let i = 0; i < length; i++) {
      // After a cut, the first byte says again how letters are stored.
      if (step()) flags = parts[part]![at++]!;
      text += String.fromCharCode(flags & 1 ? u16() : byte());
    }
    skip(runs * 4 + extra);
    texts.push(text);
  }
  return texts;
}

function readXls(bytes: Uint8Array): Table {
  const files = readParts(bytes);
  if (files.has('EncryptedPackage')) throw new Error(LOCKED);
  const book = files.get('Workbook') ?? files.get('Book');
  if (!book) throw new Error(BROKEN);
  const file = new Reader(book);
  const parts: Part[] = [];
  for (let at = 0; at + 4 <= book.length; ) {
    const length = file.u16(at + 2);
    parts.push({ type: file.u16(at), data: book.subarray(at + 4, at + 4 + length) });
    at += 4 + length;
  }
  if (parts.some(part => part.type === 0x2f)) throw new Error(LOCKED);

  const isOld = parts[0]?.type === 0x809 && new Reader(parts[0].data).u16(0) < 0x600;
  const formats = new Map<number, string>();
  const styles: number[] = [];
  let shared: string[] = [];
  let is1904 = false;
  const sheets: Table[] = [];
  let sheet: Table = [];
  /** A formula with a text as its result has that text in the next record. */
  let waiting: [number, number] | undefined;

  const textAt = (data: Uint8Array, at: number) => {
    const length = new Reader(data).u16(at);
    if (isOld) return narrow.decode(data.subarray(at + 2, at + 2 + length));
    const isWide = (data[at + 2]! & 1) === 1;
    const letters = data.subarray(at + 3, at + 3 + length * (isWide ? 2 : 1));
    return isWide ? wide.decode(letters) : String.fromCharCode(...letters);
  };
  const put = (row: number, column: number, text: string) => {
    const cells = (sheet[row] ??= []);
    while (cells.length <= column) cells.push('');
    cells[column] = text;
  };
  const number = (value: number, style: number) => numberText(value, isDay(styles[style] ?? 0, formats), is1904);
  /** Small numbers are packed into four bytes. */
  const unpack = (packed: number) => {
    let value: number;
    if (packed & 2) value = packed >> 2;
    else {
      const view = new DataView(new ArrayBuffer(8));
      view.setInt32(4, packed & ~3, true);
      value = view.getFloat64(0, true);
    }
    return packed & 1 ? value / 100 : value;
  };

  parts.forEach(({ type, data }, index) => {
    const read = new Reader(data);
    const [row, column] = data.length >= 4 ? [read.u16(0), read.u16(2)] : [0, 0];
    if (type === 0x809) {
      sheet = [];
      sheets.push(sheet);
    } else if (type === 0x22) is1904 = read.u16(0) === 1;
    else if (type === 0x41e && !isOld) formats.set(read.u16(0), textAt(data, 2));
    else if (type === 0x41e) formats.set(read.u16(0), narrow.decode(data.subarray(3, 3 + data[2]!)));
    else if (type === 0xe0) styles.push(read.u16(2));
    else if (type === 0xfc) {
      const list = [data];
      for (let next = index + 1; parts[next]?.type === 0x3c; next++) list.push(parts[next]!.data);
      shared = readTextList(list);
    } else if (type === 0xfd) put(row, column, shared[read.u32(6)] ?? '');
    else if (type === 0x204 || type === 0xd6) put(row, column, textAt(data, 6));
    else if (type === 0x203) put(row, column, number(read.f64(6), read.u16(4)));
    else if (type === 0x27e) put(row, column, number(unpack(read.view.getInt32(6, true)), read.u16(4)));
    else if (type === 0xbd) {
      for (let at = 4, next = column; at + 6 <= data.length - 2; at += 6, next++) {
        put(row, next, number(unpack(read.view.getInt32(at + 2, true)), read.u16(at)));
      }
    } else if (type === 0x06) {
      if (read.u16(12) !== 0xffff) put(row, column, number(read.f64(6), read.u16(4)));
      else if (data[6] === 0) waiting = [row, column];
    } else if (type === 0x207 && waiting) {
      put(...waiting, textAt(data, 0));
      waiting = undefined;
    }
  });
  // Rows without any cell were never written.
  return largest(sheets.map(rows => Array.from(rows, row => row ?? [])));
}

/** The cells of a file with a table, or nothing when it is plain text such as CSV. */
export async function readSpreadsheet(bytes: Uint8Array, text: () => string): Promise<Table | null> {
  const starts = (...first: number[]) => first.every((byte, index) => bytes[index] === byte);
  const isExcel = starts(0x50, 0x4b, 3, 4) || starts(0xd0, 0xcf, 0x11, 0xe0);
  if (isExcel) {
    try {
      return starts(0x50, 0x4b) ? await readXlsx(bytes) : readXls(bytes);
    } catch (error) {
      if ((error as Error).message === LOCKED) throw error;
      throw new Error(BROKEN);
    }
  }
  const page = text();
  return /<(table|(\w+:)?workbook)\b/i.test(page.slice(0, 20_000)) ? readWebPage(page) : null;
}
