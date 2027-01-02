import { BadRequestException, Injectable, type PipeTransform } from '@nestjs/common';
import { z } from 'zod';
import { PASSWORD_MAX, PASSWORD_MIN } from '@/auth';
import { cleaned } from '@/core/clean-text';
import { day } from '@/core/day';
import { isTemplate } from '@/core/email-templates';
import { isFeature } from '@/core/features';
import { CURRENCIES, RUPEE } from '@/core/currency';
import { ASSET_KIND_NAMES } from '@/core/asset-kinds';
import { cardQuery, dashboardInput, period } from '@/core/dashboard-input';
import { MONEY_KINDS } from '@/db/schema';
import { explain, plainWords } from '@/http/plain-words';

/** Checks a body or query against a schema. Anything not listed in the schema is dropped. */
@Injectable()
export class Check<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: z.ZodType<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(cleaned(value), { error: plainWords });
    if (result.success) return result.data;
    throw new BadRequestException(explain(result.error).message);
  }
}

const name = z.string().trim().min(1, 'Enter a name.').max(80);
const password = z.string().min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`).max(PASSWORD_MAX);
const token = z.string().min(1).max(200);
/** Up to ₹1,000 crore. Far below the point where whole numbers stop being exact. */
const paise = z.number().int().min(-1e12).max(1e12);
/** Rupees for one unit, times a million. Up to ₹1,00,000. */
const rate = z.number('Enter the exchange rate.').int().positive('Enter a rate above zero.').max(1e11);
const spaceFilter = z.union([z.literal('all'), z.uuid()]);
const spaceRole = z.enum(['owner', 'editor', 'viewer']);

export const uuid = z.uuid('Not a valid id.');
export const userId = z.string().min(1).max(100);
const newUser = { name, email: z.email('Enter a valid email.').max(200), password };

export const setupInput = z.object(newUser);
export const tokenInput = z.object({ token });
export const joinInput = z.object({ token, ...newUser });
export const resetInput = z.object({ token, password });
export const inviteInput = z.object({
  target: z.object({ spaceId: z.uuid(), role: spaceRole, personId: z.uuid().optional() }).optional(),
  /** Where to send it. Without one, the link is only shown. */
  email: z.email('Enter a valid email.').max(200).optional(),
});
export const resetLinkInput = z.object({ email: z.email('Enter a valid email.').max(200) });

export const recipientInput = z.object({ recipient: z.string().max(200) });

export const serverRoleInput = z.object({ role: z.enum(['admin', 'member']) });
export const switchInput = z.object({ enabled: z.boolean() });
export const blockedInput = z.object({ blocked: z.boolean() });
export const featureKey = z.string().refine(isFeature, 'Unknown feature.');

export const notificationQuery = z.object({
  unread: z.stringbool().default(false),
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(500).default(25),
});
export const readInput = z.object({ read: z.boolean() });
export const mutedInput = z.object({
  muted: z.array(z.enum(['security', 'people', 'backup', 'bills', 'approvals', 'updates'])).max(6),
});

const base64Url = (length: number) => z.string().regex(new RegExp(`^[\\w-]{${length}}={0,2}$`), 'Not a valid key.');
export const pushDeviceInput = z.object({
  endpoint: z.url('Not a valid address.').max(2000),
  p256dh: base64Url(87),
  auth: base64Url(22),
});

const accountId = z.uuid('Choose an account.');
const holder = z
  .string()
  .trim()
  .max(80)
  .transform(value => value || null)
  .nullable()
  .default(null);
/** Where funds or stocks go: an account that is there, or a new one. The core wants exactly one of them. */
export const newPlace = z.object({ spaceId: z.uuid('Choose a space.'), name, holder });
const place = { accountId: accountId.optional(), newAccount: newPlace.optional() };
/** Where a statement of a bank or card goes. The core wants exactly one of them here too. */
export const newStatementAccount = z.object({
  spaceId: z.uuid('Choose a space.'),
  name,
  kind: z.enum(['bank', 'card']),
  balance: paise.optional(),
});
const statementPlace = { accountId: accountId.optional(), newAccount: newStatementAccount.optional() };
export const billInput = z.object({
  name: z.string().trim().min(1, 'Enter a name.').max(100),
  kind: z.enum(['income', 'bill', 'subscription', 'emi', 'insurance', 'sip', 'card']),
  amount: paise.positive('Enter an amount above zero.'),
  accountId,
  category: z.string().max(80).optional(),
  toAccountId: accountId.optional(),
  toNewAccount: name.optional(),
  frequency: z.enum(['once', 'weekly', 'monthly', 'quarterly', 'half_yearly', 'yearly']),
  nextDue: day,
  endDate: day.nullable().default(null),
  remindDaysBefore: z.number().int().min(0).max(30),
  responsibleId: userId.nullable().default(null),
});
export const paymentInput = z.union([
  z.object({ dueDate: day, transactionId: z.uuid() }),
  z.object({ dueDate: day, amount: paise.positive('Enter an amount above zero.'), date: day, accountId }),
]);
export const dueDateInput = z.object({ dueDate: day });
export const reminderInput = z.object({
  timezone: z.string().max(60),
  hour: z.number().int().min(0).max(23),
  email: z.boolean(),
  showAmounts: z.boolean(),
});

const categoryKind = z.enum(['expense', 'income']);
const column = z.number().int().min(0).max(200);
const dateOrder = z.enum(['dmy', 'mdy', 'ymd']);
const mapping = z
  .object({
    headerLine: z.number().int().min(0).max(1000),
    date: column,
    dateOrder,
    description: column,
    moneyOut: column.nullable(),
    moneyIn: column.nullable(),
    amount: column.nullable(),
    direction: column.nullable(),
    spendingIsPositive: z.boolean(),
    balance: column.nullable(),
  })
  .refine(
    value => value.amount !== null || value.moneyOut !== null || value.moneyIn !== null,
    'Choose the column with the amount.'
  );
const statementText = z.string().min(1, 'The file is empty.').max(5_000_000, 'The file is too large.');
export const suggestInput = z.object({
  spaceId: z.uuid('Choose a space.'),
  kind: categoryKind,
  text: z.string().trim().min(1).max(200),
});
export const readerInput = z.object({
  provider: z.enum(['claude', 'compatible']),
  address: z.string().trim().max(300).default(''),
  model: z.string().trim().min(1, 'Enter the name of the model.').max(100),
  key: z.string().trim().max(500).optional(),
});
export const emailInput = z.object({
  isOn: z.boolean(),
  host: z.string().trim().min(1, 'Enter the name of the mail server.').max(200),
  port: z.number('Enter the port.').int().min(1).max(65535),
  security: z.enum(['tls', 'starttls', 'none']),
  ignoreCertificate: z.boolean(),
  user: z.string().trim().max(200),
  password: z.string().max(500).optional(),
  from: z.string().trim().min(1, 'Enter the sender.').max(200),
  address: z.string().trim().max(300).default(''),
});
export const templateKey = z.string().refine(isTemplate, 'Unknown email.');
export const templateInput = z.object({
  subject: z.string().trim().min(1, 'Enter a subject.').max(200),
  text: z.string().trim().min(1, 'Enter a text.').max(5000),
});
const picture = z.base64('This is not a picture.').min(100).max(6_000_000, 'The picture is too large.');
export const scanInput = z.object({ picture });
export const readPartInput = z
  .object({
    ...statementPlace,
    text: z.string().trim().min(1).max(20_000, 'This part is too long.').optional(),
    picture: picture.optional(),
  })
  .refine(value => (value.text === undefined) !== (value.picture === undefined), 'Send either text or a picture.');

export const newWalletAccount = z.object({
  name,
  kind: z.enum(['bank', 'cash', 'card', 'other']),
  balance: paise,
  rate: rate.optional(),
});
export const walletFileInput = z.object({ spaceId: z.uuid('Choose a space.'), text: statementText });
export const walletChoices = walletFileInput.extend({
  accounts: z
    .array(
      z.object({
        key: z.string().max(100),
        to: z.union([z.object({ accountId }), z.object({ create: newWalletAccount })]).nullable(),
      })
    )
    .max(200),
  categories: z.array(z.object({ key: z.string().max(100), name })).max(500),
});
export const walletInput = walletChoices.extend({
  fileName: z.string().trim().min(1).max(200),
  addAnyway: z.array(z.number().int().min(1)).max(20_000),
});
export const previewInput = z.object({ ...statementPlace, text: statementText, mapping: mapping.optional() });
export const importInput = z.object({
  ...statementPlace,
  text: statementText,
  mapping,
  fileName: z.string().trim().min(1).max(200),
  keepBalance: z.boolean(),
  choices: z
    .array(
      z.object({
        line: z.number().int().min(1),
        action: z.enum(['add', 'same']),
        target: z.union([z.object({ category: z.string().max(80) }), z.object({ accountId: z.uuid() })]).optional(),
        transactionId: z.uuid().optional(),
        unsure: z.boolean().optional(),
      })
    )
    .max(20_000),
});

export const casInput = z.object({
  ...place,
  rows: z.array(z.string().max(1000)).min(1, 'The file has no text.').max(50_000, 'The statement is too long.'),
});
export const dematRows = casInput.pick({ rows: true });
export const dematInput = casInput.extend({ ending: z.string().regex(/^\w{0,4}$/) });
export const casImportInput = casInput.extend({ indexes: z.array(z.number().int().min(0)).max(5000) });

const units = z.number().int().positive('Enter a number above zero.').max(1e13);
const price = z.number().int().positive('Enter a price above zero.').max(1e12);
const ratio = z.number().int('Use whole numbers.').min(1, 'Use whole numbers from 1.').max(1000);
const handEntry = z.discriminatedUnion('type', [
  z.object({ type: z.enum(['buy', 'sell']), date: day, units, price }),
  z.object({ type: z.enum(['split', 'bonus']), date: day, from: ratio, to: ratio }),
  z.object({ type: z.literal('payout'), date: day, amount: paise.positive('Enter an amount above zero.') }),
]);
const tradeMapping = z
  .object({
    headerLine: z.number().int().min(0).max(1000),
    date: column,
    dateOrder,
    symbol: column,
    isin: column.nullable(),
    side: column.nullable(),
    quantity: column,
    price: column.nullable(),
    amount: column.nullable(),
    charges: column.nullable(),
    tradeId: column.nullable(),
  })
  .refine(value => value.price !== null || value.amount !== null, 'Choose the column with the price or total.');
const stockKey = z.string().min(1).max(100);
export const tradesInput = z.object({
  ...place,
  text: statementText,
  mapping: tradeMapping.optional(),
  extras: z.array(z.object({ key: stockKey, entry: handEntry })).max(500),
});
export const tradesImportInput = tradesInput.extend({ mapping: tradeMapping, keys: z.array(stockKey).max(5000) });
export const handInput = z.object({
  target: z.union([
    z.object({ holdingId: z.uuid() }),
    z.object({ ...place, symbol: z.string().trim().min(1, 'Enter the symbol of the stock.').max(50) }),
  ]),
  entry: handEntry,
});
const brokerSecret = z.string().trim().min(1, 'Enter the key and the secret.').max(500);
const loginState = z.string().regex(/^[\w-]{16,64}$/);
export const brokerInput = z.discriminatedUnion('broker', [
  z.object({ broker: z.enum(['zerodha', 'upstox', 'groww']), ...place, key: brokerSecret, secret: brokerSecret }),
  z.object({ broker: z.literal('indmoney'), ...place }),
]);
export const brokerLoginInput = z.object({ state: loginState });
export const brokerReadInput = z.object({ pass: z.string().trim().min(1).max(5000).optional() });
export const brokerCountInput = z.object({
  date: day,
  holdings: z
    .array(
      z.object({
        isin: z.string().regex(/^IN[A-Z0-9]{9}\d$/),
        symbol: z.string().trim().min(1).max(100),
        units,
        cost: paise.positive().nullable(),
        price: price.nullable(),
      })
    )
    .min(1)
    .max(5000),
  leftOut: z.array(z.string().max(100)).max(5000),
});
export const pricesInput = z.object({
  date: day,
  prices: z
    .array(z.object({ holdingId: z.uuid(), price }))
    .min(1, 'Enter at least one price.')
    .max(1000),
});

const amountOrZero = z.number().int().min(0, 'Enter an amount of zero or more.').max(1e12);
const assetValue = { date: day, value: amountOrZero, invested: amountOrZero.nullable() };
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform(value => value || null)
    .nullable()
    .default(null);
const assetDetails = {
  kind: z.enum(ASSET_KIND_NAMES),
  maturesOn: day.nullable(),
  maturityValue: amountOrZero.nullable(),
  provider: optionalText(80),
  rate: z.number().int().min(0).max(10_000, 'Enter a yearly rate below 100%.').nullable().default(null),
  monthly: amountOrZero.nullable().default(null),
};
export const isoDay = day;
export const assetInput = z.object({
  target: z.union([z.object({ accountId }), z.object({ spaceId: z.uuid('Choose a space.'), name, holder })]),
  ...assetDetails,
  ...assetValue,
});
export const assetDetailsInput = z.object(assetDetails);
export const assetValueInput = z.object(assetValue);
export const closeInput = z.object({
  date: day,
  payout: z.object({ toAccountId: accountId, amount: paise.positive('Enter an amount above zero.') }).nullable(),
});

export const goalInput = z.object({
  name,
  target: paise.positive('Enter a target above zero.'),
  targetDate: day.nullable(),
  accountIds: z.array(z.uuid()).max(50),
});
export const newGoalInput = goalInput.extend({ spaceId: z.uuid('Choose a space.') });
export const finishedInput = z.object({ finished: z.boolean() });
export const goalEntryInput = z.object({
  date: day,
  person: name,
  amount: paise.refine(value => value !== 0, 'Enter an amount that is not zero.'),
});

export const pageQuery = z.object({
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(500).default(25),
});
const contactIds = z.array(userId).max(50).default([]);
export const groupInput = z.object({ name, people: z.array(name).max(50), contactIds });
export const betweenQuery = pageQuery.extend({ friend: z.string().min(1).max(100) });
export const companyInput = z.object({ people: z.array(name).max(50), contactIds });
const personId = z.uuid('Choose a person.');
const parts = z.array(z.object({ personId, value: z.number().int().min(0).max(1e12) })).max(100);
const sharedAmount = paise.positive('Enter an amount above zero.').max(1e11, 'This amount is too large to split.');
export const sharedInput = z.union([
  z.object({
    date: day,
    description: z.string().trim().min(1, 'Enter a description.').max(200),
    amount: sharedAmount,
    // People have categories of their own. In a space without it, a share becomes other spending.
    category: z.string().trim().min(1, 'Choose a category.').max(80),
    paidById: personId,
    split: z.discriminatedUnion('type', [
      z.object({ type: z.literal('equal'), personIds: z.array(personId).max(100) }),
      z.object({ type: z.literal('exact'), parts }),
      z.object({
        type: z.literal('parts'),
        parts: parts.refine(list => list.every(({ value }) => value <= 1000), 'Use at most 1,000 parts.'),
      }),
    ]),
    accountId: accountId.nullable(),
    transactionId: z.uuid().nullable().default(null),
  }),
  z.object({ date: day, amount: sharedAmount, fromId: personId, toId: personId, accountId: accountId.nullable() }),
]);
export const ownMoneyInput = z.union([
  z.object({ transactionId: z.uuid('Choose a transaction.') }),
  // Strict, so that a wrong transaction is never read as no account at all.
  z.strictObject({ accountId: accountId.nullable().default(null) }),
]);
export const cashInput = z.object({ balance: paise });

export const ownPasswordInput = z.object({ password });
export const loginInput = z.object({ name, email: z.email('Enter a valid email.').max(200) });
export const connectInput = z.object({ email: z.email('Enter a valid email.').max(200) });

const detail = z.string().max(120).optional();
const vaultLabel = z.string().trim().min(1, 'Enter a name.').max(80);
// On purpose without a CVV and PIN: with those, a look would be enough to spend.
export const vaultFieldsInput = z.object({
  accountNumber: detail,
  ifsc: detail,
  branch: detail,
  customerId: detail,
  upiId: detail,
  holderName: detail,
  phone: detail,
  nominee: detail,
  number: detail,
  expiry: detail,
  note: z.string().max(500).optional(),
});
export const cardType = z.enum(['debit', 'credit', 'prepaid']);
const vaultBase = { label: vaultLabel, accountId: accountId.nullable(), fields: vaultFieldsInput };
export const vaultInput = z.discriminatedUnion('kind', [
  z.object({ ...vaultBase, kind: z.literal('account') }),
  z.object({ ...vaultBase, kind: z.literal('card'), cardType }),
]);
export const vaultSharesInput = z.object({
  shares: z.array(z.object({ userId, expiresAt: z.iso.datetime().nullable() })).max(50),
});

const note = z.string().max(1000).optional();
export const handoverPlanInput = z.object({ letter: z.string().max(10_000), showAmounts: z.boolean() });
export const handoverNoteInput = z.object({
  id: z.uuid().nullable(),
  accountId: accountId.nullable(),
  title: z.string().trim().max(120),
  fields: z.object({ nominee: detail, papers: note, contact: note, note }),
});
export const findingInput = z.object({ spaceId: z.uuid(), key: z.string().min(1).max(200), done: z.boolean() });
export const savingsRateInput = z.object({ rate: z.number().int().min(1).max(2000).nullable() });
export const purchaseInput = z.object({
  accountId,
  amount: paise.positive('Enter an amount above zero.'),
  date: day,
  months: z.number().int().min(1).max(12).default(1),
  today: day,
});
export const prepaymentInput = z.object({
  today: day,
  once: paise.min(0),
  afterMonths: z.number().int().min(0).max(599),
  monthly: paise.min(0),
  keep: z.enum(['emi', 'end']),
  feeRate: z.number().int().min(0).max(1000),
});
export const handoverTrusteeInput = z.object({ waitDays: z.number().int().min(7).max(180) });
export const handoverAnswerInput = z.object({ allow: z.boolean() });

export const budgetInput = z.object({
  spaceId: z.uuid('Choose a space.'),
  category: z.string().max(80).nullable(),
  amount: paise.positive('Enter an amount above zero.'),
  carry: z.boolean().optional(),
});
export const usualQuery = z.object({ space: z.uuid(), today: day });

export const connectionInput = z.object({
  name,
  access: z.enum(['read', 'propose', 'mixed']),
  spaceIds: z.array(z.uuid()).min(1, 'Choose at least one space.').max(100),
});
export const decisionInput = z.object({ approve: z.boolean() });

export const rateInput = z.object({ rate, date: day });
/** Only a name for a picture. One the app does not know shows the usual picture. */
const categoryIcon = z
  .string()
  .regex(/^[a-z]{1,20}$/, 'Not a valid icon.')
  .nullable();
export const categoryInput = z.object({ kind: categoryKind, name, icon: categoryIcon.optional() });
export const categoryChange = z
  .object({ name: name.optional(), hidden: z.boolean().optional(), icon: categoryIcon.optional() })
  .refine(value => Object.values(value).some(item => item !== undefined), 'There is nothing to change.');
export const reportQuery = z.object({
  space: spaceFilter.default('all'),
  period: z.enum(['month', 'fy', 'year']).default('month'),
  day,
  today: day,
});
export const calendarQuery = z.object({
  space: spaceFilter.default('all'),
  month: z.string().regex(/^20\d\d-(0[1-9]|1[0-2])$/, 'Use a month like 2026-12.'),
  today: day,
  everyday: z.stringbool().default(true),
  /** Any day of a week, to see that week instead of the month. */
  week: day.optional(),
});
export const milestonesQuery = z.object({ space: spaceFilter.default('all'), from: day, to: day, today: day });
export const profileInput = z.object({
  name: z.string().trim().min(1, 'Enter a name.').max(80),
  country: z
    .string()
    .regex(/^[A-Z]{2}$/)
    .nullable(),
  currency: z.string().regex(/^[A-Z]{3}$/),
});
export const historyQuery = z.object({
  space: spaceFilter.default('all'),
  months: z.coerce.number().int().min(1).max(120).default(12),
  today: day,
  of: z.enum(['everything', 'investments', 'loans']).default('everything'),
  /** Instead of the months: days spread evenly over this time. */
  range: z.enum(['1d', '1w', '1m', '6m', '1y', '5y', 'all']).optional(),
  account: z.uuid().optional(),
  holding: z.uuid().optional(),
});
export const ruleInput = z.object({
  spaceId: z.uuid('Choose a space.'),
  kind: categoryKind,
  text: z.string().trim().min(2, 'Use at least two letters.').max(100),
  category: z.string().max(80),
  rename: z.string().trim().max(200).nullable().default(null),
});
export const trialInput = z.object({ trial: z.boolean() });
export const reviewInput = z.object({
  category: z.string().max(80).optional(),
  description: z.string().trim().min(1, 'Enter a description.').max(200).optional(),
  always: z.string().trim().min(2).max(100).optional(),
});
export const refundInput = z.object({
  amount: paise.positive('Enter an amount above zero.'),
  date: day,
  accountId: z.uuid('Choose an account.'),
});
export const refundLinkInput = z.object({ expenseId: z.uuid('Choose the expense.') });
export const dayQuery = z.object({ date: day });
export const lockInput = z.object({ date: day, balance: paise });
export const endingsInput = z.object({
  endings: z.array(z.string().regex(/^\d{3,4}$/, 'Enter the last 3 or 4 digits.')).max(10),
});
export const messageKeyInput = z.object({ name });
export const gmailInput = z.object({
  clientId: z
    .string('Enter the client ID.')
    .trim()
    .regex(/^[\w-]{5,200}\.apps\.googleusercontent\.com$/, 'The client ID ends with .apps.googleusercontent.com.'),
  clientSecret: z.string('Enter the client secret.').trim().min(10, 'Enter the client secret.').max(200),
});
export const gmailAnswer = z.object({
  address: z.string('Paste the address.').trim().min(1, 'Paste the address.').max(4000),
});
export const closeStatementInput = z.object({ imported: z.boolean('Say whether it was imported.') });
export const placeInput = z.object({ accountId: z.uuid('Choose an account.') });
export const exportQuery = z.object({ today: day });

export const spaceInput = z.object({ name });
export const newSpaceInput = z.object({
  name,
  members: z
    .array(z.object({ userId, role: spaceRole }))
    .max(50)
    .default([]),
});
export const contactInviteInput = z.object({
  spaceId: z.uuid(),
  role: spaceRole,
  personId: z.uuid().optional(),
  userId,
});
export const answerInput = z.object({ accept: z.boolean() });
export const familyInput = z.object({ familyId: z.uuid('Choose a family space.') });
export const roleInput = z.object({ role: spaceRole });

export const spaceQuery = z.object({ space: spaceFilter.default('all') });
/** One or several: `tag=Trip&tag=Work`. */
const several = <T extends z.ZodType>(item: T) =>
  z
    .union([item, z.array(item).max(50)])
    .transform(value => [value].flat() as z.output<T>[])
    .optional();
/** What both kinds of history can be narrowed down by. */
const logQuery = pageQuery.extend({
  /** Only lines older than this one, to go on where a list ended. */
  before: z.coerce.number().int().min(1).max(Number.MAX_SAFE_INTEGER).optional(),
  search: z.string().max(100).default(''),
  /** Actions whose words fit the search. The server does not know the language of the app. */
  searchActions: several(z.string().regex(/^[a-z_.]{1,40}$/)),
  /** The first part of an action, such as "bill". */
  area: several(z.string().regex(/^[a-z_]{1,20}$/)),
  via: z.enum(['app', 'ai', 'api', 'cli']).optional(),
  from: z.iso.datetime().optional(),
  until: z.iso.datetime().optional(),
});
export const changesQuery = logQuery.extend({
  space: spaceFilter.default('all'),
  subject: z.uuid().optional(),
  /** For an account: also what was changed about its transactions. */
  entries: z.stringbool().default(false),
});
export const serverLogQuery = logQuery;
/** The nonce is made up by the app for each question, so an old answer is worth nothing. */
export const homeProofQuery = z.object({ user: uuid, nonce: z.string().regex(/^[\w-]{16,64}$/) });
export const todayQuery = z.object({ space: spaceFilter.default('all'), today: day });
const amountLimit = z.coerce.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
export const transactionQuery = z.object({
  space: spaceFilter.default('all'),
  search: z.string().max(100).default(''),
  type: z.enum(['all', 'expense', 'income', 'transfer']).default('all'),
  category: several(z.string().max(80)),
  account: several(z.uuid()),
  min: amountLimit.optional(),
  max: amountLimit.optional(),
  only: several(z.enum(['split', 'family', 'refund', 'files', 'review'])),
  /** Split at commas. Categories that fit the search too, for an app that shows them in another language. */
  searchCategories: z
    .string()
    .max(500)
    .transform(names => names.split(','))
    .optional(),
  tag: several(z.string().max(40)),
  review: z.stringbool().default(false),
  from: day.optional(),
  to: day.optional(),
  sort: z.enum(['date', 'description', 'category', 'account', 'amount']).default('date'),
  direction: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(500).default(25),
});

export const accountInput = z.object({
  spaceId: z.uuid(),
  name,
  // A loan is added with its details, see assetInput.
  kind: z.enum(MONEY_KINDS).exclude(['loan']),
  holder,
  currency: z.enum([RUPEE, ...CURRENCIES]).default(RUPEE),
  rate: rate.optional(),
  openingBalance: paise.default(0),
  date: day,
});

const tagName = z.string().trim().min(1, 'Enter a tag.').max(40, 'Keep a tag under 40 letters.');
const tagList = z.array(tagName).max(10, 'Use at most 10 tags.');
export const tagInput = z.object({ name: tagName });
export const tagsInput = z.object({ tags: tagList });
export const fileQuery = z.object({ name: z.string().trim().min(1).max(200) });
/** Says what the file belongs to: an import, an import of holdings, or an account whose value came from it. */
export const statementQuery = z
  .object({
    name: z.string().trim().min(1).max(200),
    import: z.uuid().optional(),
    holdings: z.uuid().optional(),
    account: z.uuid().optional(),
  })
  .refine(
    ({ import: batch, holdings, account }) => [batch, holdings, account].filter(Boolean).length === 1,
    'Say which import this file belongs to.'
  );
export const statementsQuery = z.object({ account: z.uuid().optional() });
export const filePasswordInput = z.object({
  label: z.string().trim().min(1, 'Enter a name.').max(80),
  // Spaces can be part of a password.
  password: z.string().max(200).nullable(),
  hint: z.string().trim().max(200).nullable(),
});
const loanPaymentKind = z.enum(['emi', 'prepayment']);
/** Nothing for the kind takes back what was said. */
export const loanPaymentInput = z.object({ loanId: z.uuid('Choose a loan.'), kind: loanPaymentKind.nullable() });
export const entryInput = z.object({
  id: z.uuid().optional(),
  type: z.enum(['expense', 'income', 'transfer']),
  accountId: z.uuid('Choose an account.'),
  category: z.string().max(80).optional(),
  parts: z
    .array(z.object({ category: z.string().max(80), amount: paise.positive('Enter an amount above zero.') }))
    .max(20)
    .optional(),
  toAccountId: z.uuid('Choose an account.').optional(),
  amount: paise.positive('Enter an amount above zero.'),
  toAmount: paise.positive('Enter how much arrived.').optional(),
  worth: paise.positive('Enter what it was worth in rupees.').optional(),
  date: day,
  description: z.string().trim().min(1, 'Enter a description.').max(200),
  tags: tagList.optional(),
  loanPayment: loanPaymentKind.optional(),
});
/** With a family, it is paid from an own account but counts as that family's spending. */
export const newEntryInput = entryInput.extend({ familyId: z.uuid('Choose a family space.').optional() });

const rewardAmount = z.number().int().min(0).max(1_000_000_000);
const rewardRate = z.object({ earn: rewardAmount.max(1_000_000), per: paise.positive('Enter an amount above zero.') });
export const rewardPlanInput = rewardRate.extend({
  kind: z.enum(['cashback', 'points']),
  statementDay: z.number().int().min(1).max(31).nullable(),
  cap: rewardAmount.positive().nullable(),
  pointValue: z.number().int().positive().max(10_000_000).nullable(),
  validMonths: z.number().int().min(1).max(120).nullable(),
  rules: z
    .array(
      rewardRate.extend({
        label: z.string().trim().min(1, 'Give each rate a name.').max(60),
        categories: z.array(z.string().max(80)).max(100),
        texts: z.array(z.string().trim().min(2, 'Use at least two letters for a shop.').max(60)).max(50),
        cap: rewardAmount.positive().nullable(),
        baseAfterCap: z.boolean(),
      })
    )
    .max(30),
});
export const cardTermsInput = z.object({
  statementDay: z.number().int().min(1).max(31).nullable(),
  annualFee: rewardAmount,
  feeDate: day.nullable(),
  skipsUnrewarded: z.boolean(),
  goals: z
    .array(
      z.object({
        kind: z.enum(['fee', 'lounge', 'bonus', 'other']),
        label: z.string().trim().max(80),
        spend: paise.positive('Enter an amount above zero.'),
        period: z.enum(['month', 'quarter', 'year']),
        worth: rewardAmount.nullable(),
      })
    )
    .max(20),
});
export const rewardEntryInput = z.object({
  date: day,
  kind: z.enum(['received', 'used']),
  amount: rewardAmount,
  cycle: day.nullable(),
  expiresOn: day.nullable(),
});
export const rewardsQuery = spaceQuery.extend({ today: day });
export const taxQuery = z.object({
  today: day,
  kind: z.enum(['equity', 'debt']).default('equity'),
  /** In hundredths of a percent. */
  incomeRate: z.coerce.number().int().min(0).max(5000).default(3000),
  used: z.coerce.number().int().min(0).max(1e13).default(0),
  amount: z.coerce.number().int().positive().max(1e15).optional(),
});
export const todayOnlyQuery = z.object({ today: day });
export const bestCardQuery = rewardsQuery.extend({
  category: z.string().max(80).default(''),
  text: z.string().max(200).default(''),
  amount: z.coerce.number().int().positive().max(1e13),
});

export const apiKeyInput = z.object({
  name,
  access: z.enum(['read', 'write']),
  spaceIds: z.array(z.uuid()).min(1, 'Choose at least one space.').max(50),
});
export const cardInput = z.object({ card: cardQuery, period, space: spaceFilter, today: day, compare: z.boolean() });
export const savedDashboard = dashboardInput.extend({ version: z.number().int().min(1) });
