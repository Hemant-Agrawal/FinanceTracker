import type { Account } from '@richebutler/contract';
import { isDemat } from '@/lib/demat-rows';

// Tells what a file is by its words, so nobody has to say it. It only decides where a file goes. Reading it is left to
// the readers, which check every number, so a wrong guess here cannot bring in anything wrong.

/** money: from a bank or card. The last two are from Upstox, and nothing here can read them. */
export type StatementKind = 'money' | 'cas' | 'demat' | 'epf' | 'nps' | 'upstoxFunds' | 'upstoxDemat';

export interface Recognised {
  kind: StatementKind;
  /** Null when the file does not say. */
  isCard: boolean | null;
  /** Short, as people name their accounts. */
  bank: string | null;
  /** Last digits of the accounts and cards it names. */
  endings: string[];
}

interface Bank {
  name: string;
  /** Also finds it in the name of an account. */
  words: RegExp;
  /** How its branch codes (IFSC) start. */
  code?: string;
}

const BANKS: Bank[] = [
  { name: 'HDFC', words: /\bhdfc\b/i, code: 'HDFC' },
  { name: 'ICICI', words: /\bicici\b/i, code: 'ICIC' },
  { name: 'SBI', words: /\bsbi\b|state bank of india/i, code: 'SBIN' },
  { name: 'Axis', words: /\baxis\b/i, code: 'UTIB' },
  { name: 'Kotak', words: /\bkotak\b/i, code: 'KKBK' },
  { name: 'IDFC First', words: /\bidfc\b/i, code: 'IDFB' },
  { name: 'IndusInd', words: /\bindusind\b/i, code: 'INDB' },
  { name: 'Yes Bank', words: /\byes bank\b/i, code: 'YESB' },
  { name: 'Punjab National Bank', words: /\bpnb\b|punjab national/i, code: 'PUNB' },
  { name: 'Bank of Baroda', words: /\bbob\b|bank of baroda/i, code: 'BARB' },
  { name: 'Canara', words: /\bcanara\b/i, code: 'CNRB' },
  { name: 'Union Bank', words: /\bunion bank\b/i, code: 'UBIN' },
  { name: 'Bank of India', words: /\bbank of india\b/i, code: 'BKID' },
  { name: 'Indian Bank', words: /\bindian bank\b/i, code: 'IDIB' },
  { name: 'Scapia', words: /\bscapia\b/i },
  { name: 'Federal Bank', words: /\bfederal bank\b/i, code: 'FDRL' },
  { name: 'RBL', words: /\brbl\b/i, code: 'RATN' },
  { name: 'AU', words: /\bau (small|bank)\b/i, code: 'AUBL' },
  { name: 'IDBI', words: /\bidbi\b/i, code: 'IBKL' },
  { name: 'Standard Chartered', words: /standard chartered/i, code: 'SCBL' },
  { name: 'HSBC', words: /\bhsbc\b/i, code: 'HSBC' },
  { name: 'American Express', words: /american express|\bamex\b/i },
  { name: 'Paytm', words: /\bpaytm\b/i, code: 'PYTM' },
  { name: 'OneCard', words: /\bonecard\b/i },
];

/** A row of the list itself. What stands there names other people's banks and accounts. */
const ENTRY = /^\W*(\d{1,2}[-/. ](\d{1,2}|[a-z]{3,9})[-/., ]+\d{2,4}|\d{4}-\d{2}-\d{2})\b.*\d\.\d{2}\b/i;
const TOP = 60;

const CARD = [
  /credit card|card statement/i,
  /min(imum)?\.? (amount|payment) due/i,
  /total (amount|payment) due|total dues/i,
  /payment due date/i,
  /(credit|cash) limit/i,
];
const ACCOUNT = [
  /\b(savings?|current) (account|a\/c)/i,
  /withdrawals?\b.*\bdeposits?|\bdebit\b.*\bcredit\b.*\bbalance/i,
  /(statement of|account) (account|statement)/i,
  /\bclosing balance\b/i,
];

