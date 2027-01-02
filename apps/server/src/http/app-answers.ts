import type {
  PersonPicture,
  AiConnection,
  AiRequest,
  ApiKey,
  Change,
  HistoryItem,
  NewAiConnection,
  NewApiKey,
  Notification,
  MessageKey,
  NewMessageKey,
  Rule,
  BrokerConnection,
  BrokerHolding,
  BrokerReading,
  GmailConnection,
  MailedStatement,
  StatementDoubt,
  WalletAccount,
  WalletCategory,
  WalletCheck,
  WalletFile,
  CasPreview,
  CasScheme,
  DematItem,
  DematPreview,
  DematStatement,
  PastHoldingImport,
  TradePreview,
  FileReader,
  ImportBatch,
  ImportPreview,
  ImportResult,
  ImportRow,
  ImportTarget,
  ReadResult,
  ReadRow,
  Attachment,
  FilePassword,
  StatementFile,
  WaitingMessage,
  BankCheck,
  BankFinding,
  CardData,
  Dashboard,
  DashboardCard,
  DashboardName,
  SavingsCheck,
  SpendingReport,
  ConnectionRequest,
  Handover,
  HandoverContent,
  HandoverFrom,
  HandoverItem,
  HandoverTrustee,
  Invitation,
  LinkInfo,
  CreatedLink,
  Debt,
  Friend,
  FriendEntry,
  MoneyMatch,
  SharedEntry,
  SplitGroup,
  SplitGroupDetail,
  SplitPerson,
  Account,
  AccountHolds,
  AccountKind,
  AddedBy,
  ApiError,
  Asset,
  AssetKind,
  AssetValue,
  Bill,
  BillKind,
  Budget,
  CalendarDay,
  CalendarMonth,
  CardGoal,
  CardGoalKind,
  CardOverview,
  CardSpent,
  CardTerms,
  CardType,
  Category,
  Contact,
  Currency,
  DueItem,
  EntryPart,
  EntryType,
  ExpectedItem,
  FeatureKey,
  ForeignAmount,
  Frequency,
  Goal,
  GoalEntry,
  Holding,
  InvestmentCategory,
  HoldingEntry,
  HoldingEntryType,
  HoldingKind,
  LoanItem,
  LoanPayment,
  HomeKey,
  HomeProof,
  LoanPaymentKind,
  LoansPage,
  LoanStep,
  Me,
  Member,
  Milestone,
  NetWorth,
  NetWorthGroup,
  NetWorthPoint,
  NotificationCategory,
  Page,
  Portfolio,
  PrepaymentAnswer,
  PurchaseCheck,
  Reconciliation,
  ReminderSettings,
  RewardCard,
  RewardCycle,
  RewardEntry,
  RewardKind,
  RewardOffer,
  RewardPlan,
  RewardRule,
  ServerRole,
  ServerStatus,
  Space,
  SpaceKind,
  SpaceRole,
  Tag,
  TaxEstimate,
  TodaySummary,
  Transaction,
  TransactionType,
  UsualSpending,
  VaultAccess,
  VaultFields,
  VaultItem,
  VaultShare,
} from '@richebutler/contract';
import { z } from 'zod';
import * as boards from '@/core/dashboard-input';
import type { StatementReading } from '@/core/gmail';
import type { listCategories } from '@/core/ledger';
import { apiKeyInput, changesQuery, connectionInput, importInput, mutedInput, tradesImportInput } from '@/http/input';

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
export const space = named<Space>()('Space', z.object({ id: text, name: text, kind: spaceKind, role: spaceRole }));

