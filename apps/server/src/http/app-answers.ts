import type {
  Account,
  AccountHolds,
  AccountKind,
  AddedBy,
  ApiError,
  BillKind,
  Budget,
  Category,
  DueItem,
  EntryPart,
  EntryType,
  FeatureKey,
  ForeignAmount,
  HomeKey,
  HomeProof,
  LoanPaymentKind,
  Me,
  NetWorth,
  NetWorthGroup,
  NetWorthPoint,
  NotificationCategory,
  Page,
  ReminderSettings,
  RewardKind,
  ServerRole,
  ServerStatus,
  Space,
  SpaceKind,
  SpaceRole,
  Tag,
  TodaySummary,
  Transaction,
  TransactionType,
  UsualSpending,
} from '@richebutler/contract';
import { z } from 'zod';
import type { listCategories } from '@/core/ledger';

// What the routes of the app answer, for the description in app-spec.ts. The server never runs answers through these.

/** One flat shape, however a type was put together, so two of them can be compared. */
type Plain<T> = T extends (infer Item)[] ? Plain<Item>[] : T extends object ? { [Key in keyof T]: Plain<T[Key]> } : T;
type Same<A, B> = (<T>() => T extends Plain<A> ? 1 : 2) extends <T>() => T extends Plain<B> ? 1 : 2 ? true : false;

/** Names of the parts in the description. Generated clients use them for their classes, so do not change one. */
export const answerNames = z.registry<{ id: string }>();

/** Gives a schema its name. Does not compile when it differs from the type in any way, in either direction. */
const named =
  <T>() =>
  <S extends z.ZodType>(
    id: string,
    schema: S & (Same<z.output<S>, T> extends true ? unknown : 'This differs from the type.')
  ): S => {
    answerNames.add(schema, { id });
    return schema;
  };

const text = z.string();
const flag = z.boolean();
const count = z.number().int();
const paise = z.number().int().describe('Whole paise, so 12550 is ₹125.50.');
const minor = z.number().int().describe('Whole units of the smallest coin of the currency, see `decimals`.');
const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .describe('Calendar day as YYYY-MM-DD, without a time or timezone.');

export const apiError = named<ApiError>()(
  'ApiError',
  z.object({ message: text.describe('What went wrong, in English. Answers of `/api/auth` are worded for developers.') })
);

export const serverStatus = named<ServerStatus>()(
  'ServerStatus',
  z.object({
    needsSetup: flag.describe('Nobody has a login yet. The first one is created in the browser.'),
    emailReady: flag.describe('The server can send email, such as a link for someone who forgot their password.'),
  })
);

export const homeKey = named<HomeKey>()(
  'HomeKey',
  z.object({ key: text.describe('Keep it as safe as the login. It is not the login, and opens nothing.') })
);
export const homeProof = named<HomeProof>()(
  'HomeProof',
  z.object({
    origin: text.describe('Send this as `Origin` with every change, also when the request goes to another address.'),
    proof: text.describe('HMAC-SHA256 of the nonce, a line break and `origin`, made with the key, as base64url.'),
  })
);

/** The login library also sends the person and a token. The app needs neither: the cookie is the login. */
export const signInAnswer = named<{ twoFactorRedirect?: boolean }>()(
  'SignInAnswer',
  z.object({
    twoFactorRedirect: flag.optional().describe('True when a code is needed too. Until then, nobody is signed in.'),
  })
);

const serverRole = named<ServerRole>()('ServerRole', z.enum(['admin', 'member']));
const spaceRole = named<SpaceRole>()('SpaceRole', z.enum(['owner', 'editor', 'viewer']));
const spaceKind = named<SpaceKind>()('SpaceKind', z.enum(['private', 'family', 'group']));
const space = named<Space>()('Space', z.object({ id: text, name: text, kind: spaceKind, role: spaceRole }));

const notificationCategory = named<NotificationCategory>()(
  'NotificationCategory',
  z.enum(['security', 'people', 'backup', 'bills', 'approvals', 'updates'])
);
const reminderSettings = named<ReminderSettings>()(
  'ReminderSettings',
  z.object({
    timezone: text,
    hour: count.describe('Hour of the day for the daily summary, 0 to 23.'),
    email: flag,
    showAmounts: flag.describe('Whether emails may contain amounts.'),
  })
);
const featureKey = z.enum([
  'family_spaces',
  'ai',
  'bills',
  'investments',
  'fund_prices',
  'goals',
  'splitting',
  'budgets',
  'vault',
  'exchange_rates',
  'update_check',
  'messages',
  'gmail',
  'reports',
  'rewards',
  'handover',
  'checks',
  'api',
] satisfies FeatureKey[]);

export const me = named<Me>()(
  'Me',
  z.object({
    version: text.describe('Of the app that runs on the server.'),
    id: text,
    name: text,
    email: text,
    role: serverRole,
    mustChangePassword: flag.describe(
      'Still has the password an admin made. Every other route refuses until they choose their own in the browser.'
    ),
    twoFactor: flag.describe('Logging in also needs a code from an authenticator app.'),
    spaces: z.array(space),
    features: z.record(featureKey, flag).describe('Which parts of the app are on, by their key.'),
    muted: z.array(notificationCategory).describe('Kinds of notifications this person turned off.'),
    reminders: reminderSettings,
    country: text.nullable().describe('Two letters, such as IN. Empty until someone chooses.'),
    currency: text.describe('Totals are also shown in it.'),
  })
);

