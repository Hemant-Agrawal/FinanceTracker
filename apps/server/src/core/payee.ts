const NOISE =
  /^(upi|neft|imps|rtgs|ach|nach|pos|ecom|dr|cr|to|by|from|transfer|payment|paid|via|ref|no|trf|bil|onl|inb|mob|mmt|ib|atm|d|c|p2a|p2m|p2p|na|null)$/i;
/** Bank codes such as HDFC0001234, or the four letters alone. */
const BANK =
  /^([a-z]{4}0[a-z0-9]{6}|utib|hdfc|icic|sbin|yesb|kkbk|punb|barb|cnrb|idib|airp|ibkl|ratn|indb|paytm|ptys|okaxis|okicici|oksbi|okhdfcbank|ybl|ibl|axl|apl)$/i;

/** Picks the shop or person out of what the bank wrote. Falls back to the whole text when nothing stands out. */
export function payeeOf(bankText: string): string {
  const parts = bankText
    .split(/[/\-*|_:]+/)
    .map(part => part.trim())
    .filter(Boolean);
  const useful = parts
    .map(part =>
      part
        .split(/\s+/)
        .filter(word => !NOISE.test(word))
        .join(' ')
    )
    .filter(
      part =>
        part.length > 1 &&
        !part.includes('@') &&
        !BANK.test(part) &&
        !/^[x\d\s.]+$/i.test(part) &&
        !/^[a-z]*\d{5,}[a-z\d]*$/i.test(part)
    );
  const chosen = useful[0] ?? bankText;
  const short =
    chosen
      .replace(/\s+\d{6,}.*$/, '')
      .slice(0, 80)
      .trim() || bankText.slice(0, 80);
  // Banks write in capitals. Mixed case is left as it is.
  return short === short.toUpperCase()
    ? short.toLowerCase().replace(/(^|[\s.&(])([a-z])/g, match => match.toUpperCase())
    : short;
}

/** The same for "SWIGGY LIMITED 4411" and "Swiggy Limited". */
export const payeeKey = (description: string) =>
  description
    .toLowerCase()
    .replace(/[^\p{L}]+/gu, ' ')
    .trim() || description.toLowerCase();

const RULES: [RegExp, string][] = [
  [/swiggy|zomato|restaurant|cafe|coffee|dominos|mcdonald|\bkfc\b|chai|eatclub/i, 'Eating out'],
  [/blinkit|zepto|instamart|bigbasket|dmart|avenue super|grofers|kirana|supermarket|nandini|milk/i, 'Groceries'],
  [/\buber\b|\bola\b|rapido|irctc|metro|redbus|indigo|makemytrip|fastag|railway/i, 'Travel'],
  [/petrol|fuel|indian oil|iocl|hpcl|bpcl|\bshell\b/i, 'Fuel'],
  [/amazon|flipkart|myntra|ajio|nykaa|meesho|croma|ikea/i, 'Shopping'],
  [/pharma|apollo|medplus|hospital|clinic|1mg|netmeds|diagnostic/i, 'Health'],
  [
    /airtel|jio|vodafone|electric|bescom|msedcl|tata power|broadband|\bgas\b|recharge|postpaid|insurance|\blic\b/i,
    'Bills',
  ],
  [/netflix|spotify|hotstar|bookmyshow|prime video|pvr|inox|steam/i, 'Fun'],
  [/\brent\b|maintenance|society/i, 'Home'],
];

/** A category for well-known names. Only used when this person never put the same payee somewhere before. */
export function knownCategory(text: string, isIncome: boolean): string | null {
  if (isIncome) {
    if (/salary|\bsal\b|payroll/i.test(text)) return 'Salary';
    return /interest|int\.?\s*(pd|cr)|\bint\b/i.test(text) ? 'Interest' : null;
  }
  return RULES.find(([pattern]) => pattern.test(text))?.[1] ?? null;
}
