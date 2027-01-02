/** Whole paise. Never a decimal rupee amount. */
export type Paise = number;
/** Whole units of the smallest coin of an account's own currency, such as US cents. Yen has none, so whole yen. */
export type Minor = number;
/** Rupees for one unit of a currency with 6 decimals, as a whole number. ₹92.9 for a dollar is 92900000. */
export type Rate = number;
/** Calendar day as YYYY-MM-DD, without a time or timezone. */
export type Day = string;

export type ServerRole = 'admin' | 'member';
export type SpaceRole = 'owner' | 'editor' | 'viewer';
export type SpaceKind = 'private' | 'family' | 'group';
/** `all` is everything of a person, across every space they belong to. */
export type SpaceFilter = 'all' | (string & {});

/** Parts of the app an admin can show or hide. */
export type FeatureKey =
  | 'family_spaces'
  | 'ai'
  | 'bills'
  | 'investments'
  | 'fund_prices'
  | 'goals'
  | 'splitting'
  | 'budgets'
  | 'vault'
  | 'exchange_rates'
  | 'update_check'
  | 'messages'
  | 'gmail'
  | 'reports'
  | 'rewards'
  | 'handover'
  | 'brokers'
  | 'checks'
  | 'api';

export interface Feature {
  key: FeatureKey;
  label: string;
  description: string;
  enabled: boolean;
  /** False while the feature is only a preview page. */
  built: boolean;
  /** The settings of the server decide it, so it cannot be changed in the app. */
  isFixed: boolean;
}

export type NotificationCategory = 'security' | 'people' | 'backup' | 'bills' | 'approvals' | 'updates';

export interface Notification {
  id: string;
  category: NotificationCategory;
  title: string;
  body: string | null;
  /** Page in the app with more about it. */
  link: string | null;
  createdAt: string;
  read: boolean;
}

