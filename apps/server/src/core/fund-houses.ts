/**
 * The fund houses of India, as their funds are named. A statement does not say reliably who runs a fund, but every fund
 * starts with the name of its house. A new house is missing here until someone adds it, and then nothing is shown.
 */
const HOUSES = [
  '360 ONE',
  'Abakkus',
  'Aditya Birla Sun Life',
  'Angel One',
  'Axis',
  'Bajaj Finserv',
  'Bandhan',
  'Bank of India',
  'Baroda BNP Paribas',
  'Canara Robeco',
  'Capitalmind',
  'Choice',
  'DSP',
  'Edelweiss',
  'Franklin',
  'Groww',
  'HDFC',
  'Helios',
  'HSBC',
  'ICICI Prudential',
  'Invesco India',
  'ITI',
  'JioBlackRock',
  'JM',
  'Kotak',
  'LIC MF',
  'Mahindra Manulife',
  'Mirae Asset',
  'Motilal Oswal',
  'Navi',
  'Nippon India',
  'NJ',
  'Old Bridge',
  'Parag Parikh',
  'PGIM India',
  'quant',
  'Quantum',
  'Samco',
  'SBI',
  'Shriram',
  'Sundaram',
  'Tata',
  'Taurus',
  'Templeton',
  'The Wealth Company',
  'Trust',
  'Unifi',
  'Union',
  'UTI',
  'WhiteOak Capital',
  'Zerodha',
];

/** Names that are not the one the house uses for itself. */
const OTHER_NAMES: Record<string, string> = {
  'LIC MF': 'LIC',
  'Invesco India': 'Invesco',
  Franklin: 'Franklin Templeton',
  Templeton: 'Franklin Templeton',
  'Parag Parikh': 'PPFAS',
  quant: 'Quant',
};

/** Who runs a fund. Empty when it is none of the known ones. */
export function fundHouse(name: string): string | null {
  const words = `${name.trim().toLowerCase().replace(/\s+/g, ' ')} `;
  const found = HOUSES.find(house => words.startsWith(`${house.toLowerCase()} `));
  return found ? (OTHER_NAMES[found] ?? found) : null;
}
