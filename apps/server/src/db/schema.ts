import type {
  Change,
  AiChange,
  DashboardCard,
  DashboardInput,
  StatementDoubt,
  StatementMapping,
} from '@richebutler/contract';
import { sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  bigint,
  boolean,
  check,
  customType,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { ASSET_KIND_NAMES } from '@/core/asset-kinds';
import { newId } from '@/db/ids';
import type { AiAction } from '@/core/ai';
import type { HoldingBefore } from '@/core/cas-import';

/** Time-ordered. The default in the database is only for rows added by hand with SQL. */
const id = () => uuid('id').primaryKey().defaultRandom().$defaultFn(newId);
const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp('updated_at', { withTimezone: true }).notNull().defaultNow();

// Login tables. Their shape is set by Better Auth.

export const authUser = pgTable('auth_user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  role: text('role', { enum: ['admin', 'member'] })
    .notNull()
    .default('member'),
  /** Set while an admin has blocked this login. */
  blockedAt: timestamp('blocked_at', { withTimezone: true }),
  mutedNotifications: text('muted_notifications').array().notNull().default([]),
  /** Set when an admin made the login. Nothing else works until the person chose a password of their own. */
  mustChangePassword: boolean('must_change_password').notNull().default(false),
  timezone: text('timezone').notNull().default('Asia/Kolkata'),
  reminderHour: smallint('reminder_hour').notNull().default(8),
  reminderEmail: boolean('reminder_email').notNull().default(true),
  reminderAmounts: boolean('reminder_amounts').notNull().default(false),
  country: text('country'),
  currency: text('currency').notNull().default('INR'),
  /** The person's own calendar day of their last summary, so there is at most one a day. */
  lastSummaryOn: date('last_summary_on', { mode: 'string' }),
  createdAt: createdAt(),
  /** Set once a code from an authenticator app was confirmed. */
  twoFactorEnabled: boolean('two_factor_enabled').notNull().default(false),
  updatedAt: updatedAt(),
});

/** Secret and backup codes are encrypted by the login library with a key from APP_SECRET. */
export const authTwoFactor = pgTable('auth_two_factor', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .unique()
    .references(() => authUser.id, { onDelete: 'cascade' }),
  secret: text('secret').notNull(),
  backupCodes: text('backup_codes').notNull(),
  verified: boolean('verified').notNull().default(false),
  failedVerificationCount: integer('failed_verification_count').notNull().default(0),
  lockedUntil: timestamp('locked_until', { withTimezone: true }),
});

/** The public half of each passkey. The secret half never leaves the person's device. */
export const authPasskey = pgTable(
  'auth_passkey',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => authUser.id, { onDelete: 'cascade' }),
    name: text('name'),
    publicKey: text('public_key').notNull(),
    credentialID: text('credential_id').notNull().unique(),
    counter: bigint('counter', { mode: 'number' }).notNull(),
    deviceType: text('device_type').notNull(),
    backedUp: boolean('backed_up').notNull(),
    transports: text('transports'),
    aaguid: text('aaguid'),
    createdAt: createdAt(),
  },
  table => [index().on(table.userId)]
);

export const authSession = pgTable(
  'auth_session',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => authUser.id, { onDelete: 'cascade' }),
    token: text('token').notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  table => [index().on(table.userId)]
);

export const authAccount = pgTable(
  'auth_account',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => authUser.id, { onDelete: 'cascade' }),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
    scope: text('scope'),
    password: text('password'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  table => [unique().on(table.providerId, table.accountId), index().on(table.userId)]
);

export const authVerification = pgTable(
  'auth_verification',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  table => [index().on(table.identifier), index().on(table.value)]
);

export const authRateLimit = pgTable('auth_rate_limit', {
  id: text('id').primaryKey(),
  key: text('key').notNull().unique(),
  count: integer('count').notNull(),
  lastRequest: bigint('last_request', { mode: 'number' }).notNull(),
});

// Spaces

export const space = pgTable('space', {
  id: id(),
  name: text('name').notNull(),
  kind: text('kind', { enum: ['private', 'family', 'group'] }).notNull(),
  createdAt: createdAt(),
});

export const spaceMember = pgTable(
  'space_member',
  {
    spaceId: uuid('space_id')
      .notNull()
      .references(() => space.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => authUser.id),
    role: text('role', { enum: ['owner', 'editor', 'viewer'] }).notNull(),
    createdAt: createdAt(),
  },
  table => [primaryKey({ columns: [table.spaceId, table.userId] }), index().on(table.userId)]
);