/** Where a browser wants its notifications sent, and the keys to encrypt them with. All chosen by the browser. */
export interface PushDevice {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface Person {
  id: string;
  name: string;
  email: string;
  role: ServerRole;
  /** Blocked people cannot sign in. Their data stays. */
  blocked: boolean;
  twoFactor: boolean;
  joinedAt: string;
}

/** An invite or reset link that was not used yet. The link itself is never shown again. */
export interface OpenLink {
  id: string;
  kind: 'invite' | 'reset';
  /** Who a reset link is for. */
  forName: string | null;
  createdBy: string | null;
  createdAt: string;
  expiresAt: string;
}

export interface Job {
  name: string;
  label: string;
  every: string;
  lastRunAt: string | null;
  /** Empty when the last run went well. */
  problem: string | null;
}

export interface ServerInfo {
  version: string;
  databaseVersion: string;
  emailReady: boolean;
  jobs: Job[];
}

export interface EmailSettings {
  isOn: boolean;
  /** Such as smtp.example.com */
  host: string;
  port: number;
  /** `tls` from the start, usually port 465. `starttls` after the greeting, usually 587. `none` only at home. */
  security: 'tls' | 'starttls' | 'none';
  /** For a mail server in the own network that made its certificate itself. */
  ignoreCertificate: boolean;
  /** Empty when the mail server asks for no login. */
  user: string;
  /** The sender, such as `RicheButler <money@example.com>`. */
  from: string;
  /** Where the links in emails lead. */
  address: string;
}

export interface EmailSetup {
  /** Saved in the app, or from SMTP_URL on the server. Empty when it was never set up. */
  source: 'app' | 'server' | null;
  settings: (EmailSettings & { hasPassword: boolean }) | null;
  /** APP_URL, when it is set. Then it decides where links lead. */
  fixedAddress: string | null;
}

export type EmailTemplateKey = 'invite' | 'reset' | 'reminder';

export interface EmailTemplate {
  key: EmailTemplateKey;
  subject: string;
  text: string;
  /** What can stand in both as {name}, each with a made-up value for the preview. */
  samples: Record<string, string>;
  isChanged: boolean;
}

export interface ServerStatus {
  needsSetup: boolean;
  /** Whether the server can send email, such as a reset link from the sign-in page. */
  emailReady: boolean;
}

/** What the mobile app needs to recognise this server in the home network. */
export interface HomeKey {
  key: string;
}

export interface HomeProof {
  /** The address the server goes by. It is the origin of every change, whichever way the request came. */
  origin: string;
  proof: string;
}

export interface Space {
  id: string;
  name: string;
  kind: SpaceKind;
  role: SpaceRole;
}

export interface Me {
  /** Of the app that runs on the server. */
  version: string;
  id: string;
  name: string;
  email: string;
  role: ServerRole;
  /** Still has the password an admin made. Nothing else works until they choose their own. */
  mustChangePassword: boolean;
  /** Logging in also needs a code from an authenticator app. */
  twoFactor: boolean;
  spaces: Space[];
  features: Record<FeatureKey, boolean>;
  /** Kinds of notifications this person turned off. */
  muted: NotificationCategory[];
  reminders: ReminderSettings;
  /** Two letters, such as IN. Empty until someone chooses. */
  country: string | null;
  /** Totals are also shown in it. */
  currency: string;
}

/** Only for people with a picture. The version changes with it, so browsers can keep one for long. */
export interface PersonPicture {
  userId: string;
  name: string;
  version: string;
}

export interface Member {
  userId: string;
  name: string;
  email: string;
  role: SpaceRole;
}

/** What a one-time link is for, shown before it is used. */
export interface LinkInfo {
  kind: 'invite' | 'reset';
  spaceName: string | null;
  /** False when the link only lets an existing user join a space. */
  allowsSignup: boolean;
}

export interface CreatedLink {
  url: string;
  expiresAt: string;
  /** Whether it was sent by email. Missing when that was not tried. */
  emailed?: boolean;
}

export type AccountKind = 'bank' | 'cash' | 'card' | 'investment' | 'loan' | 'other';

/** An amount in another currency than rupees. */
export interface ForeignAmount {
  /** Three letters, such as USD. */
  currency: string;
  /** How many decimals `amount` stands for: 2 for most, none for yen, 3 for Kuwaiti dinar. */
  decimals: number;
  amount: Minor;
}

export interface Currency {
  code: string;
  decimals: number;
  /** The newest daily rate. Empty when daily rates are off or do not cover it. */
  daily: { rate: Rate; date: Day } | null;
}

export interface Account {
  id: string;
  spaceId: string;
  spaceName: string;
  name: string;
  kind: AccountKind;
  holder: string | null;
  /** For an investment account with holdings: what they are worth now, plus money added since the last statement. */
  balance: Paise;
  /** For an account in another currency. `balance` is then worked out from this one and its newest rate. */
  foreign: (ForeignAmount & { rate: Rate; rateDate: Day; byHand: boolean }) | null;
  /** What an investment account is used for. Empty when it has only a plain balance. */
  holds: AccountHolds | null;
  /** Whether you may add transactions to it. */
  canEdit: boolean;
  /** Checked against the bank up to this day. What it held then can no longer change. */
  lockedUntil: Day | null;
  /** Last digits by which bank messages name it. */
  endings: string[];
}

export type EntryType = 'expense' | 'income' | 'transfer';
export type TransactionType = EntryType | 'opening';
/** message: read from a bank's text message. */
export type AddedBy = 'user' | 'ai' | 'import' | 'message';

/** One category of a payment that is divided over several. */
export interface EntryPart {
  category: string;
  amount: Paise;
}

export interface Transaction {
  id: string;
  spaceId: string;
  date: Day;
  description: string;
  type: TransactionType;
  /** Category name, or the receiving account for a transfer. */
  category: string;
  account: string;
  accountId: string;
  /** The category or receiving account. */
  targetId: string;
  /** Negative for money out, positive for money in. Transfers show the amount moved. Always in rupees. */
  amount: Paise;
  /** The same amount as the account has it, when that is not in rupees. */
  foreign: ForeignAmount | null;
  /** What arrived, when a transfer reached an account that is not in rupees. */
  received: ForeignAmount | null;
  addedBy: AddedBy;
  addedByName: string;
  /** What the bank wrote, for imported transactions. */
  bankText: string | null;
  canEdit: boolean;
  /** One half of money moved between two spaces. The other half cannot be seen here. */
  acrossSpaces: boolean;
  /** The group it is split in, for your own transactions. */
  split: { groupId: string; name: string } | null;
  /** The family it was paid for with your own money. Can be taken back. */
  family: string | null;
  /** Set when it is divided over several categories. `category` is then the largest. */
  parts: EntryPart[] | null;
  /** Everyone who sees it or has a share in it, the person asking first. Only them for private money. */
  people: string[];
  /** What the card gave for it, by the rates someone entered. Left out where nobody asked, and for anything else. */
  reward?: { kind: RewardKind; /** Paise, or points. */ amount: number; worth: Paise } | null;
  /** The loan it paid. The kind is empty until someone says what it was. */
  loanPayment: { accountId: string; kind: LoanPaymentKind | null } | null;
  /** The expense this money came back for. It counts as less spent, not as income. */
  refundOf: { id: string; description: string; date: Day; amount: Paise } | null;
  /** What came back for this expense so far. */
  refunded: Paise;
  /** Added by a machine that was not sure. Waits for a look. */
  needsReview: boolean;
  tags: string[];
  /** How many files are kept with it. */
  files: number;
}

/** A receipt or invoice kept with a transaction. */
export interface Attachment {
  id: string;
  name: string;
  type: string;
  size: number;
  createdAt: string;
}

/** The original file of a statement. Only whoever sent it sees it. */
export interface StatementFile {
  id: string;
  name: string;
  type: string;
  size: number;
  /** Needs the password of the bank to be opened. */
  isLocked: boolean;
  createdAt: string;
  accounts: { id: string; name: string }[];
  /** First and last day of what was imported from it. A CAS only has the last. */
  from: Day | null;
  to: Day | null;
}

/** The password of a kind of statement, or what helps to remember it. */
export interface FilePassword {
  id: string;
  label: string;
  hint: string | null;
  hasPassword: boolean;
  savedAt: string;
}

export interface FilePasswordInput {
  label: string;
  password: string | null;
  hint: string | null;
}

export interface Tag {
  id: string;
  spaceId: string;
  name: string;
  /** Transactions that have it. */
  count: number;
}

export interface TodaySummary {
  income: Paise;
  spent: Paise;
  /** Moved into investments, so no longer free to spend. */
  saved: Paise;
  /** Bills, EMIs and SIPs not paid yet, up to the end of the month. */
  stillDue: Paise;
  left: Paise;
  /** Late payments and those of the next 7 days, soonest first. */
  dues: DueItem[];
  netWorth: Paise;
  accountCount: number;
  recent: Transaction[];
}

export type DateOrder = 'dmy' | 'mdy' | 'ymd';

/** Which column of a statement holds what. Columns are counted from 0. */
export interface StatementMapping {
  /** Line with the column names, counted from 0. */
  headerLine: number;
  date: number;
  dateOrder: DateOrder;
  description: number;
  /** Either separate columns for money out and in, or one amount column. */
  moneyOut: number | null;
  moneyIn: number | null;
  amount: number | null;
  /** Column that says Dr or Cr next to a single amount. */
  direction: number | null;
  /** For card statements that list spending without a minus. */
  spendingIsPositive: boolean;
  balance: number | null;
}

/** Where the other half of an imported transaction goes: a category, or another account for moved money. */
export type ImportTarget = { category: string } | { accountId: string };

export interface ImportRow {
  /** Line in the file, counted from 1. Identifies the row between the preview and the import. */
  line: number;
  date: Day;
  description: string;
  bankText: string;
  amount: Paise;
  /**
   * new: not seen before. imported: already came in with an earlier import.
   * similar: looks like a transaction that was added in another way.
   */
  status: 'new' | 'imported' | 'similar';
  similar: { transactionId: string; date: Day; description: string } | null;
  suggestion: ImportTarget;
  /** False when the suggestion is only a fallback. */
  isSure: boolean;
  /** One of the person's own rules decided it. */
  byRule: boolean;
  /** Rows with the same key are from the same shop or person. */
  payee: string;
  /** Dated on or before the day the account's balance was entered. */
  beforeBalance: boolean;
}

/** A bank account or card that an import makes, for a statement of one that is not in the app yet. */
export interface NewStatementAccount {
  spaceId: string;
  name: string;
  kind: 'bank' | 'card';
  /**
   * What is on it after the last row, negative for money owed. Left out to take the balance that the statement prints.
   * Without that one either, it starts at zero before the first row.
   */
  balance?: Paise;
}

/** Exactly one of them: an account that is there, or a new one. */
export interface StatementPlace {
  accountId?: string;
  newAccount?: NewStatementAccount;
}

export interface ImportPreview {
  columns: string[];
  mapping: StatementMapping;
  /** Lines that have no date or amount, such as totals and notes. */
  leftOut: number;
  rows: ImportRow[];
  /** The day the account's balance was entered in the app. */
  balanceDate: Day;
  /** Amounts are in this currency. */
  currency: Pick<ForeignAmount, 'currency' | 'decimals'>;
  /** The bank's balance at the end of the file, and what the app has without the new rows. */
  check: { date: Day; bank: Paise; app: Paise } | null;
}

export interface ImportChoice {
  line: number;
  /** `same` links the row to the similar transaction, so it is not added twice. */
  action: 'add' | 'same';
  target?: ImportTarget;
  transactionId?: string;
  /** Nobody looked at an unsure suggestion, so it goes to the review list. */
  unsure?: boolean;
}

export interface ImportResult {
  batchId: string;
  added: number;
  linked: number;
}

/** One account of a file from Wallet by BudgetBakers. Rows in another currency count as an account of their own. */
export interface WalletAccount {
  key: string;
  name: string;
  currency: string;
  decimals: number;
  rows: number;
  /** All rows added up, in its currency. The file does not say what the account started with. */
  total: Minor;
  /** An account here with the same name and currency. */
  suggestion: string | null;
  /** Rupees for one unit, from the newest row. Empty for rupees, or when the file does not say. */
  rate: Rate | null;
}

export interface WalletCategory {
  key: string;
  name: string;
  kind: 'expense' | 'income';
  rows: number;
  /** A category of this space that fits. Otherwise a new one is offered. */
  suggestion: string | null;
  /** Moved money whose other side is not in the file. */
  isMoved: boolean;
}

export interface WalletFile {
  from: Day;
  to: Day;
  rows: number;
  /** Rows without a usable date or amount. */
  leftOut: number;
  /** Money moved between two accounts of the file. */
  transfers: number;
  /** Rows with labels, which this app does not have. */
  labelled: number;
  accounts: WalletAccount[];
  categories: WalletCategory[];
}

export interface WalletChoices {
  spaceId: string;
  text: string;
  accounts: {
    key: string;
    /** An account that is there, a new one, or nothing to leave its rows out. */
    to:
      | { accountId: string }
      | { create: { name: string; kind: 'bank' | 'cash' | 'card' | 'other'; balance: Minor; rate?: Rate } }
      | null;
  }[];
  /** A name that is not there yet becomes a new category. */
  categories: { key: string; name: string }[];
}

/** What would happen with these choices. Nothing is saved. */
export interface WalletCheck {
  added: number;
  /** Came in with an earlier file. */
  imported: number;
  /** Look like a transaction that is already there, so they are left out unless they are chosen. */
  similar: {
    line: number;
    date: Day;
    description: string;
    account: string;
    amount: Minor;
    currency: string;
    decimals: number;
    like: { date: Day; description: string };
  }[];
  /** How many of the added ones go into each account of the file. Moved money counts in both. */
  accounts?: { key: string; added: number }[];
  /** Categories that would be made. */
  newCategories?: string[];
}

/** Where files can be sent to be read by AI, once an admin set that up. */
export interface FileReader {
  model: string;
  /** The computer that gets the text or picture, such as api.anthropic.com. */
  host: string;
  /** On the server itself or its own network, so nothing leaves it. */
  isLocal: boolean;
}

export interface ReaderSettings {
  /** `compatible` speaks the same language as OpenAI, as most programs for local models do. */
  provider: 'claude' | 'compatible';
  /** Only for `compatible`, such as http://192.168.1.20:11434/v1 */
  address: string;
  model: string;
}

/** One line that AI found in a file. Amounts are texts, so nothing is rounded on the way. */
export interface ReadRow {
  date: Day;
  description: string;
  direction: 'out' | 'in';
  amount: string;
  balance: string | null;
}

type Point = [x: number, y: number];

/** Text found in a picture, with the corners of its place: from the top left one clockwise, in pixels. */
export interface ScanWord {
  text: string;
  box: [Point, Point, Point, Point];
  /** How sure the model is, from 0 to 1. */
  score: number;
}

export interface ScanPage {
  width: number;
  height: number;
  words: ScanWord[];
}

export interface ReadResult {
  rows: ReadRow[];
  /** Lines that made no sense, so they are not in the list. */
  leftOut: number;
  /** Days with an amount that is not in the text that was sent. */
  doubts: Day[];
}

export interface ImportBatch {
  id: string;
  /** Empty when the file held several accounts. */
  account: string | null;
  fileName: string;
  createdAt: string;
  by: string;
  added: number;
  canUndo: boolean;
  /** The original, for whoever sent it. */
  fileId: string | null;
}

/** income: money that is expected, such as a salary. */
export type BillKind = 'income' | 'bill' | 'subscription' | 'emi' | 'insurance' | 'sip' | 'card';
export type Frequency = 'once' | 'weekly' | 'monthly' | 'quarterly' | 'half_yearly' | 'yearly';

/** A payment that is expected again and again, or once. */
export interface Bill {
  id: string;
  spaceId: string;
  spaceName: string;
  name: string;
  kind: BillKind;
  /** What is usually paid. The real amount is entered when paying. */
  amount: Paise;
  accountId: string;
  account: string;
  /** Category of the spending, or the account a SIP or card payment goes to. */
  target: string;
  targetId: string;
  frequency: Frequency;
  /** The oldest payment that is not done yet. Empty once the bill has ended. */
  nextDue: Day | null;
  endDate: Day | null;
  remindDaysBefore: number;
  /** Who gets the reminders. Empty means every owner of the space. */
  responsibleId: string | null;
  responsible: string | null;
  canEdit: boolean;
  /** The last payment or skip, which can be undone. */
  last: { dueDate: Day; status: 'paid' | 'skipped' } | null;
}

export interface DueItem {
  billId: string;
  spaceId: string;
  name: string;
  kind: BillKind;
  amount: Paise;
  dueDate: Day;
  account: string;
  /** How much the paying account falls short, counting earlier payments. Zero when covered or not known. */
  shortBy: Paise;
  /** Only the oldest open payment of a bill can be marked as paid. */
  isNext: boolean;
  canEdit: boolean;
}

export interface ReminderSettings {
  timezone: string;
  /** Hour of the day for the daily summary, 0 to 23. */
  hour: number;
  email: boolean;
  /** Whether emails may contain amounts. */
  showAmounts: boolean;
}

/** Units with 4 decimals, as a whole number. 12.345 units are 123450. */
export type Units = number;
/** Price per unit in rupees with 4 decimals, as a whole number. */
export type Price = number;

export type HoldingEntryType =
  | 'opening'
  | 'buy'
  | 'sip'
  | 'switch_in'
  | 'reinvest'
  | 'bonus'
  | 'split'
  | 'sell'
  | 'switch_out'
  | 'reversal'
  | 'payout'
  | 'charge';

export interface HoldingEntry {
  id: string;
  date: Day;
  type: HoldingEntryType;
  text: string;
  amount: Paise | null;
  units: Units | null;
  price: Price | null;
  /** Added by hand, so it can be removed on its own. */
  byHand: boolean;
}

/** equity: shares, and funds that hold mostly Indian shares. debt: funds of bonds and the like. */
export type TaxKind = 'equity' | 'debt';

export interface TaxPart {
  units: Units;
  cost: Paise;
  value: Paise;
  gain: Paise;
}

/** What selling now would cost in tax, by the rules of India. An estimate, with the oldest units sold first. */
export interface TaxEstimate {
  /** Taxed at the short-term rate, or at the income tax rate for debt funds. */
  short: TaxPart;
  long: TaxPart;
  /** In hundredths of a percent. */
  shortRate: number;
  longRate: number;
  /** Long-term gain that is free of tax. */
  exempt: Paise;
  /** With cess, without surcharge. */
  tax: Paise;
  /** What stays after tax. */
  left: Paise;
  /** The next units that turn long term, and what waiting for that saves. */
  next: { date: Day; units: Units; gain: Paise; saves: Paise } | null;
}

/** One EMI that is still to come. */
/** An EMI is the usual payment. A prepayment is extra, and makes the loan smaller at once. */
export type LoanPaymentKind = 'emi' | 'prepayment';

export interface LoanPayment {
  id: string;
  date: Day;
  description: string;
  amount: Paise;
  kind: LoanPaymentKind | null;
  canEdit: boolean;
}

export interface LoanStep {
  date: Day;
  interest: Paise;
  /** What makes the loan smaller. */
  principal: Paise;
  left: Paise;
}

export type HoldingKind = 'fund' | 'stock';

/** Where funds or stocks go. Nobody has to add an account first: a new one is made together with what goes into it. */
export interface InvestmentPlace {
  accountId?: string;
  /** Instead of `accountId`. A number is added to the name when the space already has one like it. */
  newAccount?: { spaceId: string; name: string; holder: string | null };
}

export interface Holding {
  id: string;
  kind: HoldingKind;
  canEdit: boolean;
  spaceId: string;
  spaceName: string;
  accountId: string;
  account: string;
  holder: string | null;
  name: string;
  /** The fund house, told from the name. Empty for stocks, and when it is not known. */
  provider: string | null;
  /** The broker that this person connected for the account. Empty without one. */
  broker: Broker | null;
  /** Empty for a stock whose ISIN is not known. */
  isin: string;
  /** Empty for stocks. Last digits only. The full folio number is not stored. */
  folio: string;
  units: Units;
  price: Price;
  priceDate: Day;
  value: Paise;
  /** What the units still held have cost. Empty when the history is not complete. */
  invested: Paise | null;
  gain: Paise | null;
  /** Yearly return in percent (XIRR). Empty when the history is incomplete or shorter than 90 days. */
  yearlyReturn: number | null;
  statementTo: Day;
}

/** Everything of one kind together, such as all funds or all gold. */
export interface InvestmentCategory {
  /** Never a loan or a split. */
  kind: AccountHolds;
  /** How many are held now. */
  count: number;
  value: Paise;
  /** Empty when the cost of at least one is not known. */
  invested: Paise | null;
  gain: Paise | null;
  /** Yearly return in percent (XIRR). Empty when the days of payment are not known for all, or for less than 90 days. */
  yearlyReturn: number | null;
}

export interface Portfolio {
  holdings: Holding[];
  /** Funds, stocks and what is typed in by hand, the largest first. */
  categories: InvestmentCategory[];
  /** Everything, with what is typed in by hand. */
  value: Paise;
  /** Empty when at least one holding has no complete history. */
  invested: Paise | null;
  gain: Paise | null;
  /** Of funds and stocks only. */
  yearlyReturn: number | null;
  /** Whether prices are updated between statements. */
  dailyPrices: boolean;
}

export type OwnedKind =
  | 'fd'
  | 'rd'
  | 'bonds'
  | 'ppf'
  | 'epf'
  | 'nps'
  | 'property'
  | 'gold'
  | 'vehicle'
  | 'insurance'
  | 'crypto'
  | 'foreign'
  | 'lent'
  | 'other';
export type LoanKind = 'home_loan' | 'car_loan' | 'personal_loan' | 'education_loan' | 'gold_loan' | 'other_loan';
export type AssetKind = OwnedKind | LoanKind;
/** split: what is open with a group. */
export type AccountHolds = HoldingKind | AssetKind | 'split';

/** Something whose value is typed in by hand. It has an investment account of its own. */
export interface Asset {
  accountId: string;
  spaceId: string;
  spaceName: string;
  name: string;
  holder: string | null;
  canEdit: boolean;
  kind: AssetKind;
  /** The last typed value, plus money moved in since. Below zero for a loan. */
  value: Paise;
  valueDate: Day;
  /** Money moved in after the last typed value, less what was taken out. */
  moved: Paise;
  invested: Paise | null;
  gain: Paise | null;
  /**
   * Yearly return in percent (XIRR) until the last typed value. Empty for a loan, and when the first value was not what
   * was paid on that day.
   */
  yearlyReturn: number | null;
  maturesOn: Day | null;
  maturityValue: Paise | null;
  closedOn: Day | null;
  /** Bank, insurer or lender. */
  provider: string | null;
  /** Yearly interest in hundredths of a percent. */
  rate: number | null;
  /** The EMI of a loan, or what goes into a recurring deposit each month. */
  monthly: Paise | null;
  /** For a loan with a rate and EMI: how many payments are left. */
  monthsLeft: number | null;
}

export interface AssetValue {
  date: Day;
  value: Paise;
  invested: Paise | null;
}

export interface AssetInput {
  /** A new account, or an investment account that holds nothing yet. */
  target: { accountId: string } | { spaceId: string; name: string; holder: string | null };
  kind: AssetKind;
  maturesOn: Day | null;
  maturityValue: Paise | null;
  provider: string | null;
  rate: number | null;
  monthly: Paise | null;
  date: Day;
  value: Paise;
  invested: Paise | null;
}

export interface GoalShare {
  person: string;
  amount: Paise;
}

export interface Goal {
  id: string;
  spaceId: string;
  spaceName: string;
  canEdit: boolean;
  name: string;
  target: Paise;
  targetDate: Day | null;
  /** Balances of its accounts, plus what was put aside by hand. */
  saved: Paise;
  /** What to put aside each month to get there in time. Empty without a date, when it has passed, or when done. */
  monthly: Paise | null;
  /** Who put in how much. Adds up to `saved`. */
  shares: GoalShare[];
  accounts: { id: string; name: string; balance: Paise }[];
  finished: boolean;
}

export interface GoalInput {
  name: string;
  target: Paise;
  targetDate: Day | null;
  /** Accounts used only for this goal. */
  accountIds: string[];
}

export interface GoalEntry {
  id: string;
  date: Day;
  person: string;
  /** Below zero when it was taken out again. */
  amount: Paise;
}

/** Someone with a login whom you are connected to, or share a family or group with. */
export interface Contact {
  id: string;
  name: string;
  email: string;
  /** False when you only know them through a space or group. */
  connected: boolean;
}

export interface ConnectionRequest {
  id: string;
  /** You asked. Otherwise it waits for your answer. */
  isMine: boolean;
  /** Who asks. Empty for your own requests, because the app does not say whether that email has a login. */
  name: string | null;
  email: string;
}

/** Everything that can be written down. Never sent without a reveal. There is no place for a CVV or PIN on purpose. */
export interface VaultFields {
  accountNumber?: string;
  ifsc?: string;
  branch?: string;
  customerId?: string;
  upiId?: string;
  phone?: string;
  nominee?: string;
  number?: string;
  expiry?: string;
  holderName?: string;
  note?: string;
}

export type CardType = 'debit' | 'credit' | 'prepaid';

export type VaultInput = { label: string; accountId: string | null; fields: VaultFields } & (
  { kind: 'account' } | { kind: 'card'; cardType: CardType }
);

export interface VaultShare {
  userId: string;
  name: string;
  /** Empty when it does not end on its own. */
  expiresAt: string | null;
}

/** An entry as it is listed, with nothing secret in it. */
export interface VaultItem {
  id: string;
  kind: 'account' | 'card';
  label: string;
  cardType: CardType | null;
  accountId: string | null;
  isMine: boolean;
  ownerName: string;
  /** Last four digits. */
  ending: string | null;
  network: string | null;
  ifsc: string | null;
  branch: string | null;
  /** Only for your own. */
  shares: VaultShare[];
  /** Set when it cannot be read, such as after APP_SECRET changed. */
  problem: string | null;
}

export interface VaultAccess {
  at: string;
  who: string;
  isMe: boolean;
  what: 'add' | 'change' | 'reveal' | 'share' | 'unshare';
  /** Whom it was shared with. */
  person: string | null;
}

/** What the family needs to know about one thing. Everything can be left out. */
export interface HandoverFields {
  nominee?: string;
  /** Where the papers, the key or the policy are. */
  papers?: string;
  /** Whom to call. */
  contact?: string;
  note?: string;
}

export interface HandoverItem {
  /** The note, once there is one. */
  noteId: string | null;
  /** Empty for something that is not in the app, such as a locker. */
  accountId: string | null;
  name: string;
  kind: AccountKind | null;
  assetKind: AssetKind | null;
  holder: string | null;
  /** Set for an account in a family space. */
  spaceName: string | null;
  /** Below zero for what is owed. Empty when it is not shown. */
  amount: Paise | null;
  provider: string | null;
  maturesOn: Day | null;
  /** Funds and stocks in it. */
  parts: { name: string; amount: Paise | null }[];
  fields: HandoverFields;
  /** From the note, or else from the saved bank details. */
  nominee: string | null;
  /** Banks and funds ask for one. A car or a loan needs none. */
  needsNominee: boolean;
  /** Only when it is opened, and only what the person saved. */
  bank: Pick<VaultFields, 'accountNumber' | 'ifsc' | 'branch' | 'customerId' | 'phone'> | null;
}

export interface HandoverContent {
  ownerName: string;
  letter: string;
  items: HandoverItem[];
  /** Cards to cancel. Never the whole number. */
  cards: { label: string; ending: string | null; network: string | null }[];
  /** What goes on by itself, such as premiums, EMIs and subscriptions. */
  payments: { name: string; kind: BillKind; amount: Paise | null; nextDue: Day; account: string }[];
}

/** idle: has not asked. waiting: asked, and the owner can still say no. open: can read it. */
export type HandoverState = 'idle' | 'waiting' | 'open';

export interface HandoverTrustee {
  userId: string;
  name: string;
  waitDays: number;
  state: HandoverState;
  askedAt: string | null;
  opensAt: string | null;
}

/** Someone who trusts you with theirs. */
export interface HandoverFrom {
  ownerId: string;
  ownerName: string;
  waitDays: number;
  state: HandoverState;
  opensAt: string | null;
  /** After a no, asking again has to wait until then. */
  askAgainAt: string | null;
}

export interface Handover {
  letter: string;
  showAmounts: boolean;
  /** Empty until the first time something is saved. */
  checkedAt: string | null;
  items: HandoverItem[];
  trustees: HandoverTrustee[];
  from: HandoverFrom[];
}

export interface HandoverNoteInput {
  id: string | null;
  accountId: string | null;
  /** Only for something that is not in the app. */
  title: string;
  fields: HandoverFields;
}

/**
 * charge: a fee of the bank. double: the same payment twice. dearer: a regular payment that went up. interest: less
 * than the rate gives. loan: more is owed than worked out. maturity: a deposit paid out less. reward: less cashback.
 */
export type BankFindingKind = 'charge' | 'double' | 'dearer' | 'interest' | 'loan' | 'maturity' | 'reward';

export interface BankFinding {
  key: string;
  kind: BankFindingKind;
  spaceId: string;
  accountId: string;
  account: string;
  /** The payment, card or loan it is about. */
  name: string;
  date: Day;
  /** Start of the time it covers, for interest and loans. */
  from: Day | null;
  /** What it is about in rupees: the fee, the second payment, or the difference. */
  amount: Paise;
  expected: Paise | null;
  actual: Paise | null;
  /** Someone has dealt with it. */
  done: boolean;
  canEdit: boolean;
}

/** What a savings account really paid. */
export interface SavingsCheck {
  accountId: string;
  account: string;
  spaceName: string;
  canEdit: boolean;
  /** In hundredths of a percent, as typed. */
  rate: number | null;
  /** Worked out from the last interest and the balance of each day before it. */
  paid: { from: Day; to: Day; interest: Paise; rate: number } | null;
}

export interface BankCheck {
  findings: BankFinding[];
  savings: SavingsCheck[];
  /** How many payments were looked at. */
  looked: number;
}

/** How a loan goes on with its EMI: how many payments, and all the interest in them. */
export interface LoanPlan {
  months: number;
  interest: Paise;
}

export interface LoanItem {
  accountId: string;
  name: string;
  spaceId: string;
  kind: AssetKind;
  provider: string | null;
  owed: Paise;
  valueDate: Day;
  /** In hundredths of a percent. */
  rate: number | null;
  emi: Paise | null;
  /** Empty when the rate or EMI is missing, or the EMI does not even cover the interest. */
  plan: LoanPlan | null;
  endsOn: Day | null;
  /** What was owed on the first day that was entered, and when that was. */
  start: { amount: Paise; date: Day };
}

export interface LoansPage {
  /** Dearest first, which is also the order in which paying extra saves most. */
  loans: LoanItem[];
  /** What could be paid now without any bank account running dry in the time ahead, less a month of usual spending. */
  spare: { accountId: string; account: string; spaceId: string; amount: Paise }[];
}

export interface Prepayment {
  /** One extra payment. */
  once: Paise;
  /** 0 for now. */
  afterMonths: number;
  /** Extra with every EMI. */
  monthly: Paise;
  /** emi: the EMI stays and the loan ends sooner. end: the end stays and the EMI gets smaller. */
  keep: 'emi' | 'end';
  /** Fee of the lender on the extra payment, in hundredths of a percent. */
  feeRate: number;
}

export interface PrepaymentResult {
  now: LoanPlan;
  then: LoanPlan;
  /** The EMI afterwards. */
  emi: Paise;
  fee: Paise;
  /** Interest saved, less the fee. */
  saved: Paise;
  monthsSaved: number;
}

export interface PrepaymentAnswer {
  result: PrepaymentResult;
  /** The same extra payment, made now or later. Shows what waiting costs. */
  later: { afterMonths: number; saved: Paise }[];
}

/** What a purchase would do to one account. */
export interface PurchaseCheck {
  account: string;
  /** Whether the account stays above zero. False too when it runs dry anyway. */
  fits: boolean;
  /** The lowest it gets, without and with the purchase. */
  before: { date: Day; balance: Paise };
  after: { date: Day; balance: Paise };
  /** The first day on which it would fit. Empty when it fits now, or not at all in this time. */
  fitsFrom: Day | null;
  /** Last day that was looked at. */
  until: Day;
}

export interface Budget {
  id: string;
  spaceId: string;
  spaceName: string;
  isShared: boolean;
  canEdit: boolean;
  /** Empty for everything in the space. */
  category: string | null;
  amount: Paise;
  spent: Paise;
  /** What is left over, or was spent too much, moves on to the next month. */
  carry: boolean;
  /** What came over from the months before. Below zero when too much was spent. */
  carried: Paise;
}

export interface BudgetInput {
  spaceId: string;
  category: string | null;
  amount: Paise;
  /** Left out to keep it as it is. */
  carry?: boolean;
}

export interface UsualSpending {
  category: string;
  /** Monthly average of the last three full months. */
  amount: Paise;
}

export interface NetWorthGroup {
  key:
    | 'cash'
    | 'funds'
    | 'stocks'
    | 'fixed'
    | 'retirement'
    | 'property'
    | 'gold'
    | 'vehicles'
    | 'lent'
    | 'other'
    | 'loans'
    | 'cards'
    | 'friends'
    | 'overdrawn';
  total: Paise;
  items: {
    accountId: string;
    /** For what is open with a splitting group, which is no account. */
    groupId: string | null;
    name: string;
    holder: string | null;
    spaceName: string;
    kind: AccountKind;
    holds: AccountHolds | null;
    /** Always above zero, also for what is owed. */
    value: Paise;
  }[];
}

export interface NetWorth {
  owned: NetWorthGroup[];
  owed: NetWorthGroup[];
  totalOwned: Paise;
  totalOwed: Paise;
  net: Paise;
}

/** A family or group someone asked you to join. */
export interface Invitation {
  id: string;
  spaceName: string;
  kind: 'group' | 'family';
  role: SpaceRole;
  invitedBy: string;
}

/** Someone you split with, over all groups together. */
export interface Friend {
  key: string;
  name: string;
  userId: string | null;
  /** What they owe you. Below zero, what you owe them. */
  balance: Paise;
  groups: { id: string; name: string; balance: Paise }[];
}

export interface SplitGroup {
  id: string;
  name: string;
  kind: 'group' | 'family';
  role: SpaceRole;
  people: number;
  /** What you are owed. Below zero, what you owe. */
  balance: Paise;
}

export interface SplitPerson {
  id: string;
  name: string;
  /** Set once they have a login, also after they left. */
  userId: string | null;
  /** False for a friend without a login, and for someone who left. */
  isMember: boolean;
  /** Was asked to join in the app or by link, and has not answered yet. */
  invited: boolean;
  balance: Paise;
}

/** An own transaction that could be a payment of a group. */
export interface MoneyMatch {
  id: string;
  date: Day;
  description: string;
  account: string;
  /** Below zero when it was paid. */
  amount: Paise;
}

/** One payment that would help settle a group. */
export interface Debt {
  from: string;
  to: string;
  amount: Paise;
}

export interface SplitGroupDetail {
  id: string;
  name: string;
  kind: 'group' | 'family';
  role: SpaceRole;
  canEdit: boolean;
  /** Your own entry in `people`. */
  me: string | null;
  people: SplitPerson[];
  debts: Debt[];
}

export type SplitInput =
  | { type: 'equal'; personIds: string[] }
  /** exact: `value` is an amount. parts: `value` is a number of parts, such as 2 for a couple. */
  | { type: 'exact' | 'parts'; parts: { personId: string; value: number }[] };

export type SharedInput =
  | {
      date: Day;
      description: string;
      amount: Paise;
      category: string;
      paidById: string;
      split: SplitInput;
      accountId: string | null;
      /** Own expense that is split now, instead of an account. */
      transactionId?: string | null;
    }
  | { date: Day; amount: Paise; fromId: string; toId: string; accountId: string | null };

export interface SharedEntry {
  id: string;
  kind: 'expense' | 'payment';
  date: Day;
  description: string;
  category: string;
  amount: Paise;
  paidById: string;
  shares: { personId: string; amount: Paise }[];
  addedBy: string;
  /** Whether you said which of your accounts your money left or reached. none: no money of yours moved. */
  money: 'none' | 'todo' | 'done';
}

/** Something that changed what is open between you and one friend. */
export interface FriendEntry {
  id: string;
  kind: 'expense' | 'payment';
  date: Day;
  description: string;
  category: string;
  /** The whole expense or payment. */
  amount: Paise;
  paidByMe: boolean;
  /** What they owe you more because of it. Below zero, what you owe them more. */
  effect: Paise;
  group: { id: string; name: string };
}

export interface CasScheme {
  /** Position in the statement. Identifies the scheme between the preview and the import. */
  index: number;
  name: string;
  isin: string | null;
  folio: string;
  units: Units;
  price: Price | null;
  value: Paise | null;
  newEntries: number;
  /** Held here now. Empty for a fund that is not here yet, and not sent by servers up to 0.3.11. */
  before?: Units | null;
  /** Held here after the import. An older statement does not take away what was bought later. */
  after?: Units;
  /** Why it cannot be imported. */
  problem: string | null;
}

export interface PastHoldingImport {
  id: string;
  account: string;
  to: Day;
  createdAt: string;
  canUndo: boolean;
  /** The original, for whoever sent it. */
  fileId: string | null;
}

/** Which column of a broker's file holds what. Numbers count from 0. */
export interface TradeMapping {
  headerLine: number;
  date: number;
  dateOrder: DateOrder;
  symbol: number;
  isin: number | null;
  /** Empty when sales have a negative quantity. */
  side: number | null;
  quantity: number;
  price: number | null;
  amount: number | null;
  charges: number | null;
  tradeId: number | null;
}

/** Something a person adds to a stock. Split: `from` shares became `to`. Bonus: `to` new ones for every `from` held. */
export type HandEntry = { date: Day } & (
  | { type: 'buy' | 'sell'; units: Units; price: Price }
  | { type: 'split' | 'bonus'; from: number; to: number }
  | { type: 'payout'; amount: Paise }
);

export interface StockExtra {
  /** Key of the stock in the preview. */
  key: string;
  entry: HandEntry;
}

export interface TradePreview {
  mapping: TradeMapping;
  columns: string[];
  /** Rows that are not a purchase or sale of a share. */
  leftOut: number;
  stocks: {
    key: string;
    symbol: string;
    isin: string | null;
    trades: number;
    newTrades: number;
    /** Not here yet. This and `before` are not sent by servers up to 0.3.11. */
    isNew?: boolean;
    /** Shares held now. Empty for a stock that is not here yet. */
    before?: Units | null;
    /** Shares held after the import. */
    units: Units;
    problem: string | null;
  }[];
}

/** What a CAS from NSDL or CDSL holds. */
export interface DematStatement {
  date: Day;
  /** One for each demat account, by the last four characters of its number. */
  demats: { ending: string; count: number; value: Paise }[];
  folios: { count: number; value: Paise };
  /** Names of securities that could not be read. */
  unread: string[];
}

export interface DematItem {
  isin: string;
  name: string;
  /** In the statement. */
  units: Units;
  /** Here, on the same day. */
  before: Units;
  value: Paise;
  /** differs: the trades here lead to another number, so they have to be corrected first. */
  status: 'new' | 'same' | 'changed' | 'differs';
}

export interface DematPreview {
  date: Day;
  items: DematItem[];
}

export type Broker = 'zerodha' | 'upstox' | 'groww' | 'indmoney';

/** A broker someone reads their own shares from. What was saved to log in there never leaves the server. */
export interface BrokerConnection {
  id: string;
  broker: Broker;
  accountId: string;
  account: string;
  lastReadAt: string | null;
}

export interface BrokerHolding {
  isin: string;
  symbol: string;
  units: Units;
  /** Empty when the broker does not say, for example for shares moved in from elsewhere. */
  cost: Paise | null;
  price: Price | null;
}

/** What a broker lists. Nothing of it is saved until the person has looked at it. */
export interface BrokerReading {
  /** The day before, because brokers add what was bought today only on the next day. */
  date: Day;
  holdings: BrokerHolding[];
  /** Symbols of what came without an ISIN or a readable number. */
  leftOut: string[];
}

export interface CasPreview {
  from: Day;
  to: Day;
  schemes: CasScheme[];
}

/** * read: may only look. propose: every change waits for approval.
 * mixed: small, reversible changes in the private space happen directly, the rest waits.
 */
export type AiAccess = 'read' | 'propose' | 'mixed';

export interface AiConnection {
  id: string;
  name: string;
  access: AiAccess;
  spaces: string[];
  createdAt: string;
  lastUsedAt: string | null;
}

export interface NewAiConnection {
  id: string;
  /** Shown once. Only a hash is stored. */
  token: string;
  /** Address of the MCP server. */
  url: string;
}

/** A text or an amount, kept apart so amounts can be hidden. */
export type AiValue = { text: string } | { amount: Paise };

export interface AiChange {
  label: string;
  before?: AiValue;
  after?: AiValue;
}

/** Something an AI assistant did or wants to do. Everything here is worked out by the server, except `reason`. */
export interface AiRequest {
  id: string;
  title: string;
  changes: AiChange[];
  /** Why it waits instead of being done directly. */
  note: string | null;
  /** What the assistant says about it. Not checked. */
  reason: string | null;
  connection: string;
  requestedBy: string;
  spaceName: string;
  status: 'pending' | 'done' | 'approved' | 'rejected' | 'undone';
  createdAt: string;
  canDecide: boolean;
  canUndo: boolean;
}

export type SortKey = 'date' | 'description' | 'category' | 'account' | 'amount';

/** split: in a group. family: paid for one. refund: money that came back, and what it came back for. */
export type TransactionMark = 'split' | 'family' | 'refund' | 'files' | 'review';

export interface TransactionQuery {
  space: SpaceFilter;
  search: string;
  type: EntryType | 'all';
  sort: SortKey;
  direction: 'asc' | 'desc';
  page: number;
  pageSize: number;
  /** First and last day to include. */
  from?: Day;
  to?: Day;
  /** Only these categories, by their exact names. */
  category?: string[];
  /** Only these accounts, on either side. */
  account?: string[];
  /** How large it is, whether money came or went. */
  min?: Paise;
  max?: Paise;
  /** Only what is special in one of these ways. */
  only?: TransactionMark[];
  /** Categories that fit the search too, for an app that shows them in another language. */
  searchCategories?: string[];
  /** Only with one of these tags. */
  tag?: string[];
  /** Only what still waits for a look. */
  review?: boolean;
}

export interface Category {
  id: string;
  kind: 'expense' | 'income';
  name: string;
  /** No longer offered for new transactions. Older ones keep it. */
  hidden: boolean;
  /** The picture someone chose. */
  icon: string | null;
  /** What a starting category was called at first, also when it has another name now. */
  standardName: string | null;
  /** Everything that fits nowhere else ends up here, so it always stays. */
  isFallback: boolean;
}

export interface Reconciliation {
  date: Day;
  /** What the app has at the end of that day, in the account's own currency. */
  balance: Minor;
}

/** The newest balance that a bank message printed, next to what the app has. In rupees. */
export interface BankBalance {
  accountId: string;
  date: Day;
  bank: Paise;
  app: Paise;
  agrees: boolean;
}

/** Sorts what comes in by itself. The rule with the longest text wins. */
export interface Rule {
  id: string;
  spaceId: string;
  kind: 'expense' | 'income';
  /** Found anywhere in what the bank wrote or in the name. */
  text: string;
  category: string;
  /** Name to give it. Empty keeps the one that was found. */
  rename: string | null;
}

/** Something on the calendar that is expected. */
export interface ExpectedItem {
  date: Day;
  spaceId: string;
  name: string;
  kind: BillKind | 'deposit';
  /** Above zero for money that comes in. */
  amount: Paise;
  account: string | null;
  billId: string | null;
  /** Was due before today. Counted today. */
  isLate: boolean;
  /** A deposit that matures is only shown, because nobody said which account it goes to. */
  isCounted: boolean;
}

export interface CalendarDay {
  date: Day;
  /** Up to today. */
  spent: Paise;
  received: Paise;
  /** At the end of the day, from today on. */
  balance: Paise | null;
}

/** Something worth remembering, worked out from what is written down. */
export interface Milestone {
  kind: 'home' | 'vehicle' | 'loan' | 'prepayment' | 'goal' | 'worth' | 'card_fee' | 'lounge' | 'card_goal';
  date: Day;
  /** Of the home, loan, goal or card. Empty for net worth. */
  name: string;
  /** What the card gives. */
  detail?: string;
  amount: Paise | null;
}

/** A month, or a week. */
export interface CalendarMonth {
  month: string;
  days: CalendarDay[];
  items: ExpectedItem[];
  /** Every day from today to the end of the look ahead. */
  ahead: { date: Day; balance: Paise }[];
  /** Usual spending a day that no bill covers. Zero when it was left out. */
  everyday: Paise;
  lowest: { date: Day; balance: Paise } | null;
  /** Accounts that would go below zero. */
  short: { accountId: string; name: string; date: Day; by: Paise; because: string | null }[];
}

/** What a line over time is about. */
export type WealthPart = 'everything' | 'investments' | 'loans';

/** One version that came out, for admins. */
export interface Release {
  /** Such as "0.3.5". */
  version: string;
  date: Day;
  /** What changed, as Markdown. */
  notes: string;
}

export interface UpdateInfo {
  current: string;
  /** When GitHub was asked last. Empty before the first time. */
  checkedAt: string | null;
  /** Everything newer than the version that runs, the newest first. */
  newer: Release[];
}

/** How far back a chart goes. */
export type ChartRange = '1d' | '1w' | '1m' | '6m' | '1y' | '5y' | 'all';

export interface NetWorthPoint {
  date: Day;
  owned: Paise;
  owed: Paise;
}

/** A phone that passes on bank messages. */
export interface MessageKey {
  id: string;
  name: string;
  createdAt: string;
  lastUsedAt: string | null;
}

export interface NewMessageKey {
  id: string;
  /** Shown once. Only a hash is stored. */
  token: string;
  url: string;
}

/** A payment from a bank message whose account is not known yet. The message itself is not kept. */
export interface WaitingMessage {
  id: string;
  date: Day;
  /** Below zero for money out. */
  amount: Paise;
  payee: string;
  ending: string | null;
  /** sender: nobody can say that it is from the bank. repeat: looks like one that is there. large: unusually much. */
  doubt: 'sender' | 'repeat' | 'large' | null;
  /** The account its last digits belong to, when that is known. */
  accountId: string | null;
}

/** Someone's own Gmail, from which bank mail is read. */
export interface GmailConnection {
  /** Empty until Google agreed. */
  email: string | null;
  lastSyncAt: string | null;
  /** ended: Google wants a new yes. unreachable: tried again by itself. */
  problem: 'ended' | 'unreachable' | null;
}

/**
 * Why a statement from Gmail is not imported by itself. account: nobody said yet where it goes. new: something that was
 * not there before. gone: something that is missing now. differs: does not fit what is here. unread: could not be read.
 * sender: nobody can say that it is from the registrar.
 */
export type StatementDoubt = 'account' | 'new' | 'gone' | 'differs' | 'unread' | 'sender';

export interface MailedStatement {
  id: string;
  sender: string;
  receivedAt: string;
  /** found: not opened yet. held: opened, and waits for a yes. */
  status: 'found' | 'held';
  doubts: StatementDoubt[];
}

/** fy: April to March. */
export type ReportPeriod = 'month' | 'fy' | 'year';

export interface SpendingReport {
  from: Day;
  to: Day;
  spent: Paise;
  received: Paise;
  /** The period before. For one that is still running, only up to the same day. */
  before: { from: Day; to: Day; spent: Paise };
  spending: { name: string; amount: Paise; before: Paise }[];
  income: { name: string; amount: Paise }[];
  /** Oldest first. For a single month, the six that end with it. */
  months: { month: string; spent: Paise; received: Paise }[];
  /** Where most was spent. */
  payees: { name: string; amount: Paise; count: number }[];
}

export type ApiAccess = 'read' | 'write';

/** A key for another program. */
export interface ApiKey {
  id: string;
  name: string;
  access: ApiAccess;
  spaces: string[];
  createdAt: string;
  lastUsedAt: string | null;
}

export interface NewApiKey {
  id: string;
  /** Shown once. The server keeps only a fingerprint. */
  token: string;
  url: string;
}

export type CardSource = 'entries' | 'net_worth' | 'text';
export type CardMeasure = 'spent' | 'received' | 'kept' | 'count' | 'average';
export type CardGroup =
  'none' | 'category' | 'tag' | 'payee' | 'account' | 'space' | 'day' | 'week' | 'month' | 'weekday';
export type CardSplit = 'category' | 'tag' | 'account' | 'space';
export type CardLook = 'number' | 'bars' | 'columns' | 'line' | 'area' | 'donut' | 'table';
export type DashboardPeriod =
  | 'this_month'
  | 'last_month'
  | 'last_30_days'
  | 'last_90_days'
  | 'last_6_months'
  | 'last_12_months'
  | 'this_fy'
  | 'last_fy'
  | 'this_year'
  | 'last_year';

/** What a card asks for. How it looks is up to the screen. */
export interface CardQuery {
  source: CardSource;
  measure: CardMeasure;
  group: CardGroup;
  /** One series for each of these. */
  split: CardSplit | null;
  /** Names. Empty for all of them. */
  categories: string[];
  /** Names. Empty for all, with or without a tag. */
  tags: string[];
  /** Ids. Empty for all of them. */
  accounts: string[];
  /** Part of a description. */
  search: string;
  /** Groups to show. What is left over becomes "Other". */
  limit: number;
}

export interface DashboardCard extends CardQuery {
  id: string;
  title: string;
  look: CardLook;
  /** Empty to follow the dashboard. */
  period: DashboardPeriod | null;
  compare: boolean;
  /** Only for cards with a text. */
  text: string;
  /** Place and size on the grid, in columns of 12 and rows. */
  x: number;
  y: number;
  w: number;
  h: number;
}

/** How wide the page is, and how much room is between cards. */
export type DashboardWidth = 'normal' | 'wide' | 'full';
export type DashboardSpacing = 'close' | 'normal' | 'roomy';

export interface DashboardInput {
  name: string;
  period: DashboardPeriod;
  /** Empty for every space of the person. */
  spaceId: string | null;
  width: DashboardWidth;
  spacing: DashboardSpacing;
  cards: DashboardCard[];
}

export interface Dashboard extends DashboardInput {
  id: string;
  /** Goes up with each change, so two open windows cannot overwrite each other. */
  version: number;
}

export interface DashboardName {
  id: string;
  name: string;
}

export interface CardData {
  from: Day;
  to: Day;
  /** Amounts in paise, or a number of payments. */
  unit: 'money' | 'count';
  /** Days are dates, weeks start on their Monday, months are like 2026-12, weekdays 1 (Monday) to 7. */
  labels: string[];
  series: { name: string | null; values: number[] }[];
  total: number;
  /** The same stretch before. Empty when it was not asked for or makes no sense. */
  before: { from: Day; to: Day; total: number } | null;
}

export type ChangeValue = string | number | boolean | null | (string | number)[];

/** One part of something that was changed. Which kind of value it is follows from the field. */
export interface Change {
  field: string;
  from: ChangeValue;
  to: ChangeValue;
  /** Of an amount. Left out for rupees. */
  currency?: string;
}

/** One line of the history: who did what, and when. */
export interface HistoryItem {
  id: number;
  at: string;
  via: 'app' | 'ai' | 'api' | 'cli';
  /** Empty for what the server did by itself. */
  who: string | null;
  /** Such as "bill.update". */
  action: string;
  spaceName: string | null;
  /** What it was called then. Empty for older lines, and for what has no name. */
  name: string | null;
  /** How many at once, for an import. */
  count: number | null;
  changes: Change[];
}

export interface Page<T> {
  rows: T[];
  total: number;
  page: number;
  pageCount: number;
}

export interface BackupRun {
  id: string;
  startedAt: string;
  /** Empty while running. */
  succeeded: boolean | null;
  sizeBytes: number | null;
  problem: string | null;
}

export interface BackupStatus {
  enabled: boolean;
  /** Shown to admins until solved. `urgent` ones are also emailed. */
  warning: { message: string; urgent: boolean } | null;
  lastSuccessAt: string | null;
  /** Whether a copy is kept away from this server. */
  offServer: boolean;
  /** Whether email is set up, so alerts reach admins who do not open the app. */
  emailsAlerts: boolean;
  runs: BackupRun[];
}

export interface BackupKey {
  /** Opens backups. Shown once and never stored on the server. */
  key: string;
  /** Can only create backups. This is the half the server keeps. */
  recipient: string;
}

export interface ApiError {
  message: string;
}

/** Cashback counts in paise. Points count in whole points. */
export type RewardKind = 'cashback' | 'points';

/** What a card gives for some payments. Cashback of 5% is 500 for every 10000 paise. */
export interface RewardRate {
  /** Paise or points. Zero for payments that earn nothing. */
  earn: number;
  /** For how much spent. */
  per: Paise;
}

export interface RewardRule extends RewardRate {
  label: string;
  /** It counts for these categories, and for payments that contain one of these texts. */
  categories: string[];
  texts: string[];
  /** The most it gives in one statement, in paise or points. */
  cap: number | null;
  /** Whether payments above the cap still earn what every other payment does. */
  baseAfterCap: boolean;
}

export interface RewardPlan extends RewardRate {
  kind: RewardKind;
  /** Day the statement is made. Empty for calendar months. */
  statementDay: number | null;
  /** The most the whole card gives in one statement. */
  cap: number | null;
  /** What a point is worth, in hundredths of a paisa, so 2500 is 25 paise. Empty for cashback. */
  pointValue: number | null;
  /** How long points are valid. Empty when they do not expire. */
  validMonths: number | null;
  rules: RewardRule[];
}

/** fee: the yearly fee is not charged. lounge: visits at the airport. bonus: extra points or money. */
export type CardGoalKind = 'fee' | 'lounge' | 'bonus' | 'other';

/** Something a bank gives once enough was paid with a card in some time. */
export interface CardGoal {
  kind: CardGoalKind;
  /** Such as "2 domestic lounge visits". Can be empty for the fee. */
  label: string;
  spend: Paise;
  /** Calendar months and quarters. A year runs from one yearly fee to the next. */
  period: 'month' | 'quarter' | 'year';
  /** What it is worth, when that can be said. For the fee it is the fee itself. */
  worth: Paise | null;
}

export interface CardTerms {
  /** Day the bill is made. Empty for calendar months. */
  statementDay: number | null;
  /** Zero for a card that is free. */
  annualFee: Paise;
  /** Any day on which the fee is charged. Without one, a year is the financial year. */
  feeDate: Day | null;
  /** Payments that earn nothing, often fuel, rent and wallets, do not count towards goals. */
  skipsUnrewarded: boolean;
  goals: CardGoal[];
}

export interface CardSpent {
  from: Day;
  to: Day;
  spent: Paise;
}

/** Everything about one card that depends on how much is paid with it. */
export interface CardOverview {
  terms: CardTerms;
  /** The bill that is running now. */
  statement: CardSpent;
  /** The last bill, and what of it is not paid yet. */
  billed: { on: Day; amount: Paise; open: Paise };
  month: CardSpent;
  quarter: CardSpent;
  /** From one yearly fee to the next. */
  year: CardSpent;
  financialYear: CardSpent;
  goals: (CardGoal & CardSpent & { left: Paise; isReached: boolean })[];
  /** Whether the card pays for itself in this year of the card. */
  value: {
    /** Worth of all rewards. Empty without rates. */
    earned: Paise | null;
    /** Worth of what was reached, without the fee. */
    goals: Paise;
    fee: Paise;
    isFeeWaived: boolean;
    net: Paise;
  };
}

/** One statement of a card. What was earned is worked out from the payments and rules here, as an estimate. */
export interface RewardCycle {
  from: Day;
  to: Day;
  spent: Paise;
  earned: number;
  /** In rupees. */
  worth: Paise;
  /** What the caps took away. */
  lost: number;
  /** What the bank really gave. Empty when nobody entered it. */
  received: number | null;
  parts: { label: string; spent: Paise; earned: number; cap: number | null }[];
}

export interface RewardCard {
  accountId: string;
  account: string;
  spaceId: string;
  spaceName: string;
  canEdit: boolean;
  plan: RewardPlan | null;
  now: RewardCycle | null;
  /** The statement before, to compare with what the bank gave. */
  last: RewardCycle | null;
  /** Points that were received and neither used nor expired. */
  points: { balance: number; worth: Paise; next: { amount: number; on: Day } | null } | null;
}

export interface RewardEntry {
  id: string;
  date: Day;
  kind: 'received' | 'used';
  amount: number;
  /** Last day of the statement it is for. */
  cycle: Day | null;
  expiresOn: Day | null;
}

export type RewardEntryInput = Omit<RewardEntry, 'id'>;

export interface RewardOffer {
  accountId: string;
  account: string;
  kind: RewardKind;
  /** For this one payment, after what the caps still allow. */
  earned: number;
  worth: Paise;
  /** Which rule decides. */
  label: string;
  /** What this rule or card can still give in this statement. Empty without a cap. */
  left: number | null;
}
