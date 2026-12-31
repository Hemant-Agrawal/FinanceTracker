import type { Day } from '@richebutler/contract';
import { readMessage, type BankMessage } from '@/core/bank-message';

// Finds the one payment a bank's mail is about, and hands it to the reader of text messages in the words those use.
// A mail can be sent by anyone, so nothing in it is believed before its sender is checked.

/** As Google hands out a mail. */
export interface MailPart {
  mimeType?: string;
  filename?: string;
  headers?: { name: string; value: string }[];
  body?: { data?: string; attachmentId?: string; size?: number };
  parts?: MailPart[];
}
export interface Mail {
  id: string;
  /** Milliseconds, as text. */
  internalDate?: string;
  payload?: MailPart;
}

/** Only banks can have an address that ends in bank.in. The others are from before, and of cards that are no bank. */
export const BANK_DOMAINS = [
  'bank.in',
  'hdfcbank.net',
  'hdfcbank.com',
  'icicibank.com',
  'sbi.co.in',
  'sbicard.com',
  'axisbank.com',
  'kotak.com',
  'idfcfirstbank.com',
  'indusind.com',
  'yesbank.in',
  'federalbank.co.in',
  'rblbank.com',
  'aubank.in',
  'pnb.co.in',
  'bankofbaroda.com',
  'canarabank.com',
  'unionbankofindia.bank',
  'bankofindia.co.in',
  'americanexpress.com',
  'hsbc.co.in',
  'sc.com',
  'dbs.com',
];
/** Who sends the consolidated account statement. */
export const STATEMENT_DOMAINS = [
  'camsonline.com',
  'kfintech.com',
  'cdslstatement.com',
  'cdslindia.com',
  'nsdl.com',
  'nsdl.co.in',
];

const isWithin = (domain: string, domains: string[]) =>
  domains.some(known => domain === known || domain.endsWith(`.${known}`));

export const headerOf = (mail: Mail, name: string): string =>
  mail.payload?.headers?.find(header => header.name.toLowerCase() === name.toLowerCase())?.value ?? '';