const foreignShape = {
  currency: text.describe('Three letters, such as USD.'),
  decimals: count.describe('How many decimals `amount` stands for: 2 for most, none for yen, 3 for Kuwaiti dinar.'),
  amount: minor,
};
const foreignAmount = named<ForeignAmount>()('ForeignAmount', z.object(foreignShape));
const foreignBalance = named<NonNullable<Account['foreign']>>()(
  'ForeignBalance',
  z.object({
    ...foreignShape,
    rate: count.describe('Rupees for one unit, times a million. ₹92.9 for a dollar is 92900000.'),
    rateDate: day,
    byHand: flag.describe('Whether someone typed the rate.'),
  })
);

const accountKind = named<AccountKind>()(
  'AccountKind',
  z.enum(['bank', 'cash', 'card', 'investment', 'loan', 'other'])
);
const accountHolds = named<AccountHolds>()(
  'AccountHolds',
  z.enum([
    'fund',
    'stock',
    'fd',
    'rd',
    'bonds',
    'ppf',
    'epf',
    'nps',
    'property',
    'gold',
    'vehicle',
    'insurance',
    'crypto',
    'foreign',
    'lent',
    'other',
    'home_loan',
    'car_loan',
    'personal_loan',
    'education_loan',
    'gold_loan',
    'other_loan',
    'split',
  ])
);
const account = named<Account>()(
  'Account',
  z.object({
    id: text,
    spaceId: text,
    spaceName: text,
    name: text,
    kind: accountKind,
    holder: text.nullable(),
    balance: paise,
    foreign: foreignBalance.nullable().describe('For an account in another currency. `balance` is worked out from it.'),
    holds: accountHolds.nullable().describe('What an investment account is used for. Empty for a plain balance.'),
    canEdit: flag.describe('Whether you may add transactions to it.'),
    lockedUntil: day.nullable().describe('Checked against the bank up to this day. Nothing before can change.'),
    endings: z.array(text).describe('Last digits by which bank messages name it.'),
  })
);
export const accounts = z.array(account);

const categoryKind = named<Category['kind']>()('CategoryKind', z.enum(['expense', 'income']));
const category = named<Category>()(
  'Category',
  z.object({
    id: text,
    kind: categoryKind,
    name: text,
    hidden: flag.describe('No longer offered for new transactions. Older ones keep it.'),
    icon: text.nullable().describe('Name of the picture someone chose.'),
    standardName: text.nullable().describe('What a starting category was called at first.'),
    isFallback: flag.describe('Everything that fits nowhere else ends up here.'),
  })
);
export const categories = z.array(category);
const tag = named<Tag>()(
  'Tag',
  z.object({ id: text, spaceId: text, name: text, count: count.describe('Transactions that have it.') })
);
export const tags = z.array(tag);
export const categoryNames = named<Awaited<ReturnType<typeof listCategories>>>()(
  'CategoryNames',
  z.object({ expense: z.array(text), income: z.array(text) })
);

const entryType = named<EntryType>()('EntryType', z.enum(['expense', 'income', 'transfer']));
const transactionType = named<TransactionType>()(
  'TransactionType',
  z
    .enum([...entryType.options, 'opening'])
    .describe('opening: what an account started with. It cannot be changed here.')
);
const addedBy = named<AddedBy>()('AddedBy', z.enum(['user', 'ai', 'import', 'message']));
const entryPart = named<EntryPart>()('EntryPart', z.object({ category: text, amount: paise }));
const rewardKind = named<RewardKind>()('RewardKind', z.enum(['cashback', 'points']));
const loanPaymentKind = named<LoanPaymentKind>()('LoanPaymentKind', z.enum(['emi', 'prepayment']));

