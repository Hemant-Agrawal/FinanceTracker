/** Whole paise. Never a decimal rupee amount. */
export type Paise = number;
/** Calendar day as YYYY-MM-DD, without a time or timezone. */
export type Day = string;

export type ServerRole = 'admin' | 'member';
export type SpaceRole = 'owner' | 'editor' | 'viewer';
export type SpaceKind = 'private' | 'family';
/** `all` is the personal "All my money" view across every space. */
export type SpaceFilter = 'all' | (string & {});

/** Parts of the app an admin can show or hide. */
export type FeatureKey = 'family_spaces' | 'approvals' | 'bills' | 'investments' | 'goals' | 'reports';

export interface Feature {
  key: FeatureKey;
  label: string;
  description: string;
  enabled: boolean;
  /** False while the feature is only a preview page. */
  built: boolean;
}

export type NotificationCategory = 'security' | 'people' | 'backup';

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

export interface Person {
  id: string;
  name: string;
  email: string;
  role: ServerRole;
  /** Blocked people cannot sign in. Their data stays. */
  blocked: boolean;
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

export interface ServerStatus {
  needsSetup: boolean;
}

export interface Space {
  id: string;
  name: string;
  kind: SpaceKind;
  role: SpaceRole;
}

export interface Me {
  id: string;
  name: string;
  email: string;
  role: ServerRole;
  spaces: Space[];
  features: Record<FeatureKey, boolean>;
  /** Kinds of notifications this person turned off. */
  muted: NotificationCategory[];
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
}

export type AccountKind = 'bank' | 'cash' | 'card' | 'investment' | 'other';

export interface Account {
  id: string;
  spaceId: string;
  spaceName: string;
  name: string;
  kind: AccountKind;
  holder: string | null;
  balance: Paise;
  /** Whether you may add transactions to it. */
  canEdit: boolean;
}

export type EntryType = 'expense' | 'income' | 'transfer';
export type TransactionType = EntryType | 'opening';
export type AddedBy = 'user' | 'ai' | 'import';

export interface Transaction {
  id: string;
  spaceId: string;
  date: Day;
  description: string;
  type: TransactionType;
  /** Category name, or the receiving account for a transfer. */
  category: string;
  account: string;
  /** Negative for money out, positive for money in. Transfers show the amount moved. */
  amount: Paise;
  addedBy: AddedBy;
  addedByName: string;
  canEdit: boolean;
}

export interface TodaySummary {
  income: Paise;
  spent: Paise;
  /** Moved into investments, so no longer free to spend. */
  saved: Paise;
  left: Paise;
  netWorth: Paise;
  accountCount: number;
  recent: Transaction[];
}

export type SortKey = 'date' | 'description' | 'category' | 'account' | 'amount';

export interface TransactionQuery {
  space: SpaceFilter;
  search: string;
  type: EntryType | 'all';
  sort: SortKey;
  direction: 'asc' | 'desc';
  page: number;
  pageSize: number;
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