/** The part after the @ of the sender. Empty when there is not exactly one address. */
function domainOf(mail: Mail): string {
  const from = headerOf(mail, 'From');
  const address = /<([^<>]*)>\s*$/.exec(from)?.[1] ?? from.trim();
  return /^[^\s@,"]+@([\w-]+(?:\.[\w-]+)+)$/.exec(address)?.[1]?.toLowerCase() ?? '';
}

/**
 * Who sent a mail, and whether Google confirmed it. Only the first result counts: Google writes its own on top, and a
 * mail can bring made-up ones along.
 */
export function senderOf(mail: Mail, domains: string[]): { domain: string; isGenuine: boolean } | null {
  const domain = domainOf(mail);
  if (!isWithin(domain, domains)) return null;
  const result = headerOf(mail, 'Authentication-Results');
  if (!/^\s*mx\.google\.com\s*;/i.test(result)) return { domain, isGenuine: false };
  const isAligned = (signed: string) => signed === domain || domain.endsWith(`.${signed}`);
  const checks = result.split(';').map(item => item.trim().toLowerCase());
  const isGenuine = checks.some(check => {
    const signed = /^dmarc=pass\b/.test(check)
      ? /\bheader\.from=([\w.-]+)/.exec(check)?.[1]
      : /^dkim=pass\b/.test(check)
        ? /\bheader\.(?:i|d)=[^@\s]*@?([\w.-]+)/.exec(check)?.[1]
        : undefined;
    // A signature for "in" or "co.in" would say nothing.
    return signed !== undefined && isAligned(signed) && isWithin(signed, domains);
  });
  return { domain, isGenuine };
}

function* partsOf(part: MailPart | undefined, depth = 0): Generator<MailPart> {
  if (!part || depth > 10) return;
  yield part;
  for (const inner of part.parts ?? []) yield* partsOf(inner, depth + 1);
}

const MOST_TEXT = 300_000;
const NAMED: Record<string, string> = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#8377': '₹' };

const UNSEEN = ['style', 'script', 'head', 'title'];
const NEW_LINE = /^\/?(?:p|div|tr|td|th|table|li|ul|ol|h\d|br)$/;

/**
 * The words of a mail, with a line for each cell or paragraph. Goes through it once from start to end, because a mail
 * made to be slow could keep patterns busy for minutes.
 */
export function plainOf(html: string): string {
  const small = html.toLowerCase();
  const kept: string[] = [];
  // The line ends of the source mean nothing, except in a mail that is plain text and only calls itself HTML.
  const hasLayout = /<(?:p|div|td|br|li)\b/.test(small);
  const wordsOf = (text: string) => (hasLayout ? text.replace(/[\r\n]+/g, ' ') : text);
  let at = 0;
  while (at < html.length) {
    const open = html.indexOf('<', at);
    kept.push(wordsOf(html.slice(at, open === -1 ? undefined : open)));
    if (open === -1) break;
    const isComment = html.startsWith('<!--', open);
    const end = isComment ? html.indexOf('-->', open) : html.indexOf('>', open);
    if (end === -1) break;
    at = end + (isComment ? 3 : 1);
    if (isComment) continue;
    const name = /^\/?[a-z]+\d?/.exec(small.slice(open + 1, open + 12))?.[0] ?? '';
    kept.push(NEW_LINE.test(name) ? '\n' : ' ');
    if (!UNSEEN.includes(name)) continue;
    const close = small.indexOf(`</${name}`, at);
    if (close === -1) break;
    at = close;
  }
  return kept.join('').replace(/&(#x?[\da-f]{1,6}|[a-z]{2,8});/gi, (whole, name: string) => {
    const known = NAMED[name.toLowerCase()];
    if (known) return known;
    const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : name[0] === '#' ? Number(name.slice(1)) : NaN;
    return code > 31 && code < 0x11_0000 && !(code >= 0xd800 && code < 0xe000) ? String.fromCodePoint(code) : whole;
  });
}

/** What a mail says, as plain text and as written for the eye. Some banks only fill in one of them. */
export function textsOf(mail: Mail): string[] {
  const read = (type: string) =>
    [...partsOf(mail.payload)]
      .filter(part => part.mimeType === type && !part.filename && part.body?.data)
      .map(part => Buffer.from(part.body!.data!, 'base64url').toString('utf8').slice(0, MOST_TEXT))
      .join('\n');
  const html = read('text/html');
  return [read('text/plain'), html && plainOf(html)].filter(text => text.trim());
}

/** The PDF of a mail. */
export const pdfOf = (mail: Mail): MailPart | undefined =>
  [...partsOf(mail.payload)].find(part => part.body?.attachmentId && /\.pdf$/i.test(part.filename ?? ''));

/** A mail about something that is no payment, or that did not or not yet happen. */
const OTHER_SUBJECT =
  /\b(otp|one[- ]time|password|declined|failed|unsuccessful|statement|due|overdue|reminder|offers?|pre-?approved|eligible|e-?mandate|autopay|upcoming|scheduled|request|kyc|beneficiary|payee|limit)\b/i;
/** Advice below the payment that uses the words of a payment, or of a code. */
const ADVICE =
  /\b(never|do not|don'?t|not (?:done|authori[sz]ed|initiated|you)|if you|in case|please|call|visit|click|customer care|sincerely|regards|e-?mail|sms|unsubscribe|disclaimer|confidential|terms|copyright|win|toll)\b/i;
const MONEY = /(?:\brs\.?|\binr\.?|₹)\s*[\d,]*\d/i;
const MONTH = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*';
const MOST_AROUND = 8;

const LONGEST_LINE = 1000;

/** Says it as a text message would. */
const asMessage = (text: string) =>
  text
    // An address followed by the name: the name says more, and most of the address is hidden.
    .replace(/\bvpa:? [*\w.-]{1,80}@[\w.-]{1,40} ?\(([^()]{2,80})\)/gi, (_, name: string) =>
      name.replace(/\./g, ' ').slice(0, 60)
    )
    // A whole card number with the middle hidden: only the last digits say which card it is.
    .replace(/\b\d{4} ?(?:[x*]{4} ?){1,3}(\d{4})\b/gi, 'XX$1')
    .replace(/\((ending[^()]{1,30})\)/gi, '$1')
    .replace(/(?:\/\w{0,30})? with umrn \w+/gi, '')
    .replace(/ at \d{1,2}:\d{2}(?::\d{2})?(?: ?[ap]m\b)?/gi, '')
    .replace(/\byour (?:transaction|payment)(?= on \d)/gi, 'spent')
    .replace(/\bsender(?: name)? ?: ?/gi, 'from ')
    .replace(/\bused for (?:a |making a )?(?:transaction|payment|purchase) (?:of|for)\b/gi, 'spent')
    .replace(/\b(?:transaction info(?:rmation)?|merchant(?: name)?) ?[:-]/gi, 'Info:')
    // Not the start of "info", behind which the name of a shop stands.
    .replace(/\binform\w*/gi, 'tell')
    .replace(/\b(account|card) (?:number|no\.?) ?[:-]? /gi, '$1 ')
    .replace(new RegExp(String.raw`\b${MONTH}\.? (\d{1,2}),? (\d{4})\b`, 'gi'), '$2-$1-$3')
    .replace(new RegExp(String.raw`\b(\d{1,2}) ${MONTH},? (\d{4})\b`, 'gi'), '$1-$2-$3');

/** A cell that only names what stands in the next one. */
const LABEL = /:$|^(?:amount|account|a\/c|card|date|merchant|transaction)[\w /&.]{0,30}$/i;

function linesOf(text: string): string[] {
  const lines: string[] = [];
  let label = '';
  // A sentence each. A point inside "Rs. 5" or "a/c no. XX1" ends none.
  for (const part of text.split(/\n|(?<=[a-z\d)]{3}[.!?])\s(?=\s{0,5}[A-Z])/)) {
    const line = part
      .slice(0, LONGEST_LINE)
      .replace(/[\s\u00ad\u200b-\u200f\u034f\ufeff]+/g, ' ')
      .trim();
    if (!line) continue;
    if (!label && LABEL.test(line)) {
      label = line;
      continue;
    }
    const named = /^merchant[\w ]*$/i.test(label) ? `${label}:` : label;
    lines.push(asMessage(label ? `${named} ${line}` : line));
    label = '';
  }
  return lines.filter(line => !(ADVICE.test(line) && !MONEY.test(line)));
}

/** Lines below the payment that name one thing each, such as "b. Sender: ...". Other sentences there are only talk. */
const DETAIL = /^(?:[a-z ]{1,40}: )?(?:[a-z\d][.)] )?(?:(?:transaction )?date\b|info:|from |paid to )/i;
const DAY = /\b\d{1,2}[-/. ](?:\d{1,2}|[a-z]{3})[-/. ]\d{2,4}\b/i;
const UNNAMED = ['Payment', 'Money received'];