const notificationCategory = named<NotificationCategory>()('NotificationCategory', mutedInput.shape.muted.element);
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
  'brokers',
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
const rate = count.describe('Rupees for one unit, times a million. ₹92.9 for a dollar is 92900000.');
const foreignBalance = named<NonNullable<Account['foreign']>>()(
  'ForeignBalance',
  z.object({
    ...foreignShape,
    rate,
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
export const added = named<{ id: string }>()('Added', z.object({ id: text }));
const currency = named<Currency>()(
  'Currency',
  z.object({
    code: text,
    decimals: count,
    daily: named<NonNullable<Currency['daily']>>()('DailyRate', z.object({ rate, date: day }))
      .nullable()
      .describe('The newest daily rate. Empty when daily rates are off or do not cover it.'),
  })
);
export const currencies = z.array(currency);
export const reconciliation = named<Reconciliation>()(
  'Reconciliation',
  z.object({ date: day, balance: minor.describe('In the smallest coin of the account, at the end of that day.') })
);
const contact = named<Contact>()(
  'Contact',
  z.object({
    id: text,
    name: text,
    email: text,
    connected: flag.describe('Without it, they only share a space or group.'),
  })
);
export const contacts = z.array(contact);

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

const member = named<Member>()('Member', z.object({ userId: text, name: text, email: text, role: spaceRole }));
export const members = z.array(member);

const frequency = named<Frequency>()(
  'Frequency',
  z.enum(['once', 'weekly', 'monthly', 'quarterly', 'half_yearly', 'yearly'])
);
const bill = named<Bill>()(
  'Bill',
  z.object({
    id: text,
    spaceId: text,
    spaceName: text,
    name: text,
    kind: billKind,
    amount: paise.describe('Whole paise that are usually paid. The real amount is entered when paying.'),
    accountId: text,
    account: text,
    target: text.describe('Category of the spending, or the account a SIP or card payment goes to.'),
    targetId: text,
    frequency,
    nextDue: day.nullable().describe('The oldest payment that is not done yet. Empty once the bill has ended.'),
    endDate: day.nullable(),
    remindDaysBefore: count,
    responsibleId: text.nullable().describe('Who gets the reminders. Empty means every owner of the space.'),
    responsible: text.nullable(),
    canEdit: flag,
    last: named<NonNullable<Bill['last']>>()(
      'LastPayment',
      z.object({
        dueDate: day,
        status: named<NonNullable<Bill['last']>['status']>()('PaymentStatus', z.enum(['paid', 'skipped'])),
      })
    )
      .nullable()
      .describe('The last payment or skip, which can be undone.'),
  })
);
export const bills = z.array(bill);
const billMatch = named<Pick<Transaction, 'id' | 'date' | 'description' | 'amount'>>()(
  'BillMatch',
  z.object({ id: text, date: day, description: text, amount: paise })
);
export const billMatches = z.array(billMatch);

const expectedItem = named<ExpectedItem>()(
  'ExpectedItem',
  z.object({
    date: day,
    spaceId: text,
    name: text,
    kind: named<ExpectedItem['kind']>()('ExpectedKind', z.enum([...billKind.options, 'deposit'])),
    amount: paise.describe('Whole paise. Above zero for money that comes in.'),
    account: text.nullable(),
    billId: text.nullable(),
    isLate: flag.describe('Was due before today. Counted today.'),
    isCounted: flag.describe('A deposit that matures is only shown, because it is not known where the money goes.'),
  })
);
const dayBalance = named<CalendarMonth['ahead'][number]>()('DayBalance', z.object({ date: day, balance: paise }));
export const calendar = named<CalendarMonth>()(
  'CalendarMonth',
  z.object({
    month: text,
    days: z.array(
      named<CalendarDay>()(
        'CalendarDay',
        z.object({
          date: day,
          spent: paise.describe('Whole paise, up to today. Negative when more came back than went out.'),
          received: paise,
          balance: paise.nullable().describe('Whole paise at the end of the day, from today on.'),
        })
      )
    ),
    items: z.array(expectedItem),
    ahead: z.array(dayBalance).describe('Every day from today to the end of the look ahead.'),
    everyday: paise.describe('Usual spending a day that no bill covers, in whole paise. Zero when it was left out.'),
    lowest: dayBalance.nullable(),
    short: z
      .array(
        named<CalendarMonth['short'][number]>()(
          'ShortAccount',
          z.object({ accountId: text, name: text, date: day, by: paise, because: text.nullable() })
        )
      )
      .describe('Accounts that would go below zero.'),
  })
);
const milestone = named<Milestone>()(
  'Milestone',
  z.object({
    kind: named<Milestone['kind']>()(
      'MilestoneKind',
      z.enum(['home', 'vehicle', 'loan', 'prepayment', 'goal', 'worth', 'card_fee', 'lounge', 'card_goal'])
    ),
    date: day,
    name: text.describe('Of the home, loan, goal or card. Empty for net worth.'),
    detail: text.optional().describe('What the card gives.'),
    amount: paise.nullable(),
  })
);
export const milestones = z.array(milestone);
export const purchaseCheck = named<PurchaseCheck>()(
  'PurchaseCheck',
  z.object({
    account: text,
    fits: flag.describe('Whether the account stays above zero. False too when it runs dry anyway.'),
    before: dayBalance,
    after: dayBalance,
    fitsFrom: day.nullable().describe('The first day on which it would fit. Empty when it fits now, or not at all.'),
    until: day.describe('Last day that was looked at.'),
  })
);

const goal = named<Goal>()(
  'Goal',
  z.object({
    id: text,
    spaceId: text,
    spaceName: text,
    canEdit: flag,
    name: text,
    target: paise,
    targetDate: day.nullable(),
    saved: paise.describe('Whole paise: balances of its accounts, plus what was put aside by hand.'),
    monthly: paise
      .nullable()
      .describe('Whole paise to put aside each month. Empty without a date, when it has passed, or when done.'),
    shares: z
      .array(named<Goal['shares'][number]>()('GoalShare', z.object({ person: text, amount: paise })))
      .describe('Who put in how much. Adds up to `saved`.'),
    accounts: z.array(
      named<Goal['accounts'][number]>()('GoalAccount', z.object({ id: text, name: text, balance: paise }))
    ),
    finished: flag,
  })
);
export const goals = z.array(goal);
const goalEntry = named<GoalEntry>()(
  'GoalEntry',
  z.object({
    id: text,
    date: day,
    person: text,
    amount: paise.describe('Whole paise. Below zero when it was taken out again.'),
  })
);
export const goalEntries = z.array(goalEntry);

const hundredths = z.number().int().describe('In hundredths of a percent, so 850 is 8.5%.');
const units = z.number().int().describe('In ten-thousandths, so 105000 is 10.5.');
const unitPrice = z.number().int().describe('Rupees in ten-thousandths, so 1505000 is ₹150.50.');

const assetKind = named<AssetKind>()(
  'AssetKind',
  z.enum([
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
  ])
);
const yearlyReturn = z.number().nullable().describe('In percent a year (XIRR). Empty when it is not known.');
const asset = named<Asset>()(
  'Asset',
  z.object({
    accountId: text.describe('It has an account of its own.'),
    spaceId: text,
    spaceName: text,
    name: text,
    holder: text.nullable(),
    canEdit: flag,
    kind: assetKind,
    value: paise.describe('The last typed value, with what moved since. Below zero for a loan.'),
    valueDate: day,
    moved: paise.describe('Moved in after the last typed value, less what was taken out.'),
    invested: paise.nullable(),
    gain: paise.nullable(),
    yearlyReturn,
    maturesOn: day.nullable(),
    maturityValue: paise.nullable(),
    closedOn: day.nullable(),
    provider: text.nullable().describe('Bank, insurer or lender.'),
    rate: hundredths.nullable(),
    monthly: paise.nullable().describe('The EMI of a loan, or what goes into a recurring deposit each month.'),
    monthsLeft: count.nullable(),
  })
);
export const assets = z.array(asset);
export const createdAsset = named<{ accountId: string }>()('CreatedAsset', z.object({ accountId: text }));
const assetValue = named<AssetValue>()('AssetValue', z.object({ date: day, value: paise, invested: paise.nullable() }));
export const assetValues = z.array(assetValue);

const holdingKind = named<HoldingKind>()('HoldingKind', z.enum(['fund', 'stock']));
const broker = named<BrokerConnection['broker']>()('Broker', z.enum(['zerodha', 'upstox', 'groww', 'indmoney']));
const holding = named<Holding>()(
  'Holding',
  z.object({
    id: text,
    kind: holdingKind,
    canEdit: flag,
    spaceId: text,
    spaceName: text,
    accountId: text,
    account: text,
    holder: text.nullable(),
    name: text,
    provider: text.nullable().describe('The fund house. Empty for stocks, and when it is not known.'),
    broker: broker.nullable().describe('The broker this person connected for the account.'),
    isin: text.describe('An empty text when it is not known.'),
    folio: text.describe('Last digits only. An empty text for stocks.'),
    units,
    price: unitPrice,
    priceDate: day,
    value: paise,
    invested: paise.nullable().describe('What is still held has cost this. Empty when the history is not complete.'),
    gain: paise.nullable(),
    yearlyReturn,
    statementTo: day,
  })
);
export const portfolio = named<Portfolio>()(
  'Portfolio',
  z.object({
    holdings: z.array(holding),
    categories: z
      .array(
        named<InvestmentCategory>()(
          'InvestmentCategory',
          z.object({
            kind: accountHolds.describe('Never a loan or a split.'),
            count: z.number().int().describe('How many are held now.'),
            value: paise,
            invested: paise.nullable().describe('Empty when the cost of at least one is not known.'),
            gain: paise.nullable(),
            yearlyReturn,
          })
        )
      )
      .describe('The largest first.'),
    value: paise.describe('Everything, with what is typed in by hand.'),
    invested: paise.nullable(),
    gain: paise.nullable(),
    yearlyReturn,
    dailyPrices: flag.describe('Whether prices of funds are updated between statements.'),
  })
);
const holdingEntryType = named<HoldingEntryType>()(
  'HoldingEntryType',
  z.enum([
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
  ])
);
const holdingEntry = named<HoldingEntry>()(
  'HoldingEntry',
  z.object({
    id: text,
    date: day,
    type: holdingEntryType,
    text,
    amount: paise.nullable(),
    units: units.nullable(),
    price: unitPrice.nullable(),
    byHand: flag.describe('Added by hand, so it can be removed on its own.'),
  })
);
export const holdingEntries = z.array(holdingEntry);
const taxPart = named<TaxEstimate['short']>()('TaxPart', z.object({ units, cost: paise, value: paise, gain: paise }));
export const taxEstimate = named<TaxEstimate>()(
  'TaxEstimate',
  z.object({
    short: taxPart,
    long: taxPart,
    shortRate: hundredths,
    longRate: hundredths,
    exempt: paise.describe('Long-term gain that is free of tax.'),
    tax: paise,
    left: paise.describe('What stays after tax.'),
    next: named<NonNullable<TaxEstimate['next']>>()(
      'TaxWait',
      z.object({ date: day, units, gain: paise, saves: paise })
    ).nullable(),
  })
);

const loanPlan = named<NonNullable<LoanItem['plan']>>()('LoanPlan', z.object({ months: count, interest: paise }));
const loanItem = named<LoanItem>()(
  'LoanItem',
  z.object({
    accountId: text,
    name: text,
    spaceId: text,
    kind: assetKind,
    provider: text.nullable(),
    owed: paise,
    valueDate: day,
    rate: hundredths.nullable(),
    emi: paise.nullable(),
    plan: loanPlan.nullable().describe('Empty when the rate or EMI is missing, or does not cover the interest.'),
    endsOn: day.nullable(),
    start: named<LoanItem['start']>()('LoanStart', z.object({ amount: paise, date: day })),
  })
);
export const loansPage = named<LoansPage>()(
  'LoansPage',
  z.object({
    loans: z.array(loanItem).describe('The dearest first.'),
    spare: z
      .array(
        named<LoansPage['spare'][number]>()(
          'SpareMoney',
          z.object({ accountId: text, account: text, spaceId: text, amount: paise })
        )
      )
      .describe('What could be paid now without an account running dry.'),
  })
);
const loanStep = named<LoanStep>()('LoanStep', z.object({ date: day, interest: paise, principal: paise, left: paise }));
export const loanSteps = z.array(loanStep);
const loanPayment = named<LoanPayment>()(
  'LoanPayment',
  z.object({
    id: text,
    date: day,
    description: text,
    amount: paise,
    kind: loanPaymentKind.nullable(),
    canEdit: flag,
  })
);
export const loanPayments = z.array(loanPayment);
export const prepaymentAnswer = named<PrepaymentAnswer>()(
  'PrepaymentAnswer',
  z.object({
    result: named<PrepaymentAnswer['result']>()(
      'PrepaymentResult',
      z.object({
        now: loanPlan,
        then: loanPlan,
        emi: paise,
        fee: paise,
        saved: paise.describe('Interest saved, less the fee.'),
        monthsSaved: count,
      })
    ),
    later: z
      .array(
        named<PrepaymentAnswer['later'][number]>()('LaterPrepayment', z.object({ afterMonths: count, saved: paise }))
      )
      .describe('The same payment made now or later, to see what waiting costs.'),
  })
);

const moment = text.describe('A moment, as an ISO date and time in UTC.');
const vaultShare = named<VaultShare>()(
  'VaultShare',
  z.object({ userId: text, name: text, expiresAt: moment.nullable().describe('Empty when it does not end by itself.') })
);
const vaultItem = named<VaultItem>()(
  'VaultItem',
  z.object({
    id: text,
    kind: named<VaultItem['kind']>()('VaultKind', z.enum(['account', 'card'])),
    label: text,
    cardType: named<CardType>()('CardType', z.enum(['debit', 'credit', 'prepaid'])).nullable(),
    accountId: text.nullable(),
    isMine: flag,
    ownerName: text,
    ending: text.nullable().describe('The last four digits.'),
    network: text.nullable(),
    ifsc: text.nullable(),
    branch: text.nullable(),
    shares: z.array(vaultShare).describe('Only for what is your own.'),
    problem: text.nullable().describe('Why it cannot be read, such as after the secret of the server changed.'),
  })
);
export const vault = z.array(vaultItem);
export const vaultFields = named<VaultFields>()(
  'VaultFields',
  z.object({
    accountNumber: text.optional(),
    ifsc: text.optional(),
    branch: text.optional(),
    customerId: text.optional(),
    upiId: text.optional(),
    phone: text.optional(),
    nominee: text.optional(),
    number: text.optional(),
    expiry: text.optional(),
    holderName: text.optional(),
    note: text.optional(),
  })
);
const vaultAccessEntry = named<VaultAccess>()(
  'VaultAccess',
  z.object({
    at: moment,
    who: text,
    isMe: flag,
    what: named<VaultAccess['what']>()('VaultAction', z.enum(['add', 'change', 'reveal', 'share', 'unshare'])),
    person: text.nullable().describe('Whom it was shared with.'),
  })
);
export const vaultAccess = z.array(vaultAccessEntry);

// What a card gives back. Cashback counts in paise, points as whole points.
const reward = count.describe('Paise for cashback, or points.');
const rewardRate = { earn: reward, per: paise.describe('For how much spent.') };
const rewardRule = named<RewardRule>()(
  'RewardRule',
  z.object({
    ...rewardRate,
    label: text,
    categories: z.array(text),
    texts: z.array(text).describe('It counts for payments that contain one of these too.'),
    cap: reward.nullable().describe('The most it gives in one statement.'),
    baseAfterCap: flag.describe('Whether payments above the cap still earn what every other payment does.'),
  })
);
const rewardPlan = named<RewardPlan>()(
  'RewardPlan',
  z.object({
    ...rewardRate,
    kind: rewardKind,
    statementDay: count.nullable().describe('Day the statement is made. Empty for the last day of the month.'),
    cap: reward.nullable().describe('The most the whole card gives in one statement.'),
    pointValue: count.nullable().describe('What a point is worth, in hundredths of a paisa. Empty for cashback.'),
    validMonths: count.nullable().describe('How long points are valid. Empty when they do not expire.'),
    rules: z.array(rewardRule),
  })
);
const rewardCycle = named<RewardCycle>()(
  'RewardCycle',
  z.object({
    from: day,
    to: day,
    spent: paise,
    earned: reward,
    worth: paise,
    lost: reward.describe('What the caps took away.'),
    received: reward.nullable().describe('What the bank really gave. Empty when nobody entered it.'),
    parts: z.array(
      named<RewardCycle['parts'][number]>()(
        'RewardPart',
        z.object({ label: text, spent: paise, earned: reward, cap: reward.nullable() })
      )
    ),
  })
);
export const rewardCycles = z.array(rewardCycle);
type Points = NonNullable<RewardCard['points']>;
const rewardCard = named<RewardCard>()(
  'RewardCard',
  z.object({
    accountId: text,
    account: text,
    spaceId: text,
    spaceName: text,
    canEdit: flag,
    plan: rewardPlan.nullable().describe('Empty until someone enters the rates.'),
    now: rewardCycle.nullable(),
    last: rewardCycle.nullable().describe('The statement before, to compare with what the bank gave.'),
    points: named<Points>()(
      'PointsBalance',
      z.object({
        balance: count,
        worth: paise,
        next: named<NonNullable<Points['next']>>()('ExpiringPoints', z.object({ amount: count, on: day }))
          .nullable()
          .describe('Those that expire first.'),
      })
    ).nullable(),
  })
);
export const rewardCards = z.array(rewardCard);
const rewardOffer = named<RewardOffer>()(
  'RewardOffer',
  z.object({
    accountId: text,
    account: text,
    kind: rewardKind,
    earned: reward,
    worth: paise,
    label: text.describe('Which rate decides.'),
    left: reward.nullable().describe('What can still be earned in this statement. Empty without a cap.'),
  })
);
export const rewardOffers = z.array(rewardOffer);
const rewardEntry = named<RewardEntry>()(
  'RewardEntry',
  z.object({
    id: text,
    date: day,
    kind: named<RewardEntry['kind']>()('RewardEntryKind', z.enum(['received', 'used'])),
    amount: reward,
    cycle: day.nullable().describe('Last day of the statement it is for.'),
    expiresOn: day.nullable(),
  })
);
export const rewardEntries = z.array(rewardEntry);

const spentIn = { from: day, to: day, spent: paise };
const cardSpent = named<CardSpent>()('CardSpent', z.object(spentIn));
const cardGoal = {
  kind: named<CardGoalKind>()('CardGoalKind', z.enum(['fee', 'lounge', 'bonus', 'other'])),
  label: text.describe('Can be empty for the fee.'),
  spend: paise,
  period: named<CardGoal['period']>()('CardGoalPeriod', z.enum(['month', 'quarter', 'year'])),
  worth: paise.nullable(),
};
export const cardOverview = named<CardOverview>()(
  'CardOverview',
  z.object({
    terms: named<CardTerms>()(
      'CardTerms',
      z.object({
        statementDay: count.nullable().describe('Day the bill is made. Empty for the last day of the month.'),
        annualFee: paise,
        feeDate: day.nullable().describe('A day on which the fee was charged. Empty when it is not known.'),
        skipsUnrewarded: flag.describe('Whether payments that earn nothing are left out of the goals.'),
        goals: z.array(named<CardGoal>()('CardGoal', z.object(cardGoal))),
      })
    ),
    statement: cardSpent,
    billed: named<CardOverview['billed']>()(
      'CardBill',
      z.object({ on: day, amount: paise, open: paise.describe('What is not paid yet.') })
    ),
    month: cardSpent,
    quarter: cardSpent,
    year: cardSpent,
    financialYear: cardSpent,
    goals: z.array(
      named<CardOverview['goals'][number]>()(
        'CardGoalProgress',
        z.object({ ...cardGoal, ...spentIn, left: paise, isReached: flag })
      )
    ),
    value: named<CardOverview['value']>()(
      'CardValue',
      z.object({
        earned: paise.nullable().describe('Worth of all rewards. Empty without rates.'),
        goals: paise,
        fee: paise,
        isFeeWaived: flag,
        net: paise,
      })
    ),
  })
);

// Splitting with friends. Every balance is seen from the person who asks.
const friendGroup = named<Friend['groups'][number]>()(
  'FriendGroup',
  z.object({ id: text, name: text, balance: paise })
);
const friend = named<Friend>()(
  'Friend',
  z.object({
    key: text.describe('Names the friend in other requests.'),
    name: text,
    userId: text.nullable().describe('Empty for someone without a login.'),
    balance: paise.describe('What they owe. Below zero, what is owed to them.'),
    groups: z.array(friendGroup),
  })
);
export const friends = z.array(friend);
const groupKind = named<SplitGroup['kind']>()('GroupKind', z.enum(['group', 'family']));
const splitGroup = named<SplitGroup>()(
  'SplitGroup',
  z.object({
    id: text,
    name: text,
    kind: groupKind,
    role: spaceRole,
    people: count,
    balance: paise.describe('What others owe. Below zero, what is owed to them.'),
  })
);
export const splitGroups = z.array(splitGroup);
export const splitGroupDetail = named<SplitGroupDetail>()(
  'SplitGroupDetail',
  z.object({
    id: text,
    name: text,
    kind: groupKind,
    role: spaceRole,
    canEdit: flag,
    me: text.nullable().describe('The own entry in `people`.'),
    people: z.array(
      named<SplitPerson>()(
        'SplitPerson',
        z.object({
          id: text,
          name: text,
          userId: text.nullable().describe('Set once they have a login, also after they left.'),
          isMember: flag.describe('False for a friend without a login, and for someone who left.'),
          invited: flag.describe('Was asked to join, and has not answered yet.'),
          balance: paise,
        })
      )
    ),
    debts: z
      .array(named<Debt>()('Debt', z.object({ from: text, to: text, amount: paise })))
      .describe('The fewest payments that settle the group, between ids of `people`.'),
  })
);
const sharedKind = named<SharedEntry['kind']>()('SharedEntryKind', z.enum(['expense', 'payment']));
const sharedEntry = named<SharedEntry>()(
  'SharedEntry',
  z.object({
    id: text,
    kind: sharedKind,
    date: day,
    description: text,
    category: text,
    amount: paise,
    paidById: text,
    shares: z.array(
      named<SharedEntry['shares'][number]>()('SharedEntryShare', z.object({ personId: text, amount: paise }))
    ),
    addedBy: text,
    money: named<SharedEntry['money']>()('OwnMoneyState', z.enum(['none', 'todo', 'done'])).describe(
      'Whether it is said which own account the money left or reached. `none` when no own money moved.'
    ),
  })
);
const friendEntry = named<FriendEntry>()(
  'FriendEntry',
  z.object({
    id: text,
    kind: sharedKind,
    date: day,
    description: text,
    category: text,
    amount: paise,
    paidByMe: flag,
    effect: paise.describe('What they owe more because of it. Below zero, what is owed to them more.'),
    group: named<FriendEntry['group']>()('SharedGroup', z.object({ id: text, name: text })),
  })
);
const pageOf = <T extends z.ZodType>(row: T) =>
  z.object({ rows: z.array(row), total: count, page: count, pageCount: count });
export const sharedEntries = named<Page<SharedEntry>>()('SharedEntryPage', pageOf(sharedEntry));
export const friendEntries = named<Page<FriendEntry>>()('FriendEntryPage', pageOf(friendEntry));
const moneyMatch = named<MoneyMatch>()(
  'MoneyMatch',
  z.object({ id: text, date: day, description: text, account: text, amount: paise })
);
export const moneyMatches = z.array(moneyMatch);
export const createdLink = named<CreatedLink>()(
  'CreatedLink',
  z.object({
    url: text,
    expiresAt: moment,
    emailed: flag.optional().describe('Whether it was sent by email. Missing when that was not asked for.'),
  })
);

export const invitations = z.array(
  named<Invitation>()(
    'Invitation',
    z.object({ id: text, spaceName: text, kind: groupKind, role: spaceRole, invitedBy: text })
  )
);
export const linkInfo = named<LinkInfo>()(
  'LinkInfo',
  z.object({
    kind: named<LinkInfo['kind']>()('LinkKind', z.enum(['invite', 'reset'])),
    spaceName: text.nullable().describe('Empty when it only lets someone new make a login.'),
    allowsSignup: flag.describe('Without it, only someone who has a login here can use it.'),
  })
);
export const connectionRequests = z.array(
  named<ConnectionRequest>()(
    'ConnectionRequest',
    z.object({
      id: text,
      isMine: flag.describe('This person asked. Otherwise it waits for their answer.'),
      name: text.nullable().describe('Who asks. Empty for own requests, because nobody learns who has a login here.'),
      email: text,
    })
  )
);

const handoverItem = named<HandoverItem>()(
  'HandoverItem',
  z.object({
    noteId: text.nullable(),
    accountId: text.nullable().describe('Empty for something that is not in the app, such as a locker.'),
    name: text,
    kind: accountKind.nullable(),
    assetKind: assetKind.nullable(),
    holder: text.nullable(),
    spaceName: text.nullable().describe('Set for an account in a family space.'),
    amount: paise.nullable().describe('Below zero for what is owed. Empty when it is not shown.'),
    provider: text.nullable(),
    maturesOn: day.nullable(),
    parts: z
      .array(named<HandoverItem['parts'][number]>()('HandoverPart', z.object({ name: text, amount: paise.nullable() })))
      .describe('Funds and stocks in it.'),
    fields: named<HandoverItem['fields']>()(
      'HandoverFields',
      z.object({
        nominee: text.optional(),
        papers: text.optional(),
        contact: text.optional(),
        note: text.optional(),
      })
    ),
    nominee: text.nullable().describe('From the note, or else from the saved bank details.'),
    needsNominee: flag,
    bank: named<NonNullable<HandoverItem['bank']>>()(
      'HandoverBank',
      z.object({
        accountNumber: text.optional(),
        ifsc: text.optional(),
        branch: text.optional(),
        customerId: text.optional(),
        phone: text.optional(),
      })
    )
      .nullable()
      .describe('Only when it is read, and only what was saved.'),
  })
);
const handoverState = named<HandoverTrustee['state']>()('HandoverState', z.enum(['idle', 'waiting', 'open']));
export const handover = named<Handover>()(
  'Handover',
  z.object({
    letter: text,
    showAmounts: flag,
    checkedAt: moment.nullable().describe('Empty until something was saved.'),
    items: z.array(handoverItem),
    trustees: z.array(
      named<HandoverTrustee>()(
        'HandoverTrustee',
        z.object({
          userId: text,
          name: text,
          waitDays: count,
          state: handoverState,
          askedAt: moment.nullable(),
          opensAt: moment.nullable(),
        })
      )
    ),
    from: z
      .array(
        named<HandoverFrom>()(
          'HandoverFrom',
          z.object({
            ownerId: text,
            ownerName: text,
            waitDays: count,
            state: handoverState,
            opensAt: moment.nullable(),
            askAgainAt: moment.nullable().describe('After a no, when asking is possible again.'),
          })
        )
      )
      .describe('Who trusts this person with theirs.'),
  })
);
export const handoverContent = named<HandoverContent>()(
  'HandoverContent',
  z.object({
    ownerName: text,
    letter: text,
    items: z.array(handoverItem),
    cards: z
      .array(
        named<HandoverContent['cards'][number]>()(
          'HandoverCard',
          z.object({ label: text, ending: text.nullable(), network: text.nullable() })
        )
      )
      .describe('Cards to cancel. Never the whole number.'),
    payments: z
      .array(
        named<HandoverContent['payments'][number]>()(
          'HandoverPayment',
          z.object({ name: text, kind: billKind, amount: paise.nullable(), nextDue: day, account: text })
        )
      )
      .describe('What goes on by itself, such as premiums and EMIs.'),
  })
);

const sumOf = <T extends z.ZodRawShape>(shape: T) => z.object({ spent: paise, received: paise, ...shape });
export const spendingReport = named<SpendingReport>()(
  'SpendingReport',
  sumOf({
    from: day,
    to: day,
    before: named<SpendingReport['before']>()('ReportBefore', z.object({ from: day, to: day, spent: paise })).describe(
      'The period before. For one that is still running, only up to the same day.'
    ),
    spending: z.array(
      named<SpendingReport['spending'][number]>()(
        'ReportSpending',
        z.object({ name: text, amount: paise, before: paise })
      )
    ),
    income: z.array(named<SpendingReport['income'][number]>()('ReportIncome', z.object({ name: text, amount: paise }))),
    months: z
      .array(named<SpendingReport['months'][number]>()('ReportMonth', sumOf({ month: text.describe('As YYYY-MM.') })))
      .describe('Oldest first. For a single month, the six that end with it.'),
    payees: z
      .array(named<SpendingReport['payees'][number]>()('ReportPayee', z.object({ name: text, amount: paise, count })))
      .describe('Where most was spent.'),
  })
);

export const dashboardNames = z.array(named<DashboardName>()('DashboardName', z.object({ id: text, name: text })));
const { shape } = boards.card;
const dashboardPeriod = named<Dashboard['period']>()('DashboardPeriod', z.enum(boards.period.options));
const boardShape = boards.dashboardInput.shape;
export const dashboard = named<Dashboard>()(
  'Dashboard',
  z.object({
    id: text,
    name: text,
    version: count.describe('Goes up with each change. Send it back when saving.'),
    period: dashboardPeriod,
    spaceId: text.nullable().describe('Empty for every space of the person.'),
    width: named<Dashboard['width']>()('DashboardWidth', z.enum(boardShape.width.unwrap().options)),
    spacing: named<Dashboard['spacing']>()('DashboardSpacing', z.enum(boardShape.spacing.unwrap().options)),
    cards: z.array(
      named<DashboardCard>()(
        'DashboardCard',
        z.object({
          id: text,
          title: text.describe('Empty for a name made from what it shows.'),
          source: named<DashboardCard['source']>()('CardSource', z.enum(shape.source.unwrap().options)),
          measure: named<DashboardCard['measure']>()('CardMeasure', z.enum(shape.measure.unwrap().options)),
          group: named<DashboardCard['group']>()('CardGroup', z.enum(shape.group.unwrap().options)),
          split: named<NonNullable<DashboardCard['split']>>()(
            'CardSplit',
            z.enum(shape.split.unwrap().unwrap().options)
          ).nullable(),
          categories: z.array(text),
          tags: z.array(text),
          accounts: z.array(text),
          search: text,
          limit: count,
          look: named<DashboardCard['look']>()('CardLook', z.enum(shape.look.unwrap().options)),
          period: dashboardPeriod.nullable().describe('Empty to follow the dashboard.'),
          compare: flag,
          text,
          x: count,
          y: count,
          w: count,
          h: count,
        })
      )
    ),
  })
);
export const dashboardVersion = named<{ version: number }>()('DashboardVersion', z.object({ version: count }));
export const cardData = named<CardData>()(
  'CardData',
  z.object({
    from: day,
    to: day,
    unit: named<CardData['unit']>()('CardUnit', z.enum(['money', 'count'])),
    labels: z
      .array(text)
      .describe('Days are dates, weeks start on their Monday, months are YYYY-MM, weekdays 1 (Monday) to 7.'),
    series: z.array(
      named<CardData['series'][number]>()(
        'CardSeries',
        z.object({ name: text.nullable(), values: z.array(paise).describe('In paise, or a number of payments.') })
      )
    ),
    total: paise,
    before: named<NonNullable<CardData['before']>>()('CardBefore', z.object({ from: day, to: day, total: paise }))
      .nullable()
      .describe('The same stretch before. Empty when it was not asked for or makes no sense.'),
  })
);

export const bankCheck = named<BankCheck>()(
  'BankCheck',
  z.object({
    findings: z.array(
      named<BankFinding>()(
        'BankFinding',
        z.object({
          key: text,
          kind: named<BankFinding['kind']>()(
            'BankFindingKind',
            z.enum(['charge', 'double', 'dearer', 'interest', 'loan', 'maturity', 'reward'])
          ),
          spaceId: text,
          accountId: text,
          account: text,
          name: text,
          date: day,
          from: day.nullable(),
          amount: paise.describe('The fee, the second payment, or the difference.'),
          expected: paise.nullable(),
          actual: paise.nullable(),
          done: flag,
          canEdit: flag,
        })
      )
    ),
    savings: z.array(
      named<SavingsCheck>()(
        'SavingsCheck',
        z.object({
          accountId: text,
          account: text,
          spaceName: text,
          canEdit: flag,
          rate: count.nullable().describe('In hundredths of a percent, as typed.'),
          paid: named<NonNullable<SavingsCheck['paid']>>()(
            'SavingsPaid',
            z.object({ from: day, to: day, interest: paise, rate: count })
          ).nullable(),
        })
      )
    ),
    looked: count.describe('How many payments were looked at.'),
  })
);

export const counted = named<{ count: number }>()('Counted', z.object({ count }));

export const waitingMessages = z.array(
  named<WaitingMessage>()(
    'WaitingMessage',
    z.object({
      id: text,
      date: day,
      amount: paise.describe('Below zero for money out.'),
      payee: text,
      ending: text.nullable().describe('Last digits of the account or card.'),
      doubt: named<NonNullable<WaitingMessage['doubt']>>()('MessageDoubt', z.enum(['sender', 'repeat', 'large']))
        .nullable()
        .describe(
          'sender: nobody can say that it is from the bank. repeat: looks like one that is there. large: unusually much.'
        ),
      accountId: text.nullable().describe('The account its last digits belong to, when that is known.'),
    })
  )
);

export const attachments = z.array(
  named<Attachment>()(
    'Attachment',
    z.object({ id: text, name: text, type: text, size: count.describe('In bytes.'), createdAt: moment })
  )
);

const statementFile = named<StatementFile>()(
  'StatementFile',
  z.object({
    id: text,
    name: text,
    type: text,
    size: count.describe('In bytes.'),
    isLocked: flag.describe('Needs the password of the bank to be opened.'),
    createdAt: moment,
    accounts: z.array(
      named<StatementFile['accounts'][number]>()('StatementAccount', z.object({ id: text, name: text }))
    ),
    from: day.nullable().describe('First day of what was imported from it.'),
    to: day.nullable(),
  })
);
export const statementFiles = z.array(statementFile);
type NamedStatement = Pick<StatementFile, 'id' | 'name' | 'isLocked'>;
export const statementOfEntry = named<{ statement: NamedStatement | null }>()(
  'StatementOfEntry',
  z.object({
    statement: named<NamedStatement>()('NamedStatement', z.object({ id: text, name: text, isLocked: flag })).nullable(),
  })
);

export const filePasswords = z.array(
  named<FilePassword>()(
    'FilePassword',
    z.object({ id: text, label: text, hint: text.nullable(), hasPassword: flag, savedAt: moment })
  )
);
export const openedPasswords = z.array(
  named<{ id: string; password: string }>()('OpenedPassword', z.object({ id: text, password: text }))
);

export const readers = named<{ reader: FileReader | null; canScan: boolean }>()(
  'Readers',
  z.object({
    reader: named<FileReader>()(
      'AiReader',
      z.object({
        model: text,
        host: text.describe('The computer that gets the text or picture.'),
        isLocal: flag.describe('On the server itself or its own network, so nothing leaves it.'),
      })
    )
      .nullable()
      .describe('The AI model an admin set up.'),
    canScan: flag.describe('The server finds the text in pictures by itself.'),
  })
);

export const readResult = named<ReadResult>()(
  'ReadResult',
  z.object({
    rows: z.array(
      named<ReadRow>()(
        'ReadRow',
        z.object({
          date: day,
          description: text,
          direction: named<ReadRow['direction']>()('MoneyDirection', z.enum(['out', 'in'])),
          amount: text.describe('In whole units as it is printed, such as 1234.50.'),
          balance: text.nullable(),
        })
      )
    ),
    leftOut: count.describe('Lines that made no sense.'),
    doubts: z.array(day).describe('Days with an amount that is not in the text that was sent.'),
  })
);

export const importBatches = z.array(
  named<ImportBatch>()(
    'ImportBatch',
    z.object({
      id: text,
      account: text.nullable().describe('Empty when the file held several accounts.'),
      fileName: text,
      createdAt: moment,
      by: text,
      added: count,
      canUndo: flag,
      fileId: text.nullable().describe('The original, for whoever sent it.'),
    })
  )
);

answerNames.add(importInput.shape.mapping, { id: 'StatementMapping' });
answerNames.add(importInput.shape.mapping.shape.dateOrder, { id: 'DateOrder' });
export const importPreview = named<ImportPreview>()(
  'ImportPreview',
  z.object({
    columns: z.array(text),
    mapping: importInput.shape.mapping,
    leftOut: count.describe('Lines that have no date or amount.'),
    rows: z.array(
      named<ImportRow>()(
        'ImportRow',
        z.object({
          line: count.describe('Line in the file, counted from 1.'),
          date: day,
          description: text,
          bankText: text,
          amount: minor.describe('In the smallest coin of the account. Below zero for money out.'),
          status: named<ImportRow['status']>()('ImportStatus', z.enum(['new', 'imported', 'similar'])),
          similar: named<NonNullable<ImportRow['similar']>>()(
            'SimilarEntry',
            z.object({ transactionId: text, date: day, description: text })
          ).nullable(),
          suggestion: named<ImportTarget>()(
            'ImportTarget',
            z.union([z.object({ category: text }), z.object({ accountId: text })])
          ),
          isSure: flag.describe('False when the suggestion is only a fallback.'),
          byRule: flag,
          payee: text.describe('Rows with the same one are from the same shop or person.'),
          beforeBalance: flag.describe('Dated on or before the day the balance of the account was entered.'),
        })
      )
    ),
    balanceDate: day.describe('The day the balance of the account was entered.'),
    currency: named<ImportPreview['currency']>()('ImportCurrency', z.object({ currency: text, decimals: count })),
    check: named<NonNullable<ImportPreview['check']>>()(
      'ImportCheck',
      z.object({
        date: day,
        bank: minor.describe('The balance the bank printed.'),
        app: minor.describe('What the app has that day without the new rows.'),
      })
    ).nullable(),
  })
);

export const importResult = named<ImportResult>()(
  'ImportResult',
  z.object({ batchId: text, added: count, linked: count.describe('Rows that matched what was there already.') })
);

export const suggestedCategory = named<{ category: string | null }>()(
  'SuggestedCategory',
  z.object({ category: text.nullable() })
);

export const pastHoldingImports = z.array(
  named<PastHoldingImport>()(
    'PastHoldingImport',
    z.object({
      id: text,
      account: text,
      to: day,
      createdAt: moment,
      canUndo: flag,
      fileId: text.nullable().describe('The original, for whoever sent it.'),
    })
  )
);

export const casPreview = named<CasPreview>()(
  'CasPreview',
  z.object({
    from: day,
    to: day,
    schemes: z.array(
      named<CasScheme>()(
        'CasScheme',
        z.object({
          index: count.describe('Its place in the statement, which names it in the import.'),
          name: text,
          isin: text.nullable(),
          folio: text.describe('Last digits only.'),
          units,
          price: unitPrice.nullable(),
          value: paise.nullable(),
          newEntries: count,
          before: units.nullable().optional().describe('Held here now. Empty for a fund that is not here yet.'),
          after: units.optional().describe('Held here after the import.'),
          problem: text.nullable().describe('Why it cannot be imported.'),
        })
      )
    ),
  })
);
export const casResult = named<{ id: string; funds: number; entries: number }>()(
  'CasResult',
  z.object({ id: text, funds: count, entries: count })
);

const part = { count, value: paise };
export const dematStatement = named<DematStatement>()(
  'DematStatement',
  z.object({
    date: day,
    demats: z.array(
      named<DematStatement['demats'][number]>()(
        'DematAccount',
        z.object({ ending: text.describe('Last four characters of its number.'), ...part })
      )
    ),
    folios: named<DematStatement['folios']>()('DematFolios', z.object(part)),
    unread: z.array(text).describe('Names of securities that could not be read.'),
  })
);
export const dematPreview = named<DematPreview>()(
  'DematPreview',
  z.object({
    date: day,
    items: z.array(
      named<DematItem>()(
        'DematItem',
        z.object({
          isin: text,
          name: text,
          units,
          before: units,
          value: paise,
          status: named<DematItem['status']>()('DematStatus', z.enum(['new', 'same', 'changed', 'differs'])).describe(
            '`differs`: the trades here lead to another number, so nothing is changed.'
          ),
        })
      )
    ),
  })
);
export const dematResult = named<{ id: string; count: number }>()('DematResult', z.object({ id: text, count }));

answerNames.add(tradesImportInput.shape.mapping, { id: 'TradeMapping' });
export const tradePreview = named<TradePreview>()(
  'TradePreview',
  z.object({
    mapping: tradesImportInput.shape.mapping,
    columns: z.array(text),
    leftOut: count.describe('Rows that are not a purchase or sale of a share.'),
    stocks: z.array(
      named<TradePreview['stocks'][number]>()(
        'TradedStock',
        z.object({
          key: text.describe('Names it in the import.'),
          symbol: text,
          isin: text.nullable(),
          trades: count,
          newTrades: count,
          isNew: flag.optional().describe('Not here yet.'),
          before: units.nullable().optional().describe('Held here now. Empty for a stock that is not here yet.'),
          units: units.describe('Held after the import, in ten-thousandths.'),
          problem: text.nullable(),
        })
      )
    ),
  })
);
export const tradesResult = named<{ id: string; stocks: number; trades: number }>()(
  'TradesResult',
  z.object({ id: text, stocks: count, trades: count })
);

export const walletFile = named<WalletFile>()(
  'WalletFile',
  z.object({
    from: day,
    to: day,
    rows: count,
    leftOut: count.describe('Rows without a usable date or amount.'),
    transfers: count.describe('Money moved between two accounts of the file.'),
    labelled: count.describe('Rows with labels, which are not brought over.'),
    accounts: z.array(
      named<WalletAccount>()(
        'WalletAccount',
        z.object({
          key: text.describe('Names it in the import.'),
          name: text,
          currency: foreignShape.currency,
          decimals: foreignShape.decimals,
          rows: count,
          total: minor.describe('All rows added up. The file does not say what the account started with.'),
          suggestion: text.nullable().describe('An account here with the same name and currency.'),
          rate: rate.nullable().describe('From the newest row. Empty for rupees, or when the file does not say.'),
        })
      )
    ),
    categories: z.array(
      named<WalletCategory>()(
        'WalletCategory',
        z.object({
          key: text.describe('Names it in the import.'),
          name: text,
          kind: categoryKind,
          rows: count,
          suggestion: text.nullable().describe('A category of this space that fits.'),
          isMoved: flag.describe('Moved money whose other side is not in the file.'),
        })
      )
    ),
  })
);
export const walletCheck = named<WalletCheck>()(
  'WalletCheck',
  z.object({
    added: count,
    imported: count.describe('Came in with an earlier file.'),
    similar: z
      .array(
        named<WalletCheck['similar'][number]>()(
          'SimilarRecord',
          z.object({
            line: count,
            date: day,
            description: text,
            account: text,
            ...foreignShape,
            like: named<WalletCheck['similar'][number]['like']>()(
              'SimilarTo',
              z.object({ date: day, description: text })
            ),
          })
        )
      )
      .describe('Look like a transaction that is there, so they are left out unless they are chosen.'),
    accounts: z
      .array(
        named<NonNullable<WalletCheck['accounts']>[number]>()('WalletAdded', z.object({ key: text, added: count }))
      )
      .optional()
      .describe('How many of the added ones go into each account of the file. Moved money counts in both.'),
    newCategories: z.array(text).optional().describe('Categories that would be made.'),
  })
);

export const brokerConnections = z.array(
  named<BrokerConnection>()(
    'BrokerConnection',
    z.object({
      id: text,
      broker,
      accountId: text,
      account: text,
      lastReadAt: moment.nullable(),
    })
  )
);
export const webAddress = named<{ url: string }>()('WebAddress', z.object({ url: text }));
export const brokerReading = named<BrokerReading>()(
  'BrokerReading',
  z.object({
    date: day.describe('The day before, because brokers add what was bought today only on the next day.'),
    holdings: z.array(
      named<BrokerHolding>()(
        'BrokerHolding',
        z.object({
          isin: text,
          symbol: text,
          units,
          cost: paise.nullable().describe('Empty when the broker does not say.'),
          price: unitPrice.nullable(),
        })
      )
    ),
    leftOut: z.array(text).describe('Symbols of what could not be read.'),
  })
);

export const gmail = named<{ connection: GmailConnection | null }>()(
  'Gmail',
  z.object({
    connection: named<GmailConnection>()(
      'GmailConnection',
      z.object({
        email: text.nullable().describe('Empty until Google agreed.'),
        lastSyncAt: moment.nullable(),
        problem: named<NonNullable<GmailConnection['problem']>>()('GmailProblem', z.enum(['ended', 'unreachable']))
          .nullable()
          .describe('ended: Google wants a new yes. unreachable: tried again by itself.'),
      })
    ).nullable(),
  })
);
const statementDoubt = named<StatementDoubt>()(
  'StatementDoubt',
  z.enum(['account', 'new', 'gone', 'differs', 'unread', 'sender'])
);
export const mailedStatements = z.array(
  named<MailedStatement>()(
    'MailedStatement',
    z.object({
      id: text,
      sender: text.describe('The domain it came from.'),
      receivedAt: moment,
      status: named<MailedStatement['status']>()('MailedStatus', z.enum(['found', 'held'])).describe(
        'found: not opened yet. held: opened, and waits for a yes.'
      ),
      doubts: z.array(statementDoubt),
    })
  )
);
export const statementReading = named<StatementReading>()(
  'StatementReading',
  z.object({
    status: named<StatementReading['status']>()('ReadingStatus', z.enum(['imported', 'held'])),
    doubts: z.array(statementDoubt),
    imports: z.array(text).describe('Imports of holdings, by their id. Keep the file with each.'),
  })
);

export const rules = z.array(
  named<Rule>()(
    'Rule',
    z.object({
      id: text,
      spaceId: text,
      kind: categoryKind,
      text: text.describe('Found anywhere in what the bank wrote or in the name.'),
      category: text,
      rename: text.nullable().describe('What it is called then. Empty keeps the name that was found.'),
    })
  )
);
export const messageKeys = z.array(
  named<MessageKey>()(
    'MessageKey',
    z.object({ id: text, name: text, createdAt: moment, lastUsedAt: moment.nullable() })
  )
);
export const newMessageKey = named<NewMessageKey>()(
  'NewMessageKey',
  z.object({ id: text, token: text.describe('Shown once.'), url: text.describe('Where the phone sends messages to.') })
);

export const notificationPage = named<Page<Notification>>()(
  'NotificationPage',
  pageOf(
    named<Notification>()(
      'Notification',
      z.object({
        id: text,
        category: notificationCategory,
        title: text.describe('In English, as everything the server writes itself.'),
        body: text.nullable(),
        link: text.nullable().describe('The page on the website with more about it.'),
        createdAt: moment,
        read: flag,
      })
    )
  )
);

const changedVia = changesQuery.shape.via.unwrap();
answerNames.add(changedVia, { id: 'ChangedVia' });
/** Generated clients cannot tell apart what a value can be, so the app looks for itself. */
type SpokenChange = Omit<Change, 'from' | 'to'> & { from: unknown; to: unknown };
type SpokenItem = Omit<HistoryItem, 'changes'> & { changes: SpokenChange[] };
const changeValue = z.unknown().describe('A text, a number, yes or no, a list of texts or numbers, or nothing.');
export const historyPage = named<Page<SpokenItem>>()(
  'HistoryPage',
  pageOf(
    named<SpokenItem>()(
      'HistoryItem',
      z.object({
        id: count,
        at: moment,
        via: changedVia,
        who: text.nullable().describe('Empty for what the server did by itself.'),
        action: text.describe('Such as `bill.update`.'),
        spaceName: text.nullable(),
        name: text.nullable().describe('What it was called then. Empty for what has no name.'),
        count: count.nullable().describe('How many at once, for an import.'),
        changes: z.array(
          named<SpokenChange>()(
            'Change',
            z.object({
              field: text,
              from: changeValue,
              to: changeValue,
              currency: text.optional().describe('Of an amount. Missing for rupees.'),
            })
          )
        ),
      })
    )
  )
);

const aiAccess = connectionInput.shape.access;
answerNames.add(aiAccess, { id: 'AiAccess' });
export const aiConnections = z.array(
  named<AiConnection>()(
    'AiConnection',
    z.object({
      id: text,
      name: text,
      access: aiAccess,
      spaces: z.array(text).describe('Their names.'),
      createdAt: moment,
      lastUsedAt: moment.nullable(),
    })
  )
);
export const newAiConnection = named<NewAiConnection>()(
  'NewAiConnection',
  z.object({ id: text, token: text.describe('Shown once.'), url: text.describe('Where assistants connect to.') })
);
/** The two kinds of a value in one, as generated clients need it. */
type SpokenValue = { text?: string; amount?: number };
type SpokenAiChange = { label: string; before?: SpokenValue; after?: SpokenValue };
const aiValue = named<SpokenValue>()(
  'AiValue',
  z.object({ text: text.optional(), amount: paise.optional() }).describe('Either words or an amount.')
);
export const aiRequests = z.array(
  named<Omit<AiRequest, 'changes'> & { changes: SpokenAiChange[] }>()(
    'AiRequest',
    z.object({
      id: text,
      title: text,
      changes: z.array(
        named<SpokenAiChange>()(
          'AiChange',
          z.object({ label: text, before: aiValue.optional(), after: aiValue.optional() })
        )
      ),
      note: text.nullable().describe('Why it waits instead of being done directly.'),
      reason: text.nullable().describe('What the assistant says about it. Nobody checked that.'),
      connection: text,
      requestedBy: text,
      spaceName: text,
      status: named<AiRequest['status']>()(
        'AiRequestStatus',
        z.enum(['pending', 'done', 'approved', 'rejected', 'undone'])
      ),
      createdAt: moment,
      canDecide: flag,
      canUndo: flag,
    })
  )
);

const apiAccess = apiKeyInput.shape.access;
answerNames.add(apiAccess, { id: 'ApiAccess' });
export const apiKeys = z.array(
  named<ApiKey>()(
    'ApiKey',
    z.object({
      id: text,
      name: text,
      access: apiAccess,
      spaces: z.array(text).describe('Their names.'),
      createdAt: moment,
      lastUsedAt: moment.nullable(),
    })
  )
);
export const newApiKey = named<NewApiKey>()(
  'NewApiKey',
  z.object({ id: text, token: text.describe('Shown once.'), url: text.describe('What every address starts with.') })
);

/** What the login library answers. It says more, which the app does not need. */
export const logins = z.array(named<{ id: string }>()('LoginSession', z.object({ id: text })));
export const twoFactorSetup = named<{ totpURI: string; backupCodes: string[] }>()(
  'TwoFactorSetup',
  z.object({
    totpURI: text.describe('An address that opens an authenticator app. The key is in it as `secret`.'),
    backupCodes: z.array(text).describe('Each lets this person in once. Shown only now.'),
  })
);
export const backupCodes = named<{ backupCodes: string[] }>()('BackupCodes', z.object({ backupCodes: z.array(text) }));
export const passkeys = z.array(
  named<{ id: string; name?: string | null; createdAt: string }>()(
    'Passkey',
    z.object({ id: text, name: text.nullable().optional(), createdAt: moment })
  )
);
export const pictures = z.array(
  named<PersonPicture>()(
    'PersonPicture',
    z.object({ userId: text, name: text, version: text.describe('Changes with the picture.') })
  )
);
