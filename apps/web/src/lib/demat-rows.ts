// A CAS from NSDL or CDSL has the address, PAN, nominees and full account numbers of a person all over it. Only what an
// import needs leaves this device: the day, the last four characters of each account, and lines about securities.

const DAY = String.raw`(\d{1,2})[-/ ](\d{1,2}|[A-Za-z]{3,9})[-/, ]+(\d{4})`;
const PERIOD = new RegExp(`${DAY}\\s+to\\s+${DAY}`, 'i');
const AS_ON = new RegExp(`as\\s+(?:on|of|at)\\s+${DAY}`, 'i');
const ISIN = /\bIN[A-Z0-9]{9}\d\b/;
const PERSONAL =
  /\b(name|holder|nominee|pan|kyc|address|mobile|phone|e-?mail|birth|guardian|bank|ifsc|micr|dp id|client id|bo id|cas id)\b/i;
const MOST_NEXT = 3;

export const isDemat = (rows: string[]) =>
  rows.some(row => /\b(nsdl|cdsl|depositor(y|ies)|demat account)\b/i.test(row)) &&
  rows.some(row => ISIN.test(row)) &&
  !rows.some(row => /opening\s+unit\s+balance/i.test(row));

/**
 * The account a line introduces: NSDL prints DP ID and Client ID, CDSL one long BO ID, for an account at NSDL with IN
 * before it. The label can be repeated in another language. An account that is missed here would lend its shares to the
 * one before.
 */
function endingOf(row: string): string | null {
  const number = (/\b(?:client|bo)\s*id\b.*?\b((?:IN)?\d{8,16})\b/i.exec(row) ??
    /\bdpid\b.*?\b((?:IN)?\d{14,16})\b/i.exec(row))?.[1];
  return number ? number.slice(-4) : null;
}

export function dematRows(rows: string[]): string[] {
  const period = rows.flatMap(row => PERIOD.exec(row)?.slice(4) ?? AS_ON.exec(row)?.slice(1) ?? []);
  if (period.length < 3) throw new Error('The day of this statement could not be read.');
  const kept = [`DEMAT CAS AS ON ${period.slice(0, 3).join('-')}`];
  let next = 0;
  for (const row of rows) {
    const ending = endingOf(row);
    if (ending) {
      kept.push(`DEMAT ACCOUNT ${ending}`);
      next = 0;
      continue;
    }
    if (ISIN.test(row)) next = MOST_NEXT + 1;
    if (next === 0) continue;
    next--;
    if (PERSONAL.test(row) && !ISIN.test(row)) next = 0;
    else
      kept.push(
        row
          .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/g, '')
          .replace(/\S+@\S+\.\S+/g, '')
          .slice(0, 1000)
      );
  }
  return kept;
}