/** One-time invite and password reset links. Only a hash of the token is stored. */
export const accessLink = pgTable('access_link', {
  id: id(),
  kind: text('kind', { enum: ['invite', 'reset'] }).notNull(),
  tokenHash: text('token_hash').notNull().unique(),
  /** Empty when created from the server command line. */
  createdBy: text('created_by').references(() => authUser.id),
  /** Invites from admins may create a login. Others only add an existing user to a space. */
  allowsSignup: boolean('allows_signup').notNull().default(false),
  spaceId: uuid('space_id').references(() => space.id, { onDelete: 'cascade' }),
  spaceRole: text('space_role', { enum: ['owner', 'editor', 'viewer'] }),
  /** The named friend this invite is for, who then takes over that name. */
  personId: uuid('person_id').references((): AnyPgColumn => splitPerson.id, { onDelete: 'set null' }),
  /** The person whose password a reset link changes. */
  userId: text('user_id').references(() => authUser.id, { onDelete: 'cascade' }),
  /** Someone with a login who was asked in the app, and answers there. */
  invitedUserId: text('invited_user_id').references(() => authUser.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  usedAt: timestamp('used_at', { withTimezone: true }),
  createdAt: createdAt(),
});

// Ledger. Every transaction is a set of postings that add up to zero.

export const MONEY_KINDS = ['bank', 'cash', 'card', 'investment', 'loan', 'other'] as const;

export const ledgerAccount = pgTable(
  'ledger_account',
  {
    id: id(),
    spaceId: uuid('space_id')
      .notNull()
      .references(() => space.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    /** Money kinds hold real balances. Income and expense are categories. Equity is for opening balances. */
    kind: text('kind', { enum: [...MONEY_KINDS, 'income', 'expense', 'equity'] }).notNull(),
    holder: text('holder'),
    currency: text('currency').notNull().default('INR'),
    /** Rupees for one unit of the currency, times a million, as someone typed it. Empty for rupees. */
    rate: bigint('rate', { mode: 'number' }),
    rateDate: date('rate_date', { mode: 'string' }),
    /** The name a starting category had at first, so it is still recognised after it was renamed. */
    standardName: text('standard_name'),
    /** Which picture a category has, by a name the app knows. Empty for the usual one. */
    icon: text('icon'),
    /** A category that is no longer offered. Its transactions stay. */
    hiddenAt: timestamp('hidden_at', { withTimezone: true }),
    /** The day the opening balance was entered for. Older imported rows are already part of it. */
    balanceDate: date('balance_date', { mode: 'string' })
      .notNull()
      .default(sql`CURRENT_DATE`),
    /** How the columns of this account's statements were matched last time. */
    importMapping: jsonb('import_mapping').$type<{ columns: string[]; mapping: StatementMapping }>(),
    /** Checked against the bank up to here. The database refuses to change what it held then, see 0020. */
    lockedUntil: date('locked_until', { mode: 'string' }),
    lockedBalance: bigint('locked_balance', { mode: 'number' }),
    endings: text('endings').array().notNull().default([]),
    /** The newest balance that a bank message printed, the day it is for, and when the message came. */
    bankBalance: bigint('bank_balance', { mode: 'number' }),
    bankBalanceDate: date('bank_balance_date', { mode: 'string' }),
    bankBalanceAt: timestamp('bank_balance_at', { withTimezone: true }),
    /**
     * Not an account anyone has, but the place in someone's books for what a splitting group owes them. Never listed as an
     * account. Stays set when the group is gone.
     */
    forSplitting: boolean('for_splitting').notNull().default(false),
    createdAt: createdAt(),
  },
  table => [
    unique('ledger_account_space_id').on(table.spaceId, table.id),
    unique().on(table.spaceId, table.kind, table.name),
    check(
      'ledger_account_rate',
      sql`${table.currency} = 'INR' or (${table.rate} > 0 and ${table.rateDate} is not null)`
    ),
  ]
);

/** Daily rates from the European Central Bank, in rupees for one unit, times a million. */
export const exchangeRate = pgTable(
  'exchange_rate',
  {
    currency: text('currency').notNull(),
    date: date('date', { mode: 'string' }).notNull(),
    rate: bigint('rate', { mode: 'number' }).notNull(),
  },
  table => [primaryKey({ columns: [table.currency, table.date] })]
);

export const ledgerTransaction = pgTable(
  'ledger_transaction',
  {
    id: id(),
    spaceId: uuid('space_id')
      .notNull()
      .references(() => space.id, { onDelete: 'cascade' }),
    date: date('date', { mode: 'string' }).notNull(),
    description: text('description').notNull(),
    type: text('type', { enum: ['expense', 'income', 'transfer', 'opening'] }).notNull(),
    addedBy: text('added_by', { enum: ['user', 'ai', 'import', 'message'] }).notNull(),
    createdBy: text('created_by')
      .notNull()
      .references(() => authUser.id),
    /** What the bank wrote, for imported transactions. */
    bankText: text('bank_text'),
    /** Shared by the two halves of money moved between spaces. Empty for everything else. */
    moveId: uuid('move_id'),
    /** The expense that this money came back for. */
    refundOf: uuid('refund_of').references((): AnyPgColumn => ledgerTransaction.id, { onDelete: 'set null' }),
    needsReview: boolean('needs_review').notNull().default(false),
    /** Set when deleted. The rows stay, so the change can be undone and audited. */
    voidedAt: timestamp('voided_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  table => [
    index('ledger_transaction_refund')
      .on(table.refundOf)
      .where(sql`${table.refundOf} is not null`),
    index('ledger_transaction_review')
      .on(table.spaceId)
      .where(sql`${table.needsReview}`),
    unique('ledger_transaction_space_id').on(table.spaceId, table.id),
    // In the order of the transactions list, so a page is read from the index and not sorted from scratch.
    index('ledger_transaction_list')
      .on(table.spaceId, table.date, table.createdAt, table.id)
      .where(sql`${table.voidedAt} is null`),
    index('ledger_transaction_voided')
      .on(table.spaceId)
      .where(sql`${table.voidedAt} is not null`),
    index('ledger_transaction_move').on(table.moveId),
  ]
);

/** What a payment for a loan was. An EMI can also be plain spending. A prepayment always moves money into the loan. */
export const loanPayment = pgTable(
  'loan_payment',
  {
    transactionId: uuid('transaction_id')
      .primaryKey()
      .references(() => ledgerTransaction.id, { onDelete: 'cascade' }),
    /** The loan. */
    accountId: uuid('account_id')
      .notNull()
      .references(() => ledgerAccount.id, { onDelete: 'cascade' }),
    kind: text('kind', { enum: ['emi', 'prepayment'] }).notNull(),
  },
  table => [index().on(table.accountId)]
);

/** People's own marks, such as "Goa trip", next to the one category a transaction has. */
export const tag = pgTable(
  'tag',
  {
    id: id(),
    spaceId: uuid('space_id')
      .notNull()
      .references(() => space.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    createdAt: createdAt(),
  },
  table => [uniqueIndex('tag_name').on(table.spaceId, sql`lower(${table.name})`)]
);

export const transactionTag = pgTable(
  'transaction_tag',
  {
    transactionId: uuid('transaction_id')
      .notNull()
      .references(() => ledgerTransaction.id, { onDelete: 'cascade' }),
    tagId: uuid('tag_id')
      .notNull()
      .references(() => tag.id, { onDelete: 'cascade' }),
  },
  table => [primaryKey({ columns: [table.transactionId, table.tagId] }), index().on(table.tagId)]
);

const bytes = customType<{ data: Buffer }>({ dataType: () => 'bytea' });

/** A small square. Kept apart, so that reading a person never reads their picture too. */
export const profilePicture = pgTable('profile_picture', {
  userId: text('user_id')
    .primaryKey()
    .references(() => authUser.id, { onDelete: 'cascade' }),
  type: text('type', { enum: ['image/jpeg', 'image/png', 'image/webp'] }).notNull(),
  data: bytes('data').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Receipts and invoices. In the database, so that a backup has them and nobody has to look after a folder. */
export const attachment = pgTable(
  'attachment',
  {
    id: id(),
    transactionId: uuid('transaction_id')
      .notNull()
      .references(() => ledgerTransaction.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    type: text('type', { enum: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'] }).notNull(),
    size: integer('size').notNull(),
    data: bytes('data').notNull(),
    createdBy: text('created_by')
      .notNull()
      .references(() => authUser.id),
    createdAt: createdAt(),
  },
  table => [index().on(table.transactionId)]
);

export const posting = pgTable(
  'posting',
  {
    transactionId: uuid('transaction_id').notNull(),
    /** 0 is the account the transaction is listed under. The rest are where the money went or came from. */
    position: smallint('position').notNull(),
    spaceId: uuid('space_id').notNull(),
    accountId: uuid('account_id').notNull(),
    /** Always in paise, so every transaction and every total adds up, whatever currencies are in it. */
    amount: bigint('amount', { mode: 'number' }).notNull(),
    /** The same money in the account's own currency. Empty for accounts in rupees and for categories. */
    foreignAmount: bigint('foreign_amount', { mode: 'number' }),
  },
  table => [
    primaryKey({ columns: [table.transactionId, table.position] }),
    // Both keys carry the space, so the database itself refuses postings that cross spaces.
    foreignKey({
      name: 'posting_transaction',
      columns: [table.spaceId, table.transactionId],
      foreignColumns: [ledgerTransaction.spaceId, ledgerTransaction.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'posting_account',
      columns: [table.spaceId, table.accountId],
      foreignColumns: [ledgerAccount.spaceId, ledgerAccount.id],
    }).onDelete('cascade'),
    // Holds the amounts too, so a balance is added up without reading the rows themselves.
    index('posting_balance').on(table.accountId, table.amount, table.foreignAmount),
    check('posting_not_zero', sql`${table.amount} <> 0`),
    check('posting_same_sign', sql`sign(${table.foreignAmount}) = sign(${table.amount})`),
  ]
);

/** Sorts what comes in by itself: statements and bank messages. */
export const rule = pgTable(
  'rule',
  {
    id: id(),
    spaceId: uuid('space_id')
      .notNull()
      .references(() => space.id, { onDelete: 'cascade' }),
    text: text('text').notNull(),
    categoryId: uuid('category_id').notNull(),
    rename: text('rename'),
    createdAt: createdAt(),
  },
  table => [
    foreignKey({
      name: 'rule_category',
      columns: [table.spaceId, table.categoryId],
      foreignColumns: [ledgerAccount.spaceId, ledgerAccount.id],
    }).onDelete('cascade'),
    index().on(table.spaceId),
  ]
);

/** Phones that may pass on bank messages. They can add transactions and nothing else. */
export const messageKey = pgTable(
  'message_key',
  {
    id: id(),
    userId: text('user_id')
      .notNull()
      .references(() => authUser.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    tokenHash: text('token_hash').notNull().unique(),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  table => [index().on(table.userId)]
);

/** What was read from a bank message. The message itself is never stored, only a fingerprint to notice it again. */
export const bankMessage = pgTable(
  'bank_message',
  {
    id: id(),
    userId: text('user_id')
      .notNull()
      .references(() => authUser.id, { onDelete: 'cascade' }),
    fingerprint: text('fingerprint').notNull(),
    date: date('date', { mode: 'string' }).notNull(),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    payee: text('payee').notNull(),
    ending: text('ending'),
    /** What the message said is left in the account. Empty when it did not. */
    balance: bigint('balance', { mode: 'number' }),
    /** waiting: the account is not known yet. */
    status: text('status', { enum: ['waiting', 'added', 'ignored'] }).notNull(),
    /** Banks announce one payment in both ways. */
    source: text('source', { enum: ['phone', 'gmail'] })
      .notNull()
      .default('phone'),
    /** Fingerprint of the bank's own number for the payment, when it was written. */
    reference: text('reference'),
    /** Why it waits for a yes, although the account may be known. */
    doubt: text('doubt', { enum: ['sender', 'repeat', 'large'] }),
    transactionId: uuid('transaction_id').references(() => ledgerTransaction.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
  },
  table => [unique().on(table.userId, table.fingerprint), index().on(table.transactionId)]
);

/** Read-only access to someone's Gmail, with a Google client of their own. */
export const gmailConnection = pgTable('gmail_connection', {
  id: id(),
  userId: text('user_id')
    .notNull()
    .unique()
    .references(() => authUser.id, { onDelete: 'cascade' }),
  clientId: text('client_id').notNull(),
  /** Encrypted: the client secret and, once Google agreed, the token. */
  data: text('data').notNull(),
  /** Empty until Google agreed. */
  email: text('email'),
  /** Older payments are part of the balances already, so they are never read. */
  startedAt: timestamp('started_at', { withTimezone: true }),
  /** Mail that arrived before was looked at. */
  checkedUntil: timestamp('checked_until', { withTimezone: true }),
  lastSyncAt: timestamp('last_sync_at', { withTimezone: true }),
  /** ended: Google wants a new yes. unreachable: tried again by itself. */
  problem: text('problem', { enum: ['ended', 'unreachable'] }),
  /** Set while one server reads this mailbox, so no other does. */
  busyUntil: timestamp('busy_until', { withTimezone: true }),
  createdAt: createdAt(),
});

/** An investment statement that was found in Gmail. The file stays there, and is only fetched to be opened. */
export const gmailStatement = pgTable(
  'gmail_statement',
  {
    id: id(),
    userId: text('user_id')
      .notNull()
      .references(() => authUser.id, { onDelete: 'cascade' }),
    mailId: text('mail_id').notNull(),
    sender: text('sender').notNull(),
    receivedAt: timestamp('received_at', { withTimezone: true }).notNull(),
    /** found: not opened yet. held: opened, and waits for a yes. */
    status: text('status', { enum: ['found', 'held', 'done', 'ignored'] }).notNull(),
    doubts: jsonb('doubts').$type<StatementDoubt[]>().notNull().default([]),
    createdAt: createdAt(),
  },
  table => [unique().on(table.userId, table.mailId)]
);

/**
 * The original file of a statement, exactly as it was chosen. It says far more than what is imported from it, so it is
 * encrypted, and only whoever sent it can open it, also when the account is shared.
 */
export const statementFile = pgTable(
  'statement_file',
  {
    id: id(),
    ownerId: text('owner_id')
      .notNull()
      .references(() => authUser.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    type: text('type').notNull(),
    size: integer('size').notNull(),
    /** Needs the password of the bank to be opened. */
    isLocked: boolean('is_locked').notNull(),
    /** Recognises the same file when it is sent again. */
    fingerprint: text('fingerprint').notNull(),
    data: bytes('data').notNull(),
    createdAt: createdAt(),
  },
  table => [index().on(table.ownerId, table.fingerprint)]
);

/** One file can be for several accounts, such as a CAS. */
export const statementFileAccount = pgTable(
  'statement_file_account',
  {
    fileId: uuid('file_id')
      .notNull()
      .references(() => statementFile.id, { onDelete: 'cascade' }),
    accountId: uuid('account_id')
      .notNull()
      .references(() => ledgerAccount.id, { onDelete: 'cascade' }),
  },
  table => [primaryKey({ columns: [table.fileId, table.accountId] }), index().on(table.accountId)]
);

/** Passwords of statements, or what helps to remember them. Encrypted, and only for whoever wrote them down. */
export const filePassword = pgTable(
  'file_password',
  {
    id: id(),
    ownerId: text('owner_id')
      .notNull()
      .references(() => authUser.id, { onDelete: 'cascade' }),
    label: text('label').notNull(),
    data: text('data').notNull(),
    savedAt: timestamp('saved_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [index().on(table.ownerId)]
);

export const importBatch = pgTable(
  'import_batch',
  {
    id: id(),
    spaceId: uuid('space_id').notNull(),
    /** Empty when the file held several accounts. */
    accountId: uuid('account_id'),
    fileName: text('file_name').notNull(),
    /** How much each account's opening balance was changed, so undoing can change it back. */
    openingShifts: jsonb('opening_shifts').$type<Record<string, number>>().notNull(),
    /** Whether older rows were kept out of the balances. Later changes to those rows follow the same choice. */
    keepBalance: boolean('keep_balance').notNull().default(true),
    /** Accounts and categories that were made for this file. Undoing removes the ones nothing else uses. */
    madeAccounts: uuid('made_accounts').array().notNull().default([]),
    createdBy: text('created_by')
      .notNull()
      .references(() => authUser.id),
    /** Empty for older imports, and when the file was deleted. */
    fileId: uuid('file_id').references(() => statementFile.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
  },
  table => [
    foreignKey({
      name: 'import_batch_account',
      columns: [table.spaceId, table.accountId],
      foreignColumns: [ledgerAccount.spaceId, ledgerAccount.id],
    }).onDelete('cascade'),
    index().on(table.fileId),
  ]
);

/** One statement line that was dealt with. The key makes it impossible to import the same line twice. */
export const importRow = pgTable(
  'import_row',
  {
    accountId: uuid('account_id')
      .notNull()
      .references(() => ledgerAccount.id, { onDelete: 'cascade' }),
    key: text('key').notNull(),
    batchId: uuid('batch_id')
      .notNull()
      .references(() => importBatch.id, { onDelete: 'cascade' }),
    transactionId: uuid('transaction_id')
      .notNull()
      .references(() => ledgerTransaction.id, { onDelete: 'cascade' }),
    /** False when the line was linked to a transaction that was already there. */
    created: boolean('created').notNull(),
  },
  table => [
    primaryKey({ columns: [table.accountId, table.key] }),
    // Not unique: the same payment has another key when the bank changes its wording.
    index().on(table.accountId, table.transactionId),
    index().on(table.batchId),
  ]
);

export const bill = pgTable(
  'bill',
  {
    id: id(),
    spaceId: uuid('space_id')
      .notNull()
      .references(() => space.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    kind: text('kind', { enum: ['income', 'bill', 'subscription', 'emi', 'insurance', 'sip', 'card'] }).notNull(),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    accountId: uuid('account_id').notNull(),
    /** A spending category, or the account that a SIP or card payment goes to. */
    targetId: uuid('target_id').notNull(),
    frequency: text('frequency', {
      enum: ['once', 'weekly', 'monthly', 'quarterly', 'half_yearly', 'yearly'],
    }).notNull(),
    /** Dates are always counted from here, so a bill on the 31st returns to the 31st after February. */
    startDate: date('start_date', { mode: 'string' }).notNull(),
    /** How many periods after the start the next payment is. */
    step: integer('step').notNull().default(0),
    /** Empty once the bill has ended. */
    nextDue: date('next_due', { mode: 'string' }),
    endDate: date('end_date', { mode: 'string' }),
    remindDaysBefore: smallint('remind_days_before').notNull().default(3),
    responsibleId: text('responsible_id').references(() => authUser.id, { onDelete: 'set null' }),
    /** Set when removed. Its payments stay in the ledger. */
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  table => [
    foreignKey({
      name: 'bill_account',
      columns: [table.spaceId, table.accountId],
      foreignColumns: [ledgerAccount.spaceId, ledgerAccount.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'bill_target',
      columns: [table.spaceId, table.targetId],
      foreignColumns: [ledgerAccount.spaceId, ledgerAccount.id],
    }).onDelete('cascade'),
    index().on(table.spaceId, table.nextDue),
    check('bill_amount_positive', sql`${table.amount} > 0`),
  ]
);

/** One finished payment date of a bill. The key makes it impossible to pay the same date twice. */
export const billEvent = pgTable(
  'bill_event',
  {
    billId: uuid('bill_id')
      .notNull()
      .references(() => bill.id, { onDelete: 'cascade' }),
    dueDate: date('due_date', { mode: 'string' }).notNull(),
    status: text('status', { enum: ['paid', 'skipped'] }).notNull(),
    transactionId: uuid('transaction_id')
      .unique()
      .references(() => ledgerTransaction.id, { onDelete: 'cascade' }),
    /** True when paying created the transaction, so undoing removes it again. */
    createdTransaction: boolean('created_transaction').notNull().default(false),
    createdAt: createdAt(),
  },
  table => [primaryKey({ columns: [table.billId, table.dueDate] })]
);

/** The last reminder each person got about a bill, so the same one is not sent again. */
export const billReminder = pgTable(
  'bill_reminder',
  {
    billId: uuid('bill_id')
      .notNull()
      .references(() => bill.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => authUser.id, { onDelete: 'cascade' }),
    stage: text('stage').notNull(),
  },
  table => [primaryKey({ columns: [table.billId, table.userId] })]
);

// Investments. Units and prices are whole numbers with 4 decimals, like paise for rupees.

/** Public prices, by ISIN. Only ever filled from the official list, never from what someone uploads. */
export const fundPrice = pgTable(
  'fund_price',
  {
    isin: text('isin').notNull(),
    date: date('date', { mode: 'string' }).notNull(),
    price: bigint('price', { mode: 'number' }).notNull(),
  },
  table => [primaryKey({ columns: [table.isin, table.date] }), check('price_positive', sql`${table.price} > 0`)]
);

/** One fund in one folio. It lives in an investment account, whose balance then shows what the holdings are worth. */
export const holding = pgTable(
  'holding',
  {
    id: id(),
    spaceId: uuid('space_id').notNull(),
    accountId: uuid('account_id').notNull(),
    kind: text('kind', { enum: ['fund', 'stock'] })
      .notNull()
      .default('fund'),
    /** Empty text for a stock whose ISIN is not known. */
    isin: text('isin').notNull(),
    name: text('name').notNull(),
    /** Only for stocks. */
    symbol: text('symbol'),
    /** Recognises the folio in the next statement. The number itself is not stored. */
    folioHash: text('folio_hash').notNull(),
    folioEnd: text('folio_end').notNull(),
    statementTo: date('statement_to', { mode: 'string' }).notNull(),
    statementPrice: bigint('statement_price', { mode: 'number' }),
    statementPriceDate: date('statement_price_date', { mode: 'string' }),
    /** Cost as printed on the last statement, for holdings without a complete history. */
    statementCost: bigint('statement_cost', { mode: 'number' }),
    /** Only for stocks: how many shares that cost was for. With any other number it no longer counts. */
    statementUnits: bigint('statement_units', { mode: 'number' }),
    /** A price someone typed in. */
    typedPrice: bigint('typed_price', { mode: 'number' }),
    typedPriceDate: date('typed_price_date', { mode: 'string' }),
    createdAt: createdAt(),
  },
  table => [
    foreignKey({
      name: 'holding_account',
      columns: [table.spaceId, table.accountId],
      foreignColumns: [ledgerAccount.spaceId, ledgerAccount.id],
    }).onDelete('cascade'),
    unique().on(table.accountId, table.isin, table.folioHash),
  ]
);

export const holdingImport = pgTable(
  'holding_import',
  {
    id: id(),
    spaceId: uuid('space_id').notNull(),
    accountId: uuid('account_id').notNull(),
    kind: text('kind', { enum: ['fund', 'stock'] })
      .notNull()
      .default('fund'),
    periodTo: date('period_to', { mode: 'string' }).notNull(),
    /** What the import replaced, so undoing can put it back. */
    before: jsonb('before').$type<HoldingBefore[]>().notNull(),
    createdBy: text('created_by')
      .notNull()
      .references(() => authUser.id),
    /** Empty for older imports, and when the file was deleted. */
    fileId: uuid('file_id').references(() => statementFile.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
  },
  table => [
    foreignKey({
      name: 'holding_import_account',
      columns: [table.spaceId, table.accountId],
      foreignColumns: [ledgerAccount.spaceId, ledgerAccount.id],
    }).onDelete('cascade'),
    index().on(table.fileId),
  ]
);

export const holdingEntry = pgTable(
  'holding_entry',
  {
    id: id(),
    holdingId: uuid('holding_id')
      .notNull()
      .references(() => holding.id, { onDelete: 'cascade' }),
    /** Empty for what was added by hand on its own. */
    importId: uuid('import_id').references(() => holdingImport.id, { onDelete: 'cascade' }),
    /** Identifies a line of a statement, so overlapping statements do not add it twice. */
    key: text('key').notNull(),
    /** Order within the statement, for several lines on one day. */
    position: integer('position').notNull(),
    date: date('date', { mode: 'string' }).notNull(),
    type: text('type', {
      enum: [
        'opening',
        'buy',
        'sip',
        'switch_in',
        'reinvest',
        'bonus',
        'split',
        'sell',
        'switch_out',
        'reversal',
        'payout',
        'charge',
      ],
    }).notNull(),
    text: text('text').notNull(),
    amount: bigint('amount', { mode: 'number' }),
    units: bigint('units', { mode: 'number' }),
    price: bigint('price', { mode: 'number' }),
    /** Only for a split or bonus of a stock, see core/stocks.ts. */
    ratioFrom: integer('ratio_from'),
    ratioTo: integer('ratio_to'),
  },
  table => [unique().on(table.holdingId, table.key), index().on(table.importId)]
);

/**
 * A broker someone reads their shares from, into one investment account. It belongs to that person alone, also when the
 * account is a family's. `data` holds the key and secret, only ever encrypted. Tokens for a day are never stored.
 */
export const brokerConnection = pgTable(
  'broker_connection',
  {
    id: uuid('id').primaryKey(),
    ownerId: text('owner_id')
      .notNull()
      .references(() => authUser.id, { onDelete: 'cascade' }),
    accountId: uuid('account_id')
      .notNull()
      .references(() => ledgerAccount.id, { onDelete: 'cascade' }),
    broker: text('broker', { enum: ['zerodha', 'upstox', 'groww', 'indmoney'] }).notNull(),
    /** Empty where nothing is saved, because the person brings a token each time. */
    data: text('data'),
    lastReadAt: timestamp('last_read_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  table => [unique().on(table.ownerId, table.accountId), index().on(table.accountId)]
);

/** A deposit, provident fund, pension or gold. It has an investment account of its own, so money can be moved into it. */
export const asset = pgTable('asset', {
  accountId: uuid('account_id')
    .primaryKey()
    .references(() => ledgerAccount.id, { onDelete: 'cascade' }),
  kind: text('kind', { enum: ASSET_KIND_NAMES }).notNull(),
  /** Bank, insurer or lender. */
  provider: text('provider'),
  /** Yearly interest in hundredths of a percent. */
  rate: integer('rate'),
  /** The EMI of a loan, or what goes into a recurring deposit each month. */
  monthly: bigint('monthly', { mode: 'number' }),
  maturesOn: date('matures_on', { mode: 'string' }),
  maturityValue: bigint('maturity_value', { mode: 'number' }),
  closedOn: date('closed_on', { mode: 'string' }),
  /** The transfer that closing it made, so undoing can take it back. */
  closingId: uuid('closing_id').references(() => ledgerTransaction.id),
  createdAt: createdAt(),
});

/** What someone typed that it was worth on a day. */
export const assetValue = pgTable(
  'asset_value',
  {
    accountId: uuid('account_id')
      .notNull()
      .references(() => asset.accountId, { onDelete: 'cascade' }),
    date: date('date', { mode: 'string' }).notNull(),
    value: bigint('value', { mode: 'number' }).notNull(),
    /** Everything put in until this day. Empty when not known. */
    invested: bigint('invested', { mode: 'number' }),
  },
  table => [
    primaryKey({ columns: [table.accountId, table.date] }),
    check('asset_value_not_negative', sql`${table.value} >= 0 and ${table.invested} >= 0`),
  ]
);

/** Something to save for. A family goal belongs to the whole space. */
export const goal = pgTable(
  'goal',
  {
    id: id(),
    spaceId: uuid('space_id')
      .notNull()
      .references(() => space.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    target: bigint('target', { mode: 'number' }).notNull(),
    targetDate: date('target_date', { mode: 'string' }),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  table => [unique('goal_space_id').on(table.spaceId, table.id), check('goal_target', sql`${table.target} > 0`)]
);

/** An account whose whole balance is for one goal. */
export const goalAccount = pgTable(
  'goal_account',
  {
    accountId: uuid('account_id').primaryKey(),
    spaceId: uuid('space_id').notNull(),
    goalId: uuid('goal_id').notNull(),
  },
  table => [
    // Both keys carry the space, so a goal can never count an account of another space.
    foreignKey({
      name: 'goal_account_account',
      columns: [table.spaceId, table.accountId],
      foreignColumns: [ledgerAccount.spaceId, ledgerAccount.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'goal_account_goal',
      columns: [table.spaceId, table.goalId],
      foreignColumns: [goal.spaceId, goal.id],
    }).onDelete('cascade'),
  ]
);

/** Money put aside for a goal by hand. Below zero when it was taken out again. */
export const goalEntry = pgTable(
  'goal_entry',
  {
    id: id(),
    goalId: uuid('goal_id')
      .notNull()
      .references(() => goal.id, { onDelete: 'cascade' }),
    date: date('date', { mode: 'string' }).notNull(),
    /** A name, not a login, because family members do not need one. */
    person: text('person').notNull(),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    createdBy: text('created_by')
      .notNull()
      .references(() => authUser.id),
    createdAt: createdAt(),
  },
  table => [index().on(table.goalId), check('goal_entry_not_zero', sql`${table.amount} <> 0`)]
);

// Splitting

/** Someone who shares expenses in a group or family. Friends are only a name until they claim it with an invite. */
export const splitPerson = pgTable(
  'split_person',
  {
    id: id(),
    spaceId: uuid('space_id')
      .notNull()
      .references(() => space.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    /** Stays when they leave, so they get their place back when they return. */
    userId: text('user_id').references(() => authUser.id),
    createdAt: createdAt(),
  },
  table => [
    unique('split_person_space_id').on(table.spaceId, table.id),
    unique('split_person_user').on(table.spaceId, table.userId),
  ]
);

/** A shared expense, or a payment between two people that settles one. */
export const splitEntry = pgTable(
  'split_entry',
  {
    id: id(),
    spaceId: uuid('space_id').notNull(),
    kind: text('kind', { enum: ['expense', 'payment'] }).notNull(),
    date: date('date', { mode: 'string' }).notNull(),
    description: text('description').notNull(),
    category: text('category').notNull(),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    paidById: uuid('paid_by_id').notNull(),
    createdBy: text('created_by')
      .notNull()
      .references(() => authUser.id),
    voidedAt: timestamp('voided_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  table => [
    foreignKey({ name: 'split_entry_space', columns: [table.spaceId], foreignColumns: [space.id] }).onDelete('cascade'),
    // Carries the space, so nobody from another group can be the payer.
    foreignKey({
      name: 'split_entry_payer',
      columns: [table.spaceId, table.paidById],
      foreignColumns: [splitPerson.spaceId, splitPerson.id],
    }).onDelete('cascade'),
    index().on(table.spaceId, table.date),
    check('split_entry_amount', sql`${table.amount} > 0`),
  ]
);

/** Who an entry was for. The parts of one entry add up to its amount. */
export const splitShare = pgTable(
  'split_share',
  {
    entryId: uuid('entry_id')
      .notNull()
      .references(() => splitEntry.id, { onDelete: 'cascade' }),
    personId: uuid('person_id')
      .notNull()
      .references(() => splitPerson.id, { onDelete: 'cascade' }),
    amount: bigint('amount', { mode: 'number' }).notNull(),
  },
  table => [
    primaryKey({ columns: [table.entryId, table.personId] }),
    index().on(table.personId),
    check('split_share_amount', sql`${table.amount} > 0`),
  ]
);

/** The account in someone's private space that shows where they stand in a group. */
export const splitAccount = pgTable(
  'split_account',
  {
    spaceId: uuid('space_id')
      .notNull()
      .references(() => space.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => authUser.id),
    accountId: uuid('account_id')
      .notNull()
      .references(() => ledgerAccount.id, { onDelete: 'cascade' }),
  },
  table => [primaryKey({ columns: [table.spaceId, table.userId] })]
);

/** Which transaction in someone's own books belongs to a shared entry. */
export const splitLink = pgTable(
  'split_link',
  {
    id: id(),
    entryId: uuid('entry_id')
      .notNull()
      .references(() => splitEntry.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => authUser.id),
    /** share: their part of the cost. money: what they really paid or received. */
    part: text('part', { enum: ['share', 'money'] }).notNull(),
    /** Empty when the person said it is already in their books. */
    transactionId: uuid('transaction_id').references(() => ledgerTransaction.id, { onDelete: 'cascade' }),
    /** The transaction was the person's own expense before it was split. It turns back into one afterwards. */
    adopted: boolean('adopted').notNull().default(false),
  },
  table => [unique().on(table.entryId, table.userId, table.part), index().on(table.transactionId)]
);

/** One AI assistant's access. The token itself is never stored. */
export const aiConnection = pgTable(
  'ai_connection',
  {
    id: id(),
    userId: text('user_id')
      .notNull()
      .references(() => authUser.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    tokenHash: text('token_hash').notNull().unique(),
    access: text('access', { enum: ['read', 'propose', 'mixed'] }).notNull(),
    spaceIds: uuid('space_ids').array().notNull(),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
    /** Set when disconnected. The row stays, so past requests keep their origin. */
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  table => [index().on(table.userId)]
);

/** Lets another program read, and maybe write down, what its person sees in the chosen spaces. */
export const apiKey = pgTable(
  'api_key',
  {
    id: id(),
    userId: text('user_id')
      .notNull()
      .references(() => authUser.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    tokenHash: text('token_hash').notNull().unique(),
    access: text('access', { enum: ['read', 'write'] }).notNull(),
    spaceIds: uuid('space_ids').array().notNull(),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  table => [index().on(table.userId)]
);

/** Every change an AI assistant made or asked for. */
export const aiRequest = pgTable(
  'ai_request',
  {
    id: id(),
    connectionId: uuid('connection_id')
      .notNull()
      .references(() => aiConnection.id, { onDelete: 'cascade' }),
    spaceId: uuid('space_id')
      .notNull()
      .references(() => space.id, { onDelete: 'cascade' }),
    action: jsonb('action').$type<AiAction>().notNull(),
    /** What was there before a change, to notice other changes in between and to undo. */
    before: jsonb('before').$type<Record<string, unknown>>(),
    title: text('title').notNull(),
    changes: jsonb('changes').$type<AiChange[]>().notNull(),
    note: text('note'),
    reason: text('reason'),
    status: text('status', { enum: ['pending', 'done', 'approved', 'rejected', 'undone'] }).notNull(),
    /** Transactions or bills this created. */
    resultIds: uuid('result_ids').array().notNull().default([]),
    decidedBy: text('decided_by').references(() => authUser.id, { onDelete: 'set null' }),
    decidedAt: timestamp('decided_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  table => [index().on(table.spaceId, table.status, table.createdAt), index().on(table.connectionId, table.createdAt)]
);

/** Emails waiting to be sent. Removed once delivered. */
export const emailOutbox = pgTable('email_outbox', {
  id: id(),
  to: text('to_address').notNull(),
  subject: text('subject').notNull(),
  text: text('text').notNull(),
  attempts: smallint('attempts').notNull().default(0),
  sendAfter: timestamp('send_after', { withTimezone: true }).notNull().defaultNow(),
  createdAt: createdAt(),
});

/** Who did what. The database refuses to change or delete rows. Never store amounts or secrets in `detail`. */
export const auditLog = pgTable(
  'audit_log',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
    /** No foreign keys here: the record outlives the person and the space. */
    userId: text('user_id'),
    via: text('via', { enum: ['app', 'ai', 'api', 'cli'] }).notNull(),
    spaceId: uuid('space_id'),
    action: text('action').notNull(),
    subjectId: text('subject_id'),
    detail: jsonb('detail').$type<Record<string, string>>(),
  },
  table => [index().on(table.spaceId, table.at), index().on(table.subjectId), index().on(table.userId, table.at)]
);

/**
 * What a line of the audit log was about, with the old and new values. Kept apart because it holds amounts: it goes when
 * its space goes, while the log stays. Otherwise the database refuses to change or delete it too.
 */
export const historyDetail = pgTable(
  'history_detail',
  {
    auditId: bigint('audit_id', { mode: 'number' })
      .primaryKey()
      .references(() => auditLog.id),
    spaceId: uuid('space_id')
      .notNull()
      .references(() => space.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    changes: jsonb('changes').$type<Change[]>().notNull().default([]),
  },
  table => [index().on(table.spaceId)]
);

// People who know each other, without sharing a space

/** Always two rows, one for each side. */
export const connection = pgTable(
  'connection',
  {
    userId: text('user_id')
      .notNull()
      .references(() => authUser.id, { onDelete: 'cascade' }),
    friendId: text('friend_id')
      .notNull()
      .references(() => authUser.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
  },
  table => [primaryKey({ columns: [table.userId, table.friendId] })]
);

/** Kept by email, so it gives no hint whether that person has a login. */
export const connectionRequest = pgTable(
  'connection_request',
  {
    id: id(),
    fromId: text('from_id')
      .notNull()
      .references(() => authUser.id, { onDelete: 'cascade' }),
    email: text('email').notNull(),
    createdAt: createdAt(),
  },
  table => [unique().on(table.fromId, table.email), index().on(table.email)]
);

// Bank details and cards

/** Belongs to one person, also when it is about a family account. `data` is only ever stored encrypted. */
export const vaultItem = pgTable(
  'vault_item',
  {
    id: uuid('id').primaryKey(),
    ownerId: text('owner_id')
      .notNull()
      .references(() => authUser.id, { onDelete: 'cascade' }),
    kind: text('kind', { enum: ['account', 'card'] }).notNull(),
    label: text('label').notNull(),
    cardType: text('card_type', { enum: ['debit', 'credit', 'prepaid'] }),
    accountId: uuid('account_id').references(() => ledgerAccount.id, { onDelete: 'set null' }),
    data: text('data').notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  table => [index().on(table.ownerId)]
);

/** Who else may reveal an item. Who did is in the audit log, where nobody can remove it. */
export const vaultShare = pgTable(
  'vault_share',
  {
    itemId: uuid('item_id')
      .notNull()
      .references(() => vaultItem.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => authUser.id, { onDelete: 'cascade' }),
    /** Empty when it does not end on its own. */
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  table => [primaryKey({ columns: [table.itemId, table.userId] }), index().on(table.userId)]
);

// What the family finds when something happens to someone

/** One person's letter to those they trust. `data` is only ever stored encrypted. */
export const handoverPlan = pgTable('handover_plan', {
  ownerId: text('owner_id')
    .primaryKey()
    .references(() => authUser.id, { onDelete: 'cascade' }),
  data: text('data').notNull(),
  /** Whether the others also see what everything is worth. */
  showAmounts: boolean('show_amounts').notNull().default(true),
  /** When the person last said that all of it is still right. */
  checkedAt: timestamp('checked_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Nominee, papers and contacts for one account, or for something that is not in the app. `data` is encrypted. */
export const handoverNote = pgTable(
  'handover_note',
  {
    id: uuid('id').primaryKey(),
    ownerId: text('owner_id')
      .notNull()
      .references(() => authUser.id, { onDelete: 'cascade' }),
    accountId: uuid('account_id').references(() => ledgerAccount.id, { onDelete: 'cascade' }),
    data: text('data').notNull(),
    updatedAt: updatedAt(),
  },
  table => [unique().on(table.ownerId, table.accountId)]
);

/** Who may ask to read it. It opens when the owner agrees, or stays silent for `waitDays` in spite of every warning. */
export const handoverTrustee = pgTable(
  'handover_trustee',
  {
    ownerId: text('owner_id')
      .notNull()
      .references(() => authUser.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => authUser.id, { onDelete: 'cascade' }),
    waitDays: integer('wait_days').notNull(),
    askedAt: timestamp('asked_at', { withTimezone: true }),
    opensAt: timestamp('opens_at', { withTimezone: true }),
    remindedAt: timestamp('reminded_at', { withTimezone: true }),
    /** The last warning. Nothing opens before it was sent, also when the server was off for weeks. */
    finalWarningAt: timestamp('final_warning_at', { withTimezone: true }),
    openedAt: timestamp('opened_at', { withTimezone: true }),
    refusedAt: timestamp('refused_at', { withTimezone: true }),
    /** When the owner was last told that it was read. */
    readNoticeAt: timestamp('read_notice_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  table => [
    primaryKey({ columns: [table.ownerId, table.userId] }),
    index().on(table.userId),
    check('handover_trustee_wait', sql`${table.waitDays} between 7 and 180`),
  ]
);

// Comparing what the bank did with what it should have done

/** Yearly interest of a savings account in hundredths of a percent, typed by a person. */
export const savingsRate = pgTable('savings_rate', {
  accountId: uuid('account_id')
    .primaryKey()
    .references(() => ledgerAccount.id, { onDelete: 'cascade' }),
  rate: integer('rate').notNull(),
});

/** A finding someone has dealt with. The key names the transactions or days it is about. */
export const bankCheckDone = pgTable(
  'bank_check_done',
  {
    spaceId: uuid('space_id')
      .notNull()
      .references(() => space.id, { onDelete: 'cascade' }),
    key: text('key').notNull(),
    userId: text('user_id').references(() => authUser.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
  },
  table => [primaryKey({ columns: [table.spaceId, table.key] })]
);

/** What a space wants to spend at most each month. Without a category it covers everything. */
export const budget = pgTable(
  'budget',
  {
    id: id(),
    spaceId: uuid('space_id')
      .notNull()
      .references(() => space.id, { onDelete: 'cascade' }),
    categoryId: uuid('category_id'),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    /** First day from which what is left over moves on to the next month. Empty when each month starts afresh. */
    carryFrom: date('carry_from', { mode: 'string' }),
    /** What had been left over before that day, from when the budget was a different amount. */
    carriedBefore: bigint('carried_before', { mode: 'number' }).notNull().default(0),
    createdAt: createdAt(),
  },
  table => [
    // Carries the space, so a budget can never watch a category of another space.
    foreignKey({
      name: 'budget_category',
      columns: [table.spaceId, table.categoryId],
      foreignColumns: [ledgerAccount.spaceId, ledgerAccount.id],
    }).onDelete('cascade'),
    unique().on(table.spaceId, table.categoryId),
    check('budget_amount', sql`${table.amount} > 0`),
  ]
);

// Server upkeep

/** Small server-wide choices made in the app. Never secrets: the backup key is not stored anywhere. */
export const serverSetting = pgTable('server_setting', {
  key: text('key').primaryKey(),
  value: jsonb('value').notNull(),
  updatedAt: updatedAt(),
});

/** Only flags an admin has changed. The rest use the default from core/features.ts. */
export const featureFlag = pgTable('feature_flag', {
  key: text('key').primaryKey(),
  enabled: boolean('enabled').notNull(),
  updatedAt: updatedAt(),
});

export const notification = pgTable(
  'notification',
  {
    id: id(),
    userId: text('user_id')
      .notNull()
      .references(() => authUser.id, { onDelete: 'cascade' }),
    category: text('category', { enum: ['security', 'people', 'backup', 'bills', 'approvals', 'updates'] }).notNull(),
    title: text('title').notNull(),
    body: text('body'),
    link: text('link'),
    /** Stops the same thing from being reported twice to the same person. */
    onceKey: text('once_key'),
    readAt: timestamp('read_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  table => [index().on(table.userId, table.createdAt), unique().on(table.userId, table.onceKey)]
);

/** A browser that wants notifications. Tied to one login, so logging out on that device ends them. */
export const pushDevice = pgTable(
  'push_device',
  {
    id: id(),
    userId: text('user_id')
      .notNull()
      .references(() => authUser.id, { onDelete: 'cascade' }),
    sessionId: text('session_id')
      .notNull()
      .unique()
      .references(() => authSession.id, { onDelete: 'cascade' }),
    endpoint: text('endpoint').notNull().unique(),
    /** The browser's own keys. Messages are encrypted for them. */
    p256dh: text('p256dh').notNull(),
    auth: text('auth').notNull(),
    createdAt: createdAt(),
  },
  table => [index().on(table.userId)]
);

export const pushOutbox = pgTable(
  'push_outbox',
  {
    id: id(),
    notificationId: uuid('notification_id')
      .notNull()
      .references(() => notification.id, { onDelete: 'cascade' }),
    deviceId: uuid('device_id')
      .notNull()
      .references(() => pushDevice.id, { onDelete: 'cascade' }),
    attempts: smallint('attempts').notNull().default(0),
    sendAfter: timestamp('send_after', { withTimezone: true }).notNull().defaultNow(),
    createdAt: createdAt(),
  },
  table => [index().on(table.notificationId), index().on(table.deviceId)]
);

/** A page of charts that a person put together. Only they see it, and it holds questions, never amounts. */
export const dashboard = pgTable(
  'dashboard',
  {
    id: id(),
    userId: text('user_id')
      .notNull()
      .references(() => authUser.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    settings: jsonb('settings').$type<Omit<DashboardInput, 'name' | 'cards'>>().notNull(),
    cards: jsonb('cards').$type<DashboardCard[]>().notNull(),
    version: integer('version').notNull().default(1),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  table => [index().on(table.userId)]
);

/** The last run of each background job. */
export const jobStatus = pgTable('job_status', {
  name: text('name').primaryKey(),
  lastRunAt: timestamp('last_run_at', { withTimezone: true }).notNull(),
  problem: text('problem'),
});

export const backupRun = pgTable(
  'backup_run',
  {
    id: id(),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    /** Empty while running. */
    succeeded: boolean('succeeded'),
    fileName: text('file_name').notNull(),
    sizeBytes: bigint('size_bytes', { mode: 'number' }),
    /** What went wrong, in words that are safe to show and to email. */
    problem: text('problem'),
  },
  table => [index().on(table.startedAt)]
);

/** What a credit card gives back. The rates are typed in by people, because every bank changes its own. */
/** What a bank says about a credit card, also for one without rewards. */
export const cardTerms = pgTable(
  'card_terms',
  {
    accountId: uuid('account_id')
      .primaryKey()
      .references(() => ledgerAccount.id, { onDelete: 'cascade' }),
    /** Day the bill is made. Rewards start again after it. */
    statementDay: smallint('statement_day'),
    annualFee: bigint('annual_fee', { mode: 'number' }).notNull().default(0),
    /** Only its day and month count. */
    feeDate: date('fee_date', { mode: 'string' }),
    skipsUnrewarded: boolean('skips_unrewarded').notNull().default(true),
    createdAt: createdAt(),
  },
  table => [check('card_terms_fee', sql`${table.annualFee} >= 0`)]
);

/** What the bank gives once enough was paid with the card. */
export const cardGoal = pgTable(
  'card_goal',
  {
    id: id(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => cardTerms.accountId, { onDelete: 'cascade' }),
    position: smallint('position').notNull(),
    kind: text('kind', { enum: ['fee', 'lounge', 'bonus', 'other'] }).notNull(),
    label: text('label').notNull(),
    spend: bigint('spend', { mode: 'number' }).notNull(),
    period: text('period', { enum: ['month', 'quarter', 'year'] }).notNull(),
    worth: bigint('worth', { mode: 'number' }),
  },
  table => [index().on(table.accountId), check('card_goal_spend', sql`${table.spend} > 0`)]
);

export const rewardPlan = pgTable(
  'reward_plan',
  {
    accountId: uuid('account_id')
      .primaryKey()
      .references(() => ledgerAccount.id, { onDelete: 'cascade' }),
    kind: text('kind', { enum: ['cashback', 'points'] }).notNull(),
    /** Paise or points for every `per` paise spent. */
    earn: integer('earn').notNull(),
    per: bigint('per', { mode: 'number' }).notNull(),
    cap: bigint('cap', { mode: 'number' }),
    /** In hundredths of a paisa. */
    pointValue: integer('point_value'),
    validMonths: smallint('valid_months'),
    createdAt: createdAt(),
  },
  table => [check('reward_plan_rate', sql`${table.earn} >= 0 and ${table.per} > 0`)]
);

export const rewardRule = pgTable(
  'reward_rule',
  {
    id: id(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => rewardPlan.accountId, { onDelete: 'cascade' }),
    position: smallint('position').notNull(),
    label: text('label').notNull(),
    texts: text('texts').array().notNull().default([]),
    earn: integer('earn').notNull(),
    per: bigint('per', { mode: 'number' }).notNull(),
    cap: bigint('cap', { mode: 'number' }),
    baseAfterCap: boolean('base_after_cap').notNull().default(false),
  },
  table => [index().on(table.accountId), check('reward_rule_rate', sql`${table.earn} >= 0 and ${table.per} > 0`)]
);

export const rewardRuleCategory = pgTable(
  'reward_rule_category',
  {
    ruleId: uuid('rule_id')
      .notNull()
      .references(() => rewardRule.id, { onDelete: 'cascade' }),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => ledgerAccount.id, { onDelete: 'cascade' }),
  },
  table => [primaryKey({ columns: [table.ruleId, table.categoryId] }), index().on(table.categoryId)]
);

/** What the bank really gave, and points that were used. */
export const rewardEntry = pgTable(
  'reward_entry',
  {
    id: id(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => rewardPlan.accountId, { onDelete: 'cascade' }),
    date: date('date', { mode: 'string' }).notNull(),
    kind: text('kind', { enum: ['received', 'used'] }).notNull(),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    cycle: date('cycle', { mode: 'string' }),
    expiresOn: date('expires_on', { mode: 'string' }),
    createdAt: createdAt(),
  },
  table => [index().on(table.accountId), check('reward_entry_amount', sql`${table.amount} >= 0`)]
);