const transaction = named<Transaction>()(
  'Transaction',
  z.object({
    id: text,
    spaceId: text,
    date: day,
    description: text,
    type: transactionType,
    category: text.describe('Category name, or the receiving account for a transfer.'),
    account: text,
    accountId: text,
    targetId: text.describe('The category or receiving account.'),
    amount: paise.describe(
      'Whole paise, so 12550 is ₹125.50. Negative for money out, positive for money in. Transfers show the amount moved.'
    ),
    foreign: foreignAmount.nullable().describe('The same amount as the account has it, when that is not in rupees.'),
    received: foreignAmount
      .nullable()
      .describe('What arrived, when a transfer reached an account that is not in rupees.'),
    addedBy,
    addedByName: text,
    bankText: text.nullable().describe('What the bank wrote, for imported transactions.'),
    canEdit: flag,
    acrossSpaces: flag.describe('One half of money moved between two spaces. It cannot be edited.'),
    split: named<NonNullable<Transaction['split']>>()('TransactionSplit', z.object({ groupId: text, name: text }))
      .nullable()
      .describe('The group it is split in.'),
    family: text.nullable().describe('The family it was paid for with your own money.'),
    parts: z.array(entryPart).nullable().describe('Set when it is divided over several categories.'),
    people: z.array(text).describe('Everyone who sees it or has a share in it, the person asking first.'),
    reward: named<NonNullable<Transaction['reward']>>()(
      'TransactionReward',
      z.object({ kind: rewardKind, amount: count.describe('Paise, or points.'), worth: paise })
    )
      .nullable()
      .optional()
      .describe('What the card gave for it.'),
    loanPayment: named<NonNullable<Transaction['loanPayment']>>()(
      'TransactionLoanPayment',
      z.object({ accountId: text, kind: loanPaymentKind.nullable() })
    )
      .nullable()
      .describe('The loan it paid. The kind is empty until someone says what it was.'),
    refundOf: named<NonNullable<Transaction['refundOf']>>()(
      'RefundedExpense',
      z.object({ id: text, description: text, date: day, amount: paise })
    )
      .nullable()
      .describe('The expense this money came back for.'),
    refunded: paise.describe('Whole paise that came back for this expense so far.'),
    needsReview: flag.describe('Added by a machine that was not sure. Waits for a look.'),
    tags: z.array(text),
    files: count.describe('How many files are kept with it.'),
  })
);
export const transactionPage = named<Page<Transaction>>()(
  'TransactionPage',
  z.object({
    rows: z.array(transaction),
    total: count.describe('Transactions on all pages together.'),
    page: count.describe('Counted from 1.'),
    pageCount: count,
  })
);
export const created = named<{ id: string }>()('CreatedTransaction', z.object({ id: text }));

const billKind = named<BillKind>()(
  'BillKind',
  z.enum(['income', 'bill', 'subscription', 'emi', 'insurance', 'sip', 'card'])
);
const dueItem = named<DueItem>()(
  'DueItem',
  z.object({
    billId: text,
    spaceId: text,
    name: text,
    kind: billKind,
    amount: paise,
    dueDate: day,
    account: text,
    shortBy: paise.describe('Whole paise the paying account falls short. Zero when covered or not known.'),
    isNext: flag.describe('Only the oldest open payment of a bill can be marked as paid.'),
    canEdit: flag,
  })
);
export const todaySummary = named<TodaySummary>()(
  'TodaySummary',
  z.object({
    income: paise,
    spent: paise,
    saved: paise.describe('Whole paise moved into investments, so no longer free to spend.'),
    stillDue: paise.describe('Whole paise of bills, EMIs and SIPs not paid yet, up to the end of the month.'),
    left: paise,
    dues: z.array(dueItem).describe('Late payments and those of the next 7 days, soonest first.'),
    netWorth: paise,
    accountCount: count,
    recent: z.array(transaction),
  })
);

const budget = named<Budget>()(
  'Budget',
  z.object({
    id: text,
    spaceId: text,
    spaceName: text,
    isShared: flag.describe('In a family, where it counts what everyone spends.'),
    canEdit: flag,
    category: text.nullable().describe('Empty for everything in the space.'),
    amount: paise,
    spent: paise,
    carry: flag.describe('What is left over, or was spent too much, moves on to the next month.'),
    carried: paise.describe('Whole paise that came over from the months before. Negative when too much was spent.'),
  })
);
export const budgets = z.array(budget);
const usualSpending = named<UsualSpending>()(
  'UsualSpending',
  z.object({ category: text, amount: paise.describe('Whole paise a month, over the last three full months.') })
);
export const usualSpendings = z.array(usualSpending);

const netWorthKey = named<NetWorthGroup['key']>()(
  'NetWorthKey',
  z.enum([
    'cash',
    'funds',
    'stocks',
    'fixed',
    'retirement',
    'property',
    'gold',
    'vehicles',
    'lent',
    'other',
    'loans',
    'cards',
    'friends',
    'overdrawn',
  ])
);
const netWorthItem = named<NetWorthGroup['items'][number]>()(
  'NetWorthItem',
  z.object({
    accountId: text,
    groupId: text.nullable().describe('For what is open with a splitting group, which is no account.'),
    name: text,
    holder: text.nullable(),
    spaceName: text,
    kind: accountKind,
    holds: accountHolds.nullable(),
    value: paise.describe('Whole paise. Always above zero, also for what is owed.'),
  })
);
const netWorthGroup = named<NetWorthGroup>()(
  'NetWorthGroup',
  z.object({ key: netWorthKey, total: paise, items: z.array(netWorthItem) })
);
export const netWorth = named<NetWorth>()(
  'NetWorth',
  z.object({
    owned: z.array(netWorthGroup),
    owed: z.array(netWorthGroup),
    totalOwned: paise,
    totalOwed: paise,
    net: paise,
  })
);
const netWorthPoint = named<NetWorthPoint>()('NetWorthPoint', z.object({ date: day, owned: paise, owed: paise }));
export const netWorthPoints = z.array(netWorthPoint);