/** Adds the day and the name when the sentence with the payment does not have them. */
function completed(found: BankMessage, line: string, below: string[], received: Day): BankMessage {
  const needsDay = !DAY.test(line);
  const needsName = UNNAMED.includes(found.payee);
  if (!needsDay && !needsName) return found;
  const more = readMessage([line, ...below.filter(item => DETAIL.test(item))].join(' ; '), received);
  if (more?.amount !== found.amount) return found;
  return { ...found, date: needsDay ? more.date : found.date, payee: needsName ? more.payee : found.payee };
}

export function readMail(mail: Mail, received: Day): BankMessage | null {
  if (OTHER_SUBJECT.test(headerOf(mail, 'Subject'))) return null;
  for (const text of textsOf(mail)) {
    const lines = linesOf(text);
    for (const [at, line] of lines.entries()) {
      if (!MONEY.test(line)) continue;
      const alone = readMessage(line, received);
      const below = lines.slice(at + 1, at + MOST_AROUND + 1);
      if (alone?.ending) return completed(alone, line, below, received);
      // Tables have the amount, the account and the shop in lines of their own. What stands below says more
      // than the greetings above, so it goes first.
      const around = [line, ...below, ...lines.slice(Math.max(0, at - MOST_AROUND), at)].join(' ; ');
      const whole = readMessage(around.slice(0, LONGEST_LINE), received);
      if (whole?.ending) return whole;
      if (alone) return alone;
    }
  }
  return null;
}