/** The digits after "account no", and masked numbers such as XXXX XXXX XXXX 1234, which stand for nothing else. */
function endingsIn(row: string): string[] {
  const named = /(?:account|a\/c|card)\s*(?:no|num(?:ber)?)?\b[^\dx*]{0,12}([\dx*][\dx* -]{4,}\d)/gi;
  const masked = /(?<![\w*])[\dx*]{2,6}[ -]?(?:[x*]{2,}[ -]?)+[x*\d]*\d{4}(?!\w)/gi;
  return [...[...row.matchAll(named)].map(match => match[1]!), ...(row.match(masked) ?? [])].flatMap(
    number => /(\d{4})$/.exec(number.replace(/[ -]/g, ''))?.[1] ?? []
  );
}

/** Reads the lines of a PDF, or the first ones of a table. */
export function recognise(rows: string[], fileName: string): Recognised {
  const first = rows.findIndex(row => ENTRY.test(row));
  const top = rows.slice(0, Math.min(first === -1 ? TOP : first, TOP));
  const around = rows.filter(row => !ENTRY.test(row));
  const says = (pattern: RegExp, lines = top) => lines.some(row => pattern.test(row));
  const only = (kind: StatementKind): Recognised => ({ kind, isCard: null, bank: null, endings: [] });

  // The files do not say it in words that are known, so their names have to do.
  if (/^wfl_/i.test(fileName)) return only('upstoxFunds');
  if (/^monthlybo_/i.test(fileName)) return only('upstoxDemat');
  if (isDemat(rows)) return only('demat');
  if (says(/opening\s+unit\s+balance/i, rows) || (says(/consolidated account statement/i) && says(/folio/i, rows))) {
    return only('cas');
  }
  if (says(/member passbook|\bepfo\b|provident fund organi[sz]ation/i)) return only('epf');
  if (says(/\bpran\b|national pension system|\bnps trust\b/i)) return only('nps');

  const card = CARD.filter(pattern => says(pattern, around)).length;
  const account = ACCOUNT.filter(pattern => says(pattern, around)).length;
  const code = top.flatMap(row => /\b([A-Z]{4})0[A-Z0-9]{6}\b/.exec(row)?.[1] ?? [])[0];
  const named = top.flatMap(row => BANKS.filter(bank => bank.words.test(row)))[0];
  return {
    kind: 'money',
    isCard: card === account ? null : card > account,
    bank: ((code && BANKS.find(bank => bank.code === code)) || named)?.name ?? null,
    endings: [...new Set(top.flatMap(endingsIn))],
  };
}

/** The account a file is for, or null when that is not certain enough to go on without asking. */
export function accountFor(found: Recognised, accounts: Account[]): Account | null {
  const fits = accounts.filter(({ kind }) =>
    found.isCard === null ? kind !== 'investment' && kind !== 'loan' : found.isCard ? kind === 'card' : kind !== 'card'
  );
  const only = (list: Account[]) => (list.length === 1 ? list[0]! : null);
  const byNumber = fits.filter(account =>
    found.endings.some(
      ending =>
        account.endings.some(own => own.endsWith(ending) || ending.endsWith(own)) ||
        new RegExp(`(?<!\\d)${ending}(?!\\d)`).test(account.name)
    )
  );
  if (byNumber.length > 0) return only(byNumber);
  const bank = BANKS.find(item => item.name === found.bank);
  // Digits that belong to none of them speak against an account that has others.
  const open = fits.filter(account => account.endings.length === 0 || found.endings.length === 0);
  if (bank) return only(open.filter(account => bank.words.test(account.name)));
  return accounts.length === 1 ? only(fits) : null;
}

/** A name for an account that is made for a file. It has what the next file is found by. */
export const nameFor = (found: Recognised): string => (found.bank ? passwordLabel(found, '') : '');

/** What a password that opens such files is called, as people would look for it. */
export function passwordLabel(found: Recognised, fileName: string): string {
  if (found.kind === 'cas') return 'CAS';
  if (found.kind === 'demat') return 'Demat CAS';
  if (found.kind !== 'money') return found.kind.toUpperCase();
  if (!found.bank) return fileName.slice(0, 60);
  return [found.bank, found.isCard && 'card', found.endings.length === 1 && found.endings[0]].filter(Boolean).join(' ');
}
