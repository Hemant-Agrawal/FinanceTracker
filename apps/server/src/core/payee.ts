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

/**
 * Well-known names, and words that say what a shop sells. The first that fits wins, so exact names stand before words
 * that others use too, such as "gas" or "hotel".
 */
const RULES: [RegExp, string][] = [
  [
    /\b(cng|petrol(eum)?|diesel|fuels?|filling station|indian ?oil|iocl|hpcl|bpcl|hindustan petro|bharat petro|nayara|shell|jio-?bp|ev charg\w*|ather grid|statiq)\b/i,
    'Fuel',
  ],
  [
    /\b(netflix|spotify|hotstar|jiohotstar|sony ?liv|zee ?5|bookmyshow|district by zomato|prime video|youtube|gaana|jiosaavn|wynk|apple music|playstation|xbox|nintendo|steam ?(games|powered|purchase)|google play|pvr|inox|cinepolis|cinemas?|multiplex|movies?|wonderla|imagicaa|smaaash|gam(es|ing)|amusement|theme park)\b/i,
    'Fun',
  ],
  [
    /\b(pharm\w*|apollo|medplus|netmeds|1 ?mg|practo|hospitals?|clinics?|diagnostics?|patholog\w*|pathlabs|thyrocare|medicals?|medicines?|chemists?|dental|dentist|doctor|physio\w*|nursing home|eye care|healthcare|fortis|manipal hosp\w*|max health\w*|gym|fitness|cult ?\.?fit|golds gym|yoga)\b/i,
    'Health',
  ],
  [
    /\b(uber(?! ?eats)|ola( cabs| money)?|rapido|namma yatri|blusmart|irctc|railways?|metro|redbus|abhibus|ksrtc|msrtc|tsrtc|apsrtc|bmtc|indigo|air india|vistara|akasa|spicejet|makemytrip|goibibo|cleartrip|yatra|ixigo|easemytrip|oyo|airbnb|booking\.?com|agoda|fastag|toll( plaza)?|parking|cabs?|taxi|travels?|tours?|airlines?|airways|zoomcar|resorts?)\b/i,
    'Travel',
  ],
  [
    /\b(blinkit|zepto|instamart|bigbasket|bbnow|dmart|avenue super\w*|grofers|jiomart|reliance (fresh|smart)|more (retail|supermarket|megastore)|spencers?|natures basket|licious|fresh ?to ?home|country delight|milk ?basket|nandini|amul|aavin|mother dairy|heritage foods|ratnadeep|star bazaar|kirana|general stores?|provisions?( stores?)?|super ?mar(ket|t)|grocer\w*|vegetables?|fruits?|milk|dairy|meat|fish)\b/i,
    'Groceries',
  ],
  [
    /\b(swiggy|zomato|eatclub|eatsure|faasos|dominos?|mcdonald\w*|kfc|burger king|pizza hut|subway|starbucks|cafe coffee day|third wave|blue tokai|chaayos|chai point|haldirams?|barbeque nation|wow momo|theobroma|baskin robbins|saravana bhavan|restaurants?|cafe|coffee|bakers?|bakery|sweets|pizzas?|burgers?|biryani|dhaba|tiffins?|mess|canteen|caterers?|juice|ice creams?|chai|tea stall|food court|kitchen)\b/i,
    'Eating out',
  ],
  [
    /\b(amazon|flipkart|myntra|ajio|nykaa|meesho|snapdeal|tata ?cliq|croma|reliance (digital|trends)|vijay sales|ikea|decathlon|westside|zudio|pantaloons|lifestyle|shoppers stop|max fashion|zara|h ?& ?m|uniqlo|bata|titan|tanishq|kalyan jewel\w*|lenskart|firstcry|crossword|jewell?ers?|textiles?|garments?|fashions?|footwear|shoes?|opticals?|book ?(shop|store|house)|toys?|gifts?|electronics?|mobiles)\b/i,
    'Shopping',
  ],
  [
    /\b(airtel|jio|vodafone|vi postpaid|bsnl|act fibernet|hathway|excitel|tata play|dish ?tv|d2h|sun direct|electric(ity| board| supply)?|discom|bescom|msedcl|mahadiscom|bses|tneb|tangedco|kseb|adani elec\w*|tata power|torrent power|broadband|fibernet|water (supply|board|tax|bill)|gas|igl|mgl|recharge|postpaid|prepaid|insurance|premium|lic|hdfc ergo|star health|acko|digit|policy ?bazaar)\b/i,
    'Bills',
  ],
  [
    /\b(rent|maintenance|society|apartments? (owners )?association|no ?broker|urban ?(company|clap)|pepperfry|livspace|wakefit|home ?cent(re|er)|asian paints|furnitures?|furnishings?|hardwares?|paints?|plumb\w*|electricals|electrician|carpenter|pest control|laundry|dry clean\w*)\b/i,
    'Home',
  ],
];

/** Someone's own category that is named in the text: "Pets" fits "Happy Tails Pet Shop". The longest word decides. */
export function namedCategory(text: string, names: string[]): string | null {
  const words = new Set(
    text
      .toLowerCase()
      .match(/\p{L}{3,}/gu)
      ?.map(singular)
  );
  const fits = names.flatMap(name =>
    (name.toLowerCase().match(/\p{L}{3,}/gu) ?? [])
      .map(singular)
      .filter(word => words.has(word) && !/^(and|for|the|other|my|our)$/.test(word))
      .map(word => ({ name, length: word.length }))
  );
  return (
    fits.reduce<(typeof fits)[number] | null>((best, item) => (!best || item.length > best.length ? item : best), null)
      ?.name ?? null
  );
}
const singular = (word: string) => (word.length > 3 ? word.replace(/s$/, '') : word);

/** A category for well-known names. Only used when this person never put the same payee somewhere before. */
export function knownCategory(text: string, isIncome: boolean): string | null {
  if (isIncome) {
    if (/salary|\bsal\b|payroll/i.test(text)) return 'Salary';
    return /interest|int\.?\s*(pd|cr)|\bint\b/i.test(text) ? 'Interest' : null;
  }
  return RULES.find(([pattern]) => pattern.test(text))?.[1] ?? null;
}
