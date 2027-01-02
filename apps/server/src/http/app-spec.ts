import { z } from 'zod';
import * as boards from '@/core/dashboard-input';
import * as answer from '@/http/app-answers';
import * as input from '@/http/input';

// Describes the routes the app itself uses, for apps that log in like a person does. It is written to
// packages/contract/openapi.json with `npm run api:spec`. Only what the mobile app needs is in it. The routes for
// people's own programs, under /api/v1, are described in api/openapi.ts.

type Json = Record<string, unknown>;
type Schema = Json & { properties?: Record<string, Schema>; required?: string[] };

/** The login library checks these itself. Only the fields the app sends are described. */
const signIn = z.object({ email: z.string(), password: z.string() });
const twoFactorCode = z.object({
  code: z.string().describe('From the authenticator app, or one of the backup codes.'),
  trustDevice: z.boolean().optional().describe('Asks this device for no code for 30 days.'),
});

const ownPassword = z.object({ password: z.string().describe('Asked again, so an unlocked phone is not enough.') });
const passwordChange = z.object({
  currentPassword: z.string(),
  newPassword: z.string().describe('At least 10 characters.'),
  revokeOtherSessions: z.boolean().describe('Logs out every other device.'),
});
const passkeyRemoval = z.object({ id: z.string(), password: z.string() });

/** Names of what is sent. Generated clients use them for their classes, so do not change one. */
const inputNames = z.registry<{ id: string }>();
const { transactionQuery, entryInput } = input;
inputNames
  .add(signIn, { id: 'SignIn' })
  .add(ownPassword, { id: 'OwnPassword' })
  .add(passwordChange, { id: 'PasswordChange' })
  .add(passkeyRemoval, { id: 'PasskeyRemoval' })
  .add(input.profileInput, { id: 'ProfileInput' })
  .add(input.exportQuery, { id: 'ExportQuery' })
  .add(twoFactorCode, { id: 'TwoFactorCode' })
  .add(input.newEntryInput, { id: 'NewTransactionInput' })
  .add(entryInput, { id: 'TransactionInput' })
  .add(entryInput.shape.parts.unwrap().element, { id: 'EntryPartInput' })
  .add(entryInput.shape.type, { id: 'EntryType' })
  .add(entryInput.shape.loanPayment.unwrap(), { id: 'LoanPaymentKind' })
  .add(transactionQuery.shape.type.unwrap(), { id: 'EntryTypeFilter' })
  .add(transactionQuery.shape.sort.unwrap(), { id: 'SortKey' })
  .add(transactionQuery.shape.direction.unwrap(), { id: 'SortDirection' })
  .add(transactionQuery.shape.only.unwrap().in.options[0], { id: 'TransactionMark' })
  .add(input.budgetInput, { id: 'BudgetInput' })
  .add(input.historyQuery.shape.range.unwrap(), { id: 'ChartRange' })
  .add(input.historyQuery.shape.of.unwrap(), { id: 'WorthOf' })
  .add(input.billInput, { id: 'BillInput' })
  .add(input.billInput.shape.kind, { id: 'BillKind' })
  .add(input.billInput.shape.frequency, { id: 'Frequency' })
  .add(input.paymentInput, { id: 'PaymentInput' })
  .add(input.dueDateInput, { id: 'DueDateInput' })
  .add(input.purchaseInput, { id: 'PurchaseInput' })
  .add(input.newGoalInput, { id: 'NewGoalInput' })
  .add(input.goalInput, { id: 'GoalInput' })
  .add(input.finishedInput, { id: 'FinishedInput' })
  .add(input.goalEntryInput, { id: 'GoalEntryInput' })
  .add(input.assetInput, { id: 'AssetInput' })
  .add(input.assetInput.shape.target, { id: 'AssetTarget' })
  .add(input.assetInput.shape.kind, { id: 'AssetKind' })
  .add(input.assetDetailsInput, { id: 'AssetDetailsInput' })
  .add(input.assetValueInput, { id: 'AssetValueInput' })
  .add(input.closeInput, { id: 'CloseInput' })
  .add(input.closeInput.shape.payout.unwrap(), { id: 'PayoutInput' })
  .add(input.handInput, { id: 'HandInput' })
  .add(input.handInput.shape.target, { id: 'HandTarget' })
  .add(input.handInput.shape.entry, { id: 'HandEntryInput' })
  .add(input.pricesInput, { id: 'PricesInput' })
  .add(input.pricesInput.shape.prices.element, { id: 'PriceInput' })
  .add(input.taxQuery.shape.kind.unwrap(), { id: 'TaxKind' })
  .add(input.loanPaymentInput, { id: 'LoanPaymentInput' })
  .add(input.prepaymentInput, { id: 'PrepaymentInput' })
  .add(input.prepaymentInput.shape.keep, { id: 'PrepaymentKeep' })
  .add(input.accountInput, { id: 'AccountInput' })
  .add(input.accountInput.shape.kind, { id: 'NewAccountKind' })
  .add(input.accountInput.shape.currency.unwrap(), { id: 'CurrencyCode' })
  .add(input.rateInput, { id: 'RateInput' })
  .add(input.lockInput, { id: 'LockInput' })
  .add(input.cashInput, { id: 'CashInput' })
  .add(input.endingsInput, { id: 'EndingsInput' })
  .add(input.vaultInput, { id: 'VaultInput' })
  .add(input.vaultFieldsInput, { id: 'VaultFieldsInput' })
  .add(input.cardType, { id: 'CardType' })
  .add(input.vaultSharesInput, { id: 'VaultSharesInput' })
  .add(input.vaultSharesInput.shape.shares.element, { id: 'VaultShareInput' })
  .add(input.rewardPlanInput, { id: 'RewardPlanInput' })
  .add(input.rewardPlanInput.shape.kind, { id: 'RewardKind' })
  .add(input.rewardPlanInput.shape.rules.element, { id: 'RewardRuleInput' })
  .add(input.cardTermsInput, { id: 'CardTermsInput' })
  .add(input.cardTermsInput.shape.goals.element, { id: 'CardGoalInput' })
  .add(input.cardTermsInput.shape.goals.element.shape.kind, { id: 'CardGoalKind' })
  .add(input.cardTermsInput.shape.goals.element.shape.period, { id: 'CardGoalPeriod' })
  .add(input.rewardEntryInput, { id: 'RewardEntryInput' })
  .add(input.rewardEntryInput.shape.kind, { id: 'RewardEntryKind' })
  .add(input.groupInput, { id: 'GroupInput' })
  .add(input.companyInput, { id: 'CompanyInput' })
  .add(input.spaceInput, { id: 'NameInput' })
  .add(input.sharedInput, { id: 'SharedEntryInput' })
  .add(input.sharedInput.options[0].shape.split, { id: 'SplitInput' })
  .add(input.sharedInput.options[0].shape.split.options[1].shape.parts.element, { id: 'SplitPartInput' })
  .add(input.ownMoneyInput, { id: 'OwnMoneyInput' })
  .add(input.contactInviteInput, { id: 'ContactInviteInput' })
  .add(input.roleInput.shape.role, { id: 'SpaceRole' })
  .add(input.inviteInput, { id: 'InviteInput' })
  .add(input.inviteInput.shape.target.unwrap(), { id: 'InviteTarget' })
  .add(input.familyInput, { id: 'FamilyInput' })
  .add(input.newSpaceInput, { id: 'NewSpaceInput' })
  .add(input.newSpaceInput.shape.members.unwrap().element, { id: 'NewMemberInput' })
  .add(input.roleInput, { id: 'RoleInput' })
  .add(input.answerInput, { id: 'AnswerInput' })
  .add(input.tokenInput, { id: 'TokenInput' })
  .add(input.connectInput, { id: 'ConnectInput' })
  .add(input.handoverPlanInput, { id: 'HandoverPlanInput' })
  .add(input.handoverNoteInput, { id: 'HandoverNoteInput' })
  .add(input.handoverNoteInput.shape.fields, { id: 'HandoverFieldsInput' })
  .add(input.handoverTrusteeInput, { id: 'HandoverTrusteeInput' })
  .add(input.handoverAnswerInput, { id: 'HandoverAnswerInput' })
  .add(input.reportQuery.shape.period.unwrap(), { id: 'ReportPeriod' })
  .add(input.findingInput, { id: 'FindingInput' })
  .add(input.savingsRateInput, { id: 'SavingsRateInput' })
  .add(input.cardInput, { id: 'CardQuestionInput' })
  .add(boards.cardQuery, { id: 'CardQueryInput' })
  .add(boards.dashboardInput, { id: 'DashboardInput' })
  .add(input.savedDashboard, { id: 'SavedDashboardInput' })
  .add(boards.card, { id: 'DashboardCardInput' })
  .add(boards.period, { id: 'DashboardPeriod' })
  .add(boards.dashboardInput.shape.width.unwrap(), { id: 'DashboardWidth' })
  .add(boards.dashboardInput.shape.spacing.unwrap(), { id: 'DashboardSpacing' })
  .add(boards.card.shape.source.unwrap(), { id: 'CardSource' })
  .add(boards.card.shape.measure.unwrap(), { id: 'CardMeasure' })
  .add(boards.card.shape.group.unwrap(), { id: 'CardGroup' })
  .add(boards.card.shape.split.unwrap().unwrap(), { id: 'CardSplit' })
  .add(boards.card.shape.look.unwrap(), { id: 'CardLook' })
  .add(input.reviewInput, { id: 'ReviewInput' })
  .add(input.placeInput, { id: 'PlaceInput' })
  .add(input.filePasswordInput, { id: 'FilePasswordInput' })
  .add(input.scanInput, { id: 'PictureInput' })
  .add(input.readPartInput, { id: 'ReadPartInput' })
  .add(input.previewInput, { id: 'PreviewInput' })
  .add(input.importInput, { id: 'ImportInput' })
  .add(input.importInput.shape.mapping, { id: 'StatementMapping' })
  .add(input.importInput.shape.mapping.shape.dateOrder, { id: 'DateOrder' })
  .add(input.importInput.shape.choices.element, { id: 'ImportChoiceInput' })
  .add(input.importInput.shape.choices.element.shape.action, { id: 'ImportAction' })
  .add(input.importInput.shape.choices.element.shape.target.unwrap(), { id: 'ImportTargetInput' })
  .add(input.suggestInput, { id: 'SuggestInput' })
  .add(input.newPlace, { id: 'NewPlaceInput' })
  .add(input.newStatementAccount, { id: 'NewStatementAccountInput' })
  .add(input.newStatementAccount.shape.kind, { id: 'StatementAccountKind' })
  .add(input.casInput, { id: 'CasInput' })
  .add(input.casImportInput, { id: 'CasImportInput' })
  .add(input.dematRows, { id: 'DematRowsInput' })
  .add(input.dematInput, { id: 'DematInput' })
  .add(input.tradesInput, { id: 'TradesInput' })
  .add(input.tradesInput.shape.extras.element, { id: 'StockExtraInput' })
  .add(input.tradesImportInput, { id: 'TradesImportInput' })
  .add(input.tradesImportInput.shape.mapping, { id: 'TradeMapping' })
  .add(input.suggestInput.shape.kind, { id: 'CategoryKind' })
  .add(input.walletFileInput, { id: 'WalletFileInput' })
  .add(input.walletChoices, { id: 'WalletChoicesInput' })
  .add(input.walletInput, { id: 'WalletInput' })
  .add(input.walletChoices.shape.accounts.element, { id: 'WalletAccountInput' })
  .add(input.walletChoices.shape.accounts.element.shape.to.unwrap(), { id: 'WalletTargetInput' })
  .add(input.newWalletAccount, { id: 'NewWalletAccountInput' })
  .add(input.newWalletAccount.shape.kind, { id: 'NewWalletKind' })
  .add(input.walletChoices.shape.categories.element, { id: 'WalletCategoryInput' })
  .add(input.brokerInput, { id: 'BrokerInput' })
  .add(input.brokerLoginInput, { id: 'BrokerLoginInput' })
  .add(input.brokerReadInput, { id: 'BrokerReadInput' })
  .add(input.brokerCountInput, { id: 'BrokerCountInput' })
  .add(input.brokerCountInput.shape.holdings.element, { id: 'BrokerHoldingInput' })
  .add(input.gmailInput, { id: 'GmailInput' })
  .add(input.gmailAnswer, { id: 'GmailAnswerInput' })
  .add(input.categoryInput, { id: 'CategoryInput' })
  .add(input.categoryChange, { id: 'CategoryChangeInput' })
  .add(input.ruleInput, { id: 'RuleInput' })
  .add(input.trialInput, { id: 'TrialInput' })
  .add(input.tagInput, { id: 'TagInput' })
  .add(input.messageKeyInput, { id: 'MessageKeyInput' })
  .add(input.notificationQuery, { id: 'NotificationQuery' })
  .add(input.changesQuery, { id: 'ChangesQuery' })
  .add(input.readInput, { id: 'ReadInput' })
  .add(input.mutedInput.shape.muted.element, { id: 'NotificationCategory' })
  .add(input.changesQuery.shape.via.unwrap(), { id: 'ChangedVia' })
  .add(input.connectionInput.shape.access, { id: 'AiAccess' })
  .add(input.apiKeyInput.shape.access, { id: 'ApiAccess' })
  .add(input.mutedInput, { id: 'MutedInput' })
  .add(input.reminderInput, { id: 'ReminderInput' })
  .add(input.connectionInput, { id: 'AiConnectionInput' })
  .add(input.decisionInput, { id: 'DecisionInput' })
  .add(input.apiKeyInput, { id: 'ApiKeyInput' })
  .add(input.closeStatementInput, { id: 'CloseStatementInput' })
  // These become single parameters, not classes.
  .add(input.fileQuery, { id: 'FileQuery' })
  .add(input.statementQuery, { id: 'StatementQuery' })
  .add(input.statementsQuery, { id: 'StatementsQuery' })
  .add(input.reportQuery, { id: 'ReportQuery' })
  .add(input.pageQuery, { id: 'PageQuery' })
  .add(input.betweenQuery, { id: 'BetweenQuery' })
  .add(input.rewardsQuery, { id: 'RewardsQuery' })
  .add(input.bestCardQuery, { id: 'BestCardQuery' })
  .add(input.dayQuery, { id: 'DayQuery' })
  .add(input.taxQuery, { id: 'TaxQuery' })
  .add(input.todayOnlyQuery, { id: 'TodayOnlyQuery' })
  .add(input.spaceQuery, { id: 'SpaceQuery' })
  .add(input.homeProofQuery, { id: 'HomeProofQuery' })
  .add(input.todayQuery, { id: 'TodayQuery' })
  .add(input.usualQuery, { id: 'UsualQuery' })
  .add(input.calendarQuery, { id: 'CalendarQuery' })
  .add(input.milestonesQuery, { id: 'MilestonesQuery' })
  .add(input.historyQuery, { id: 'HistoryQuery' })
  .add(transactionQuery, { id: 'TransactionQuery' });

/** What the checks alone do not say. */
const FIELD_NOTES: Record<string, string> = {
  id: 'Made by the app, as a UUID. Sending the same one again does not add the transaction twice.',
  accountId: 'Where the money comes from, or arrives for income.',
  category: 'Name of a category in the space of the account. For an expense or income.',
  parts: 'Divides it over several categories. They have to add up to the amount.',
  toAccountId: 'Where moved money arrives. Only for a transfer.',
  amount: 'Whole units of the smallest coin of the account, such as paise. Never negative.',
  toAmount: 'What arrived, in the smallest coin of that account. Only when the two currencies differ.',
  worth: 'What it was worth in rupees, as whole paise. Only for an account in another currency.',
  familyId: 'The family it was paid for from an own account.',
};
const QUERY_NOTES: Record<string, string> = {
  space: '`all`, or the id of a space.',
  user: 'The id of the person whose key is used.',
  nonce: 'Random, and new for every question. 16 to 64 letters and digits.',
  today: 'The day it is where the person is, as YYYY-MM-DD.',
  from: 'First day to include, as YYYY-MM-DD.',
  to: 'Last day to include, as YYYY-MM-DD.',
  category: 'Only these categories, by their exact names.',
  account: 'Only these accounts by their ids, on either side.',
  min: 'Smallest amount in whole paise, whether money came or went.',
  max: 'Largest amount in whole paise, whether money came or went.',
  only: 'Only what is special in one of these ways.',
  tag: 'Only with one of these tags.',
  review: 'Only what still waits for a look.',
  searchCategories: 'Categories that fit the search too, separated by commas.',
  page: 'Counted from 1.',
  month: 'As YYYY-MM.',
  week: 'Any day of a week, to see that week instead of the month.',
  everyday: 'Counts usual spending without bills too.',
  months: 'How many months back, when no `range` is given.',
  range: 'Days spread evenly over this time, instead of whole months.',
  of: 'Everything, or only investments or loans.',
  holding: 'Only this fund or stock, by its id.',
  incomeRate: 'Income tax rate in hundredths of a percent, for debt funds.',
  used: 'Long-term gains already taken this financial year, in whole paise.',
  amount: 'In whole paise.',
  friend: 'The `key` of a friend.',
  name: 'What the file is called.',
  import: 'The import it belongs to, by its id.',
  holdings: 'The import of holdings it belongs to, by its id.',
};

/** Leaves out what clients trip over, without saying anything that is not true. */
function tidy({ zodSchema, jsonSchema }: { zodSchema: z.core.$ZodTypes; jsonSchema: Json }): void {
  oneObject(jsonSchema);
  // Such as `all`, or the id of a space.
  const choices = jsonSchema.anyOf as Schema[] | undefined;
  if (!('default' in jsonSchema) && choices?.every(choice => choice.type === 'string')) {
    delete jsonSchema.anyOf;
    jsonSchema.type = 'string';
  }
  const description = (zodSchema as unknown as z.ZodType).description;
  if (description) jsonSchema.description = description;
  // An app that is older than its server has to accept fields it does not know.
  if (jsonSchema.additionalProperties === false) delete jsonSchema.additionalProperties;
  // Which keys there are changes between versions.
  if (zodSchema._zod.def.type === 'record') {
    delete jsonSchema.required;
    delete jsonSchema.propertyNames;
  }
  // Dart would make a moment in a timezone out of a day, and could then send the day before.
  if (jsonSchema.format === 'date') {
    delete jsonSchema.format;
    jsonSchema.pattern = '^\\d{4}-\\d{2}-\\d{2}$';
  } else if (jsonSchema.format) delete jsonSchema.pattern;
  if (jsonSchema.format === 'date-time') {
    delete jsonSchema.format;
    jsonSchema.description = 'A moment, as an ISO date and time in UTC.';
  }
  // 3.0 says it in another word.
  if (jsonSchema.contentEncoding) {
    delete jsonSchema.contentEncoding;
    jsonSchema.format = 'byte';
    delete jsonSchema.pattern;
  }
  if (jsonSchema.type === 'integer') {
    jsonSchema.format = 'int64';
    if (jsonSchema.minimum === Number.MIN_SAFE_INTEGER) delete jsonSchema.minimum;
    if (jsonSchema.maximum === Number.MAX_SAFE_INTEGER) delete jsonSchema.maximum;
  }
}

/**
 * Either one kind of object or another, as one object with the fields of both. Only what both need is required.
 * Generators for Dart do not understand a choice between two.
 */
function oneObject(jsonSchema: Json): void {
  const choices = (jsonSchema.anyOf ?? jsonSchema.oneOf) as Schema[] | undefined;
  if (!choices?.every(choice => choice.type === 'object' && choice.properties)) return;
  delete jsonSchema.anyOf;
  delete jsonSchema.oneOf;
  jsonSchema.type = 'object';
  const properties = Object.assign({}, ...choices.map(choice => choice.properties)) as Record<string, Schema>;
  // A word that says which kind it is differs between them.
  for (const name of Object.keys(properties)) {
    const given = choices.map(choice => (choice.properties as Record<string, Schema | undefined>)[name]);
    const fields = given.filter(field => field !== undefined);
    if (fields.length < 2 || !fields.every(field => field.enum)) continue;
    const words = [...new Set(fields.flatMap(field => field.enum as string[]))];
    properties[name] = { type: 'string', description: `One of ${words.join(', ')}.` };
  }
  jsonSchema.properties = properties;
  const required = choices[0]!.required?.filter(name => choices.every(choice => choice.required?.includes(name)));
  if (required?.length) jsonSchema.required = required;
}

const refTo = (id: string) => `#/components/schemas/${id}`;

function schemasOf(names: typeof inputNames, io: 'input' | 'output'): Record<string, Schema> {
  const { schemas } = z.toJSONSchema(names, { target: 'openapi-3.0', io, uri: refTo, override: tidy });
  for (const schema of Object.values<Json>(schemas)) {
    delete schema.$schema;
    delete schema.$id;
    delete schema.id;
  }
  return schemas as Record<string, Schema>;
}

const nameOf = (type: z.ZodType): string => {
  const id = answer.answerNames.get(type)?.id ?? inputNames.get(type)?.id;
  if (!id) throw new Error('Everything that is sent or answered needs a name.');
  return id;
};
const contentOf = (type: z.ZodType) => {
  const schema =
    type instanceof z.ZodArray
      ? { type: 'array', items: { $ref: refTo(nameOf(type.element as z.ZodType)) } }
      : { $ref: refTo(nameOf(type)) };
  return { 'application/json': { schema } };
};

/** One value or several is the same to the server. A client only needs the list. */
function parameterOf(name: string, field: z.ZodType, schema: Schema, required: boolean) {
  const choices = schema.anyOf as Schema[] | undefined;
  const list = choices?.find(choice => choice.type === 'array');
  let shape: Json = schema;
  if (list) shape = list;
  else if (choices) shape = { type: 'string', ...('default' in schema && { default: schema.default }) };
  else {
    // A switch arrives as the word true or false, which is how clients send a boolean here.
    const usual = field.safeParse(undefined).data;
    if (typeof usual === 'boolean') shape = { type: 'boolean', default: usual };
  }
  return {
    name,
    in: 'query',
    description: QUERY_NOTES[name],
    required,
    ...(list && { style: 'form', explode: true }),
    schema: shape,
  };
}

const TAGS = [
  'Server',
  'Login',
  'Spaces',
  'Accounts',
  'Transactions',
  'Planning',
  'Wealth',
  'Vault',
  'Rewards',
  'Splitting',
  'Handover',
  'Insights',
  'Review',
  'Files',
  'Imports',
  'Brokers',
  'Mail',
  'Person',
  'Assistants',
] as const;

export interface Operation {
  /** Name of the method in generated clients, so it never changes. */
  id: string;
  method: 'get' | 'post' | 'put' | 'patch' | 'delete';
  path: string;
  tag: (typeof TAGS)[number];
  summary: string;
  description?: string;
  isPublic?: boolean;
  query?: z.ZodObject;
  body?: z.ZodType;
  /** The file itself is the body, as plain bytes. */
  sendsFile?: boolean;
  status: 200 | 201 | 204;
  /** Left out when there is nothing in the answer the app should use. */
  answer?: z.ZodType;
  /** The answer is a file of this type, such as a picture. */
  file?: string;
  errors: number[];
}

const SECOND_STEP = 'Needs the cookies of the first step. The new cookie in the answer is the login.';

export const OPERATIONS: Operation[] = [
  {
    id: 'getServerStatus',
    method: 'get',
    path: '/api/status',
    tag: 'Server',
    summary: 'Whether a RicheButler server answers here, and is set up',
    isPublic: true,
    status: 200,
    answer: answer.serverStatus,
    errors: [],
  },
  {
    id: 'getHomeProof',
    method: 'get',
    path: '/api/home-proof',
    tag: 'Server',
    summary: 'Shows a phone in the home network that this is its server, before it sends the login',
    description: 'Only answers requests that stayed inside a private network.',
    isPublic: true,
    query: input.homeProofQuery,
    status: 200,
    answer: answer.homeProof,
    errors: [400, 403],
  },
  {
    id: 'getHomeKey',
    method: 'get',
    path: '/api/home-key',
    tag: 'Server',
    summary: 'The key with which a phone recognises this server in the home network',
    status: 200,
    answer: answer.homeKey,
    errors: [401, 403],
  },
  {
    id: 'signIn',
    method: 'post',
    path: '/api/auth/sign-in/email',
    tag: 'Login',
    summary: 'Sign in with email and password',
    description: 'The cookie in the answer is the login, unless a code is needed too.',
    isPublic: true,
    body: signIn,
    status: 200,
    answer: answer.signInAnswer,
    errors: [400, 401, 403, 429],
  },
  {
    id: 'verifyTwoFactorCode',
    method: 'post',
    path: '/api/auth/two-factor/verify-totp',
    tag: 'Login',
    summary: 'Second step of signing in, with a code from an authenticator app',
    description: SECOND_STEP,
    isPublic: true,
    body: twoFactorCode,
    status: 200,
    errors: [400, 401, 403, 429],
  },
  {
    id: 'verifyBackupCode',
    method: 'post',
    path: '/api/auth/two-factor/verify-backup-code',
    tag: 'Login',
    summary: 'Second step of signing in, with a backup code',
    description: `${SECOND_STEP} Each code works once.`,
    isPublic: true,
    body: twoFactorCode,
    status: 200,
    errors: [400, 401, 403, 429],
  },
  {
    id: 'signOut',
    method: 'post',
    path: '/api/auth/sign-out',
    tag: 'Login',
    summary: 'End this login',
    isPublic: true,
    status: 200,
    errors: [403],
  },
  {
    id: 'getMe',
    method: 'get',
    path: '/api/me',
    tag: 'Login',
    summary: 'Who is signed in, their spaces, and which parts of the app are on',
    status: 200,
    answer: answer.me,
    errors: [401],
  },
  {
    id: 'getPicture',
    method: 'get',
    path: '/api/pictures/{userId}',
    tag: 'Login',
    summary: 'The picture of a person, as JPG, PNG or WebP',
    description: 'Of the person asking, or of someone they share a space or group with. Missing when there is none.',
    status: 200,
    file: 'image/*',
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listCategories',
    method: 'get',
    path: '/api/spaces/{id}/categories/all',
    tag: 'Spaces',
    summary: 'Categories of a space with their pictures, also hidden ones',
    status: 200,
    answer: answer.categories,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listCategoryNames',
    method: 'get',
    path: '/api/spaces/{id}/categories',
    tag: 'Spaces',
    summary: 'Names of the categories that are offered for a new transaction',
    status: 200,
    answer: answer.categoryNames,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listAccounts',
    method: 'get',
    path: '/api/accounts',
    tag: 'Accounts',
    summary: 'Accounts and what is in them',
    query: input.spaceQuery,
    status: 200,
    answer: answer.accounts,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'getToday',
    method: 'get',
    path: '/api/today',
    tag: 'Transactions',
    summary: 'What is left this month, what is due, and the newest transactions',
    query: input.todayQuery,
    status: 200,
    answer: answer.todaySummary,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listTransactions',
    method: 'get',
    path: '/api/transactions',
    tag: 'Transactions',
    summary: 'One page of transactions, the newest first',
    query: transactionQuery,
    status: 200,
    answer: answer.transactionPage,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listTags',
    method: 'get',
    path: '/api/tags',
    tag: 'Transactions',
    summary: 'Tags of one space or all of them',
    query: input.spaceQuery,
    status: 200,
    answer: answer.tags,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'addTransaction',
    method: 'post',
    path: '/api/transactions',
    tag: 'Transactions',
    summary: 'Add an expense, income or transfer',
    body: input.newEntryInput,
    status: 201,
    answer: answer.created,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'updateTransaction',
    method: 'put',
    path: '/api/transactions/{id}',
    tag: 'Transactions',
    summary: 'Replace a transaction',
    description: 'Send every field again, also those that stay the same. Only tags stay when they are left out.',
    body: entryInput,
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'deleteTransaction',
    method: 'delete',
    path: '/api/transactions/{id}',
    tag: 'Transactions',
    summary: 'Delete a transaction',
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'listBudgets',
    method: 'get',
    path: '/api/budgets',
    tag: 'Planning',
    summary: 'Budgets, with what was spent this month',
    query: input.todayQuery,
    status: 200,
    answer: answer.budgets,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listUsualSpending',
    method: 'get',
    path: '/api/budgets/usual',
    tag: 'Planning',
    summary: 'What usually goes into each category in a month, to help choose a budget',
    query: input.usualQuery,
    status: 200,
    answer: answer.usualSpendings,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'setBudget',
    method: 'put',
    path: '/api/budgets',
    tag: 'Planning',
    summary: 'Set the monthly budget of a category, or of everything',
    description:
      'Replaces the one there is for the same. Here, a `category` of null is right: it stands for everything.',
    body: input.budgetInput,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'removeBudget',
    method: 'delete',
    path: '/api/budgets/{id}',
    tag: 'Planning',
    summary: 'Remove a budget',
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listMembers',
    method: 'get',
    path: '/api/spaces/{id}/members',
    tag: 'Spaces',
    summary: 'Who is in a space',
    status: 200,
    answer: answer.members,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listBills',
    method: 'get',
    path: '/api/bills',
    tag: 'Planning',
    summary: 'Bills, SIPs and expected income',
    query: input.spaceQuery,
    status: 200,
    answer: answer.bills,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'addBill',
    method: 'post',
    path: '/api/bills',
    tag: 'Planning',
    summary: 'Add a bill, SIP or expected income',
    description: 'A SIP or card payment needs `toAccountId`, and everything else a `category`.',
    body: input.billInput,
    status: 201,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'updateBill',
    method: 'put',
    path: '/api/bills/{id}',
    tag: 'Planning',
    summary: 'Replace a bill',
    body: input.billInput,
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'removeBill',
    method: 'delete',
    path: '/api/bills/{id}',
    tag: 'Planning',
    summary: 'Remove a bill',
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'restoreBill',
    method: 'post',
    path: '/api/bills/{id}/restore',
    tag: 'Planning',
    summary: 'Bring back a bill that was removed',
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listBillMatches',
    method: 'get',
    path: '/api/bills/{id}/matches',
    tag: 'Planning',
    summary: 'Transactions that look like the next payment',
    status: 200,
    answer: answer.billMatches,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'payBill',
    method: 'post',
    path: '/api/bills/{id}/pay',
    tag: 'Planning',
    summary: 'Mark the payment of a day as done',
    description:
      'Either with `transactionId` for one that is there already, or with `amount`, `date` and `accountId` to add one.',
    body: input.paymentInput,
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'skipPayment',
    method: 'post',
    path: '/api/bills/{id}/skip',
    tag: 'Planning',
    summary: 'Skip the payment of a day',
    body: input.dueDateInput,
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'undoPayment',
    method: 'post',
    path: '/api/bills/{id}/undo',
    tag: 'Planning',
    summary: 'Take back the last payment or skip',
    body: input.dueDateInput,
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'getCalendar',
    method: 'get',
    path: '/api/calendar',
    tag: 'Planning',
    summary: 'What came, what is planned, and whether it is enough',
    query: input.calendarQuery,
    status: 200,
    answer: answer.calendar,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listMilestones',
    method: 'get',
    path: '/api/calendar/milestones',
    tag: 'Planning',
    summary: 'What was achieved, such as a loan that is paid off',
    query: input.milestonesQuery,
    status: 200,
    answer: answer.milestones,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'checkPurchase',
    method: 'post',
    path: '/api/calendar/purchase',
    tag: 'Planning',
    summary: 'Try out a purchase next to everything that is planned. Changes nothing',
    body: input.purchaseInput,
    status: 200,
    answer: answer.purchaseCheck,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listGoals',
    method: 'get',
    path: '/api/goals',
    tag: 'Planning',
    summary: 'Goals and what is saved for them',
    query: input.todayQuery,
    status: 200,
    answer: answer.goals,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'addGoal',
    method: 'post',
    path: '/api/goals',
    tag: 'Planning',
    summary: 'Add a goal',
    body: input.newGoalInput,
    status: 201,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'updateGoal',
    method: 'put',
    path: '/api/goals/{id}',
    tag: 'Planning',
    summary: 'Replace a goal',
    body: input.goalInput,
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'finishGoal',
    method: 'put',
    path: '/api/goals/{id}/finished',
    tag: 'Planning',
    summary: 'Mark a goal as finished, or open it again',
    body: input.finishedInput,
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'removeGoal',
    method: 'delete',
    path: '/api/goals/{id}',
    tag: 'Planning',
    summary: 'Delete a goal and what was put aside by hand',
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listGoalEntries',
    method: 'get',
    path: '/api/goals/{id}/entries',
    tag: 'Planning',
    summary: 'What was put aside by hand',
    status: 200,
    answer: answer.goalEntries,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'addGoalEntry',
    method: 'post',
    path: '/api/goals/{id}/entries',
    tag: 'Planning',
    summary: 'Write down what was put aside or taken out',
    body: input.goalEntryInput,
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'removeGoalEntry',
    method: 'delete',
    path: '/api/goals/{id}/entries/{entryId}',
    tag: 'Planning',
    summary: 'Remove what was put aside by hand',
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'getNetWorth',
    method: 'get',
    path: '/api/net-worth',
    tag: 'Wealth',
    summary: 'What is owned and what is owed, by kind',
    query: input.spaceQuery,
    status: 200,
    answer: answer.netWorth,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'getNetWorthHistory',
    method: 'get',
    path: '/api/net-worth/history',
    tag: 'Wealth',
    summary: 'What everything was worth over time',
    query: input.historyQuery,
    status: 200,
    answer: answer.netWorthPoints,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listAssets',
    method: 'get',
    path: '/api/assets',
    tag: 'Wealth',
    summary: 'Deposits, property, loans and everything else whose value is typed in',
    query: input.spaceQuery,
    status: 200,
    answer: answer.assets,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'addAsset',
    method: 'post',
    path: '/api/assets',
    tag: 'Wealth',
    summary: 'Add something owned or a loan',
    description: 'The `target` is either an account that holds nothing yet, or a new one.',
    body: input.assetInput,
    status: 201,
    answer: answer.createdAsset,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'updateAsset',
    method: 'put',
    path: '/api/assets/{id}',
    tag: 'Wealth',
    summary: 'Replace the kind, rate and dates',
    body: input.assetDetailsInput,
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'removeAsset',
    method: 'delete',
    path: '/api/assets/{id}',
    tag: 'Wealth',
    summary: 'Remove what is known about it. Its account stays',
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'listAssetValues',
    method: 'get',
    path: '/api/assets/{id}/values',
    tag: 'Wealth',
    summary: 'Every value someone entered, the newest first',
    status: 200,
    answer: answer.assetValues,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'setAssetValue',
    method: 'post',
    path: '/api/assets/{id}/values',
    tag: 'Wealth',
    summary: 'Enter what it is worth, or still owed, on a day',
    body: input.assetValueInput,
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'removeAssetValue',
    method: 'delete',
    path: '/api/assets/{id}/values/{date}',
    tag: 'Wealth',
    summary: 'Remove the value of a day',
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'closeAsset',
    method: 'post',
    path: '/api/assets/{id}/close',
    tag: 'Wealth',
    summary: 'Mark it as closed or paid off',
    body: input.closeInput,
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'reopenAsset',
    method: 'post',
    path: '/api/assets/{id}/reopen',
    tag: 'Wealth',
    summary: 'Take closing back',
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'getPortfolio',
    method: 'get',
    path: '/api/investments',
    tag: 'Wealth',
    summary: 'Mutual funds and stocks, and what everything invested is worth',
    query: input.spaceQuery,
    status: 200,
    answer: answer.portfolio,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listHoldingEntries',
    method: 'get',
    path: '/api/investments/holdings/{id}',
    tag: 'Wealth',
    summary: 'Purchases, sales and payouts of a fund or stock',
    status: 200,
    answer: answer.holdingEntries,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'getHoldingTax',
    method: 'get',
    path: '/api/investments/holdings/{id}/tax',
    tag: 'Wealth',
    summary: 'What selling now would cost in tax. An estimate',
    query: input.taxQuery,
    status: 200,
    answer: answer.taxEstimate,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'addHoldingEntry',
    method: 'post',
    path: '/api/investments/entries',
    tag: 'Wealth',
    summary: 'Add a purchase, sale, split, bonus or dividend by hand',
    description:
      'The `target` is either a `holdingId`, or an `accountId` and `symbol` for a new stock. Buying and selling need `units` and `price`, a split or bonus `from` and `to`, and a payout the `amount`.',
    body: input.handInput,
    status: 201,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'removeHoldingEntry',
    method: 'delete',
    path: '/api/investments/holdings/{id}/entries/{entryId}',
    tag: 'Wealth',
    summary: 'Remove what was added by hand',
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'setPrices',
    method: 'put',
    path: '/api/investments/prices',
    tag: 'Wealth',
    summary: 'Enter prices of stocks',
    body: input.pricesInput,
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listLoans',
    method: 'get',
    path: '/api/loans',
    tag: 'Wealth',
    summary: 'Loans, what they still cost, and what could be paid extra',
    query: input.todayQuery,
    status: 200,
    answer: answer.loansPage,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listLoanSteps',
    method: 'get',
    path: '/api/loans/{id}/steps',
    tag: 'Wealth',
    summary: 'Every EMI that is still to come',
    query: input.todayOnlyQuery,
    status: 200,
    answer: answer.loanSteps,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listLoanPayments',
    method: 'get',
    path: '/api/loans/{id}/payments',
    tag: 'Wealth',
    summary: 'What was paid into a loan',
    status: 200,
    answer: answer.loanPayments,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'checkPrepayment',
    method: 'post',
    path: '/api/loans/{id}/prepayment',
    tag: 'Wealth',
    summary: 'What paying extra would save. Changes nothing',
    body: input.prepaymentInput,
    status: 200,
    answer: answer.prepaymentAnswer,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'setLoanPayment',
    method: 'put',
    path: '/api/transactions/{id}/loan-payment',
    tag: 'Transactions',
    summary: 'Say that a transaction paid a loan, or that it did not',
    description: 'A `kind` of null takes back what was said.',
    body: input.loanPaymentInput,
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'addAccount',
    method: 'post',
    path: '/api/accounts',
    tag: 'Accounts',
    summary: 'Add an account with what is in it',
    description: 'A balance below zero is what someone owes, such as on a card.',
    body: input.accountInput,
    answer: answer.added,
    status: 201,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listCurrencies',
    method: 'get',
    path: '/api/currencies',
    tag: 'Accounts',
    summary: 'Currencies an account can have, and their newest daily rates',
    answer: answer.currencies,
    status: 200,
    errors: [401, 403],
  },
  {
    id: 'setAccountRate',
    method: 'put',
    path: '/api/accounts/{id}/rate',
    tag: 'Accounts',
    summary: 'Change what one unit of the currency of an account is worth',
    body: input.rateInput,
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'getAccountBalance',
    method: 'get',
    path: '/api/accounts/{id}/balance',
    tag: 'Accounts',
    summary: 'What the app has at the end of a day, to compare with the bank',
    query: input.dayQuery,
    answer: answer.reconciliation,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'lockAccount',
    method: 'put',
    path: '/api/accounts/{id}/lock',
    tag: 'Accounts',
    summary: 'Lock everything up to a day on which the app and the bank agree',
    body: input.lockInput,
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'unlockAccount',
    method: 'delete',
    path: '/api/accounts/{id}/lock',
    tag: 'Accounts',
    summary: 'Let older transactions of an account be changed again',
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'setCash',
    method: 'put',
    path: '/api/accounts/{id}/cash',
    tag: 'Accounts',
    summary: 'Set what is in a wallet now',
    body: input.cashInput,
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'setAccountEndings',
    method: 'put',
    path: '/api/accounts/{id}/endings',
    tag: 'Accounts',
    summary: 'Say by which last digits bank messages name an account',
    body: input.endingsInput,
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'listContacts',
    method: 'get',
    path: '/api/contacts',
    tag: 'Spaces',
    summary: 'Everyone this person knows here',
    answer: answer.contacts,
    status: 200,
    errors: [401, 403],
  },
  {
    id: 'listVault',
    method: 'get',
    path: '/api/vault',
    tag: 'Vault',
    summary: 'Saved cards and bank details, without anything secret',
    answer: answer.vault,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'addVaultItem',
    method: 'post',
    path: '/api/vault',
    tag: 'Vault',
    summary: 'Save a card, or the bank details of an account',
    body: input.vaultInput,
    answer: answer.added,
    status: 201,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'updateVaultItem',
    method: 'put',
    path: '/api/vault/{id}',
    tag: 'Vault',
    summary: 'Change a saved card or bank details',
    body: input.vaultInput,
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'removeVaultItem',
    method: 'delete',
    path: '/api/vault/{id}',
    tag: 'Vault',
    summary: 'Delete a saved card or bank details for good',
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'revealVaultItem',
    method: 'post',
    path: '/api/vault/{id}/reveal',
    tag: 'Vault',
    summary: 'Everything that is saved in one of them',
    description: 'Every look is written down, and the owner is told when someone else looks.',
    answer: answer.vaultFields,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'shareVaultItem',
    method: 'put',
    path: '/api/vault/{id}/shares',
    tag: 'Vault',
    summary: 'Say who else may look, and until when',
    description: 'Whoever is left out can no longer see it.',
    body: input.vaultSharesInput,
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listVaultAccess',
    method: 'get',
    path: '/api/vault/{id}/access',
    tag: 'Vault',
    summary: 'Who saved, changed, shared and looked at it',
    answer: answer.vaultAccess,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listRewards',
    method: 'get',
    path: '/api/rewards',
    tag: 'Rewards',
    summary: 'Every credit card, and what it gives back',
    query: input.rewardsQuery,
    answer: answer.rewardCards,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listBestCards',
    method: 'get',
    path: '/api/rewards/best',
    tag: 'Rewards',
    summary: 'Which card gives most for a payment, the best first',
    query: input.bestCardQuery,
    answer: answer.rewardOffers,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'saveRewardPlan',
    method: 'put',
    path: '/api/rewards/{id}',
    tag: 'Rewards',
    summary: 'Save the rates of a card',
    body: input.rewardPlanInput,
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'removeRewardPlan',
    method: 'delete',
    path: '/api/rewards/{id}',
    tag: 'Rewards',
    summary: 'Remove the rates of a card, and what was entered for it',
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'getCardOverview',
    method: 'get',
    path: '/api/rewards/{id}/overview',
    tag: 'Rewards',
    summary: 'The bills of a card, what was spent, and how far its goals are',
    query: input.todayOnlyQuery,
    answer: answer.cardOverview,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'saveCardTerms',
    method: 'put',
    path: '/api/rewards/{id}/terms',
    tag: 'Rewards',
    summary: 'Save the bill day, the yearly fee and the goals of a card',
    body: input.cardTermsInput,
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listRewardCycles',
    method: 'get',
    path: '/api/rewards/{id}/cycles',
    tag: 'Rewards',
    summary: 'What each statement of a card gave',
    query: input.todayOnlyQuery,
    answer: answer.rewardCycles,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listRewardEntries',
    method: 'get',
    path: '/api/rewards/{id}/entries',
    tag: 'Rewards',
    summary: 'What the bank gave and what was used, as people entered it',
    answer: answer.rewardEntries,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'addRewardEntry',
    method: 'post',
    path: '/api/rewards/{id}/entries',
    tag: 'Rewards',
    summary: 'Say what the bank gave, or that points were used',
    body: input.rewardEntryInput,
    answer: answer.added,
    status: 201,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'removeRewardEntry',
    method: 'delete',
    path: '/api/rewards/entries/{id}',
    tag: 'Rewards',
    summary: 'Remove what was entered',
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listGroups',
    method: 'get',
    path: '/api/splitting/groups',
    tag: 'Splitting',
    summary: 'Every group to split in, with what is open',
    answer: answer.splitGroups,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'addGroup',
    method: 'post',
    path: '/api/splitting/groups',
    tag: 'Splitting',
    summary: 'Make a group',
    body: input.groupInput,
    answer: answer.added,
    status: 201,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listFriends',
    method: 'get',
    path: '/api/splitting/friends',
    tag: 'Splitting',
    summary: 'Everyone this person splits with, over all groups',
    answer: answer.friends,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listBetween',
    method: 'get',
    path: '/api/splitting/between',
    tag: 'Splitting',
    summary: 'What one friend and this person paid for each other, the newest first',
    query: input.betweenQuery,
    answer: answer.friendEntries,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'findGroupWith',
    method: 'post',
    path: '/api/splitting/with',
    tag: 'Splitting',
    summary: 'The group of exactly these people. Made when there is none',
    body: input.companyInput,
    answer: answer.added,
    status: 201,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'getGroup',
    method: 'get',
    path: '/api/splitting/groups/{id}',
    tag: 'Splitting',
    summary: 'One group, with its people and who should pay whom',
    answer: answer.splitGroupDetail,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'deleteGroup',
    method: 'delete',
    path: '/api/splitting/groups/{id}',
    tag: 'Splitting',
    summary: 'Delete a group where everyone is settled',
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'addGroupPerson',
    method: 'post',
    path: '/api/splitting/groups/{id}/people',
    tag: 'Splitting',
    summary: 'Add someone by name',
    body: input.spaceInput,
    answer: answer.added,
    status: 201,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'removeGroupPerson',
    method: 'delete',
    path: '/api/splitting/groups/{id}/people/{personId}',
    tag: 'Splitting',
    summary: 'Remove someone without a login',
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'listSharedEntries',
    method: 'get',
    path: '/api/splitting/groups/{id}/entries',
    tag: 'Splitting',
    summary: 'Expenses and payments of a group, the newest first',
    query: input.pageQuery,
    answer: answer.sharedEntries,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'addSharedEntry',
    method: 'post',
    path: '/api/splitting/groups/{id}/entries',
    tag: 'Splitting',
    summary: 'Add an expense that is split, or a payment between two people',
    body: input.sharedInput,
    answer: answer.added,
    status: 201,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'updateSharedEntry',
    method: 'put',
    path: '/api/splitting/entries/{id}',
    tag: 'Splitting',
    summary: 'Change an expense or a payment',
    body: input.sharedInput,
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'deleteSharedEntry',
    method: 'delete',
    path: '/api/splitting/entries/{id}',
    tag: 'Splitting',
    summary: 'Delete an expense or a payment for everyone',
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'restoreSharedEntry',
    method: 'post',
    path: '/api/splitting/entries/{id}/restore',
    tag: 'Splitting',
    summary: 'Take back that it was deleted',
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'listMoneyMatches',
    method: 'get',
    path: '/api/splitting/entries/{id}/matches',
    tag: 'Splitting',
    summary: 'Own transactions that could be this payment',
    answer: answer.moneyMatches,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'recordOwnMoney',
    method: 'put',
    path: '/api/splitting/entries/{id}/money',
    tag: 'Splitting',
    summary: 'Say which own account the money left or reached. Without one, it is left out',
    body: input.ownMoneyInput,
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'forgetOwnMoney',
    method: 'delete',
    path: '/api/splitting/entries/{id}/money',
    tag: 'Splitting',
    summary: 'Take back which own account it was',
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'inviteContact',
    method: 'post',
    path: '/api/contacts/invite',
    tag: 'Spaces',
    summary: 'Invite someone this person knows to a family or group',
    body: input.contactInviteInput,
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'addInvite',
    method: 'post',
    path: '/api/invites',
    tag: 'Spaces',
    summary: 'Make an invite link, or send it by email',
    body: input.inviteInput,
    answer: answer.createdLink,
    status: 201,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'removeMember',
    method: 'delete',
    path: '/api/spaces/{id}/members/{userId}',
    tag: 'Spaces',
    summary: 'Remove someone from a family or group, or leave it',
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'shareWithFamily',
    method: 'put',
    path: '/api/transactions/{id}/family',
    tag: 'Transactions',
    summary: 'Count an own expense for a family',
    body: input.familyInput,
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'takeBackFromFamily',
    method: 'delete',
    path: '/api/transactions/{id}/family',
    tag: 'Transactions',
    summary: 'Make it an own expense again',
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'addSpace',
    method: 'post',
    path: '/api/spaces',
    tag: 'Spaces',
    summary: 'Make a family space, and invite people to it',
    body: input.newSpaceInput,
    answer: answer.space,
    status: 201,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'changeMemberRole',
    method: 'patch',
    path: '/api/spaces/{id}/members/{userId}',
    tag: 'Spaces',
    summary: 'Change what someone may do in a family or group',
    body: input.roleInput,
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'listInvitations',
    method: 'get',
    path: '/api/invitations',
    tag: 'Spaces',
    summary: 'Spaces and groups this person is invited to',
    answer: answer.invitations,
    status: 200,
    errors: [401, 403],
  },
  {
    id: 'answerInvitation',
    method: 'post',
    path: '/api/invitations/{id}',
    tag: 'Spaces',
    summary: 'Join what one was invited to, or not',
    body: input.answerInput,
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'checkLink',
    method: 'post',
    path: '/api/links/check',
    tag: 'Spaces',
    summary: 'What an invite link is for, without using it',
    isPublic: true,
    body: input.tokenInput,
    answer: answer.linkInfo,
    status: 200,
    errors: [400, 404],
  },
  {
    id: 'acceptInvite',
    method: 'post',
    path: '/api/links/accept',
    tag: 'Spaces',
    summary: 'Join with an invite link',
    body: input.tokenInput,
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'listConnectionRequests',
    method: 'get',
    path: '/api/connections',
    tag: 'Spaces',
    summary: 'Who wants to connect, and whom this person asked',
    answer: answer.connectionRequests,
    status: 200,
    errors: [401, 403],
  },
  {
    id: 'askToConnect',
    method: 'post',
    path: '/api/connections',
    tag: 'Spaces',
    summary: 'Ask someone to connect',
    description: 'Answers the same whether or not the email has a login here.',
    body: input.connectInput,
    status: 204,
    errors: [400, 401, 403, 409],
  },
  {
    id: 'answerConnection',
    method: 'post',
    path: '/api/connections/{id}',
    tag: 'Spaces',
    summary: 'Connect with someone who asked, or not',
    body: input.answerInput,
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'takeBackConnection',
    method: 'delete',
    path: '/api/connections/{id}',
    tag: 'Spaces',
    summary: 'Take back an own request to connect',
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'disconnect',
    method: 'delete',
    path: '/api/contacts/{userId}',
    tag: 'Spaces',
    summary: 'End a connection',
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'getHandover',
    method: 'get',
    path: '/api/handover',
    tag: 'Handover',
    summary: 'What the family finds when something happens, and who may ask for it',
    answer: answer.handover,
    status: 200,
    errors: [401, 403],
  },
  {
    id: 'saveHandoverPlan',
    method: 'put',
    path: '/api/handover/plan',
    tag: 'Handover',
    summary: 'Save the letter, and say that all of it is still right',
    body: input.handoverPlanInput,
    status: 204,
    errors: [400, 401, 403],
  },
  {
    id: 'saveHandoverNote',
    method: 'put',
    path: '/api/handover/notes',
    tag: 'Handover',
    summary: 'Write down where the papers of something are',
    body: input.handoverNoteInput,
    answer: answer.added,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'removeHandoverNote',
    method: 'delete',
    path: '/api/handover/notes/{id}',
    tag: 'Handover',
    summary: 'Remove a note',
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'previewHandover',
    method: 'post',
    path: '/api/handover/preview',
    tag: 'Handover',
    summary: 'What the trusted people would see',
    description: 'Every look is written down.',
    answer: answer.handoverContent,
    status: 200,
    errors: [401, 403],
  },
  {
    id: 'saveTrustee',
    method: 'put',
    path: '/api/handover/trustees/{userId}',
    tag: 'Handover',
    summary: 'Trust someone, or change how long they wait',
    body: input.handoverTrusteeInput,
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'removeTrustee',
    method: 'delete',
    path: '/api/handover/trustees/{userId}',
    tag: 'Handover',
    summary: 'Do not trust someone any more',
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'answerHandover',
    method: 'post',
    path: '/api/handover/trustees/{userId}/answer',
    tag: 'Handover',
    summary: 'Let someone who asked read it now, or not',
    body: input.handoverAnswerInput,
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'askForHandover',
    method: 'post',
    path: '/api/handover/from/{userId}/ask',
    tag: 'Handover',
    summary: 'Ask to read what someone wrote down',
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'takeBackHandover',
    method: 'delete',
    path: '/api/handover/from/{userId}/ask',
    tag: 'Handover',
    summary: 'Take back what was asked',
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'readHandover',
    method: 'post',
    path: '/api/handover/from/{userId}/read',
    tag: 'Handover',
    summary: 'Read what someone wrote down, once it is open',
    description: 'Every look is written down.',
    answer: answer.handoverContent,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'getReport',
    method: 'get',
    path: '/api/report',
    tag: 'Insights',
    summary: 'What was spent and received in a month or year',
    description: '`day` is any day of it.',
    query: input.reportQuery,
    answer: answer.spendingReport,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listDashboards',
    method: 'get',
    path: '/api/dashboards',
    tag: 'Insights',
    summary: 'Pages this person put together',
    answer: answer.dashboardNames,
    status: 200,
    errors: [401, 403],
  },
  {
    id: 'addDashboard',
    method: 'post',
    path: '/api/dashboards',
    tag: 'Insights',
    summary: 'Add one',
    body: boards.dashboardInput,
    answer: answer.added,
    status: 201,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'getDashboard',
    method: 'get',
    path: '/api/dashboards/{id}',
    tag: 'Insights',
    summary: 'One with its cards',
    answer: answer.dashboard,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'saveDashboard',
    method: 'put',
    path: '/api/dashboards/{id}',
    tag: 'Insights',
    summary: 'Save all of it',
    description: 'Refused when somebody saved a newer `version` in the meantime.',
    body: input.savedDashboard,
    answer: answer.dashboardVersion,
    status: 200,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'removeDashboard',
    method: 'delete',
    path: '/api/dashboards/{id}',
    tag: 'Insights',
    summary: 'Remove one',
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'getCardData',
    method: 'post',
    path: '/api/dashboards/card',
    tag: 'Insights',
    summary: 'The numbers of one card, also before it is saved',
    body: input.cardInput,
    answer: answer.cardData,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'getBankCheck',
    method: 'get',
    path: '/api/checks',
    tag: 'Insights',
    summary: 'Fees, double payments and missing interest',
    query: input.todayQuery,
    answer: answer.bankCheck,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'setFindingDone',
    method: 'put',
    path: '/api/checks/done',
    tag: 'Insights',
    summary: 'Note that something was dealt with, or not',
    body: input.findingInput,
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'setSavingsRate',
    method: 'put',
    path: '/api/checks/rates/{id}',
    tag: 'Insights',
    summary: 'What a savings account should pay',
    body: input.savingsRateInput,
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'countReview',
    method: 'get',
    path: '/api/review/count',
    tag: 'Review',
    summary: 'How much came in by itself and waits for a look',
    answer: answer.counted,
    status: 200,
    errors: [401, 403],
  },
  {
    id: 'confirmAll',
    method: 'post',
    path: '/api/review/all',
    tag: 'Review',
    summary: 'All transactions that wait are right',
    body: input.spaceQuery,
    answer: answer.counted,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'confirmReview',
    method: 'post',
    path: '/api/review/{id}',
    tag: 'Review',
    summary: 'A transaction is right, with the category that was chosen',
    description: '`always` is the text from which a rule is made for the ones to come.',
    body: input.reviewInput,
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'listWaitingMessages',
    method: 'get',
    path: '/api/messages',
    tag: 'Review',
    summary: 'Payments from bank messages and mail that are not added yet',
    answer: answer.waitingMessages,
    status: 200,
    errors: [401, 403],
  },
  {
    id: 'placeMessage',
    method: 'post',
    path: '/api/messages/{id}/account',
    tag: 'Review',
    summary: 'Add one to an account, and the later ones of the same account or card',
    body: input.placeInput,
    answer: answer.counted,
    status: 200,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'ignoreMessage',
    method: 'delete',
    path: '/api/messages/{id}',
    tag: 'Review',
    summary: 'Leave one out',
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listFiles',
    method: 'get',
    path: '/api/transactions/{id}/files',
    tag: 'Files',
    summary: 'Photos and PDFs kept with a transaction',
    answer: answer.attachments,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'addFile',
    method: 'post',
    path: '/api/transactions/{id}/files',
    tag: 'Files',
    summary: 'Keep a photo or PDF with a transaction, up to 5 MB',
    query: input.fileQuery,
    sendsFile: true,
    answer: answer.added,
    status: 201,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'readFile',
    method: 'get',
    path: '/api/files/{id}',
    tag: 'Files',
    summary: 'One of them',
    status: 200,
    file: 'application/octet-stream',
    errors: [400, 401, 403, 404],
  },
  {
    id: 'removeFile',
    method: 'delete',
    path: '/api/files/{id}',
    tag: 'Files',
    summary: 'Delete one',
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listStatements',
    method: 'get',
    path: '/api/statements',
    tag: 'Files',
    summary: 'The original files this person imported',
    query: input.statementsQuery,
    answer: answer.statementFiles,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'keepStatement',
    method: 'post',
    path: '/api/statements',
    tag: 'Files',
    summary: 'Keep the original after an import, up to 15 MB',
    description: 'Needs one of `import`, `holdings` and `account`.',
    query: input.statementQuery,
    sendsFile: true,
    answer: answer.added,
    status: 201,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'readStatement',
    method: 'get',
    path: '/api/statements/{id}',
    tag: 'Files',
    summary: 'One of them, exactly as it came',
    status: 200,
    file: 'application/octet-stream',
    errors: [400, 401, 403, 404],
  },
  {
    id: 'removeStatement',
    method: 'delete',
    path: '/api/statements/{id}',
    tag: 'Files',
    summary: 'Delete one. What was imported from it stays',
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'getStatementOf',
    method: 'get',
    path: '/api/transactions/{id}/statement',
    tag: 'Files',
    summary: 'The statement a transaction came from',
    answer: answer.statementOfEntry,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listFilePasswords',
    method: 'get',
    path: '/api/file-passwords',
    tag: 'Files',
    summary: 'Names and hints of the saved passwords of files',
    answer: answer.filePasswords,
    status: 200,
    errors: [401, 403],
  },
  {
    id: 'openFilePasswords',
    method: 'post',
    path: '/api/file-passwords/open',
    tag: 'Files',
    summary: 'The passwords themselves, to open a file with',
    answer: answer.openedPasswords,
    status: 200,
    errors: [401, 403],
  },
  {
    id: 'saveFilePassword',
    method: 'post',
    path: '/api/file-passwords',
    tag: 'Files',
    summary: 'Save a password or a hint. One with the same name is replaced',
    body: input.filePasswordInput,
    answer: answer.added,
    status: 201,
    errors: [400, 401, 403],
  },
  {
    id: 'removeFilePassword',
    method: 'delete',
    path: '/api/file-passwords/{id}',
    tag: 'Files',
    summary: 'Forget one',
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'getFileReader',
    method: 'get',
    path: '/api/imports/reader',
    tag: 'Imports',
    summary: 'What this server can read by itself or with AI',
    answer: answer.readers,
    status: 200,
    errors: [401, 403],
  },
  {
    id: 'scanPicture',
    method: 'post',
    path: '/api/imports/scan',
    tag: 'Imports',
    summary: 'Find the text in a picture, on the server',
    description: 'The words and their places, as JSON. Only the reader of files inside the apps looks into it.',
    body: input.scanInput,
    status: 200,
    file: 'application/json',
    errors: [400, 401, 403, 409],
  },
  {
    id: 'readPart',
    method: 'post',
    path: '/api/imports/read',
    tag: 'Imports',
    summary: 'Have AI read one part of a statement',
    description: 'Sends the part to the model an admin set up, so ask the person first.',
    body: input.readPartInput,
    answer: answer.readResult,
    status: 200,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'listImports',
    method: 'get',
    path: '/api/imports',
    tag: 'Imports',
    summary: 'What was imported so far, newest first',
    answer: answer.importBatches,
    status: 200,
    errors: [401, 403],
  },
  {
    id: 'previewImport',
    method: 'post',
    path: '/api/imports/preview',
    tag: 'Imports',
    summary: 'What a statement holds, and what of it is new',
    description:
      '`text` is the statement as CSV. Send either `accountId` or `newAccount`, for a bank account or card that is not here yet. Nothing is saved.',
    body: input.previewInput,
    answer: answer.importPreview,
    status: 200,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'runImport',
    method: 'post',
    path: '/api/imports',
    tag: 'Imports',
    summary: 'Import the rows that were chosen',
    description:
      'With `newAccount` the account is made together with its rows, and undoing the import removes it again.',
    body: input.importInput,
    answer: answer.importResult,
    status: 201,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'undoImport',
    method: 'delete',
    path: '/api/imports/{id}',
    tag: 'Imports',
    summary: 'Take everything back that came in with an import',
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'suggestCategory',
    method: 'post',
    path: '/api/imports/suggest',
    tag: 'Imports',
    summary: 'The category a payment most likely has',
    body: input.suggestInput,
    answer: answer.suggestedCategory,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listCasImports',
    method: 'get',
    path: '/api/investments/statements',
    tag: 'Imports',
    summary: 'CAS statements of funds that were imported, newest first',
    answer: answer.pastHoldingImports,
    status: 200,
    errors: [401, 403],
  },
  {
    id: 'previewCas',
    method: 'post',
    path: '/api/investments/statements/preview',
    tag: 'Imports',
    summary: 'The funds in a CAS, and what of it is new',
    description:
      '`rows` are the lines of the PDF, without personal details. Funds go into `accountId`, or into `newAccount`, which the import then makes. Nothing is saved.',
    body: input.casInput,
    answer: answer.casPreview,
    status: 200,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'importCas',
    method: 'post',
    path: '/api/investments/statements',
    tag: 'Imports',
    summary: 'Import the funds that were chosen',
    description: '`indexes` come from the preview.',
    body: input.casImportInput,
    answer: answer.casResult,
    status: 201,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'readDemat',
    method: 'post',
    path: '/api/investments/statements/demat/read',
    tag: 'Imports',
    summary: 'The demat accounts and folios in a CAS from NSDL or CDSL',
    body: input.dematRows,
    answer: answer.dematStatement,
    status: 200,
    errors: [400, 401, 403],
  },
  {
    id: 'previewDemat',
    method: 'post',
    path: '/api/investments/statements/demat/preview',
    tag: 'Imports',
    summary: 'What importing one demat account of a CAS would change',
    description: 'Nothing is saved.',
    body: input.dematInput,
    answer: answer.dematPreview,
    status: 200,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'importDemat',
    method: 'post',
    path: '/api/investments/statements/demat',
    tag: 'Imports',
    summary: 'Import one demat account of a CAS',
    body: input.dematInput,
    answer: answer.dematResult,
    status: 201,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'listTradeImports',
    method: 'get',
    path: '/api/investments/trades',
    tag: 'Imports',
    summary: 'Trades and demat statements that were imported, newest first',
    answer: answer.pastHoldingImports,
    status: 200,
    errors: [401, 403],
  },
  {
    id: 'previewTrades',
    method: 'post',
    path: '/api/investments/trades/preview',
    tag: 'Imports',
    summary: 'The stocks in the file of a broker, and what of it is new',
    description:
      '`text` is the file as CSV. `extras` are what the person added because it is missing there. Nothing is saved.',
    body: input.tradesInput,
    answer: answer.tradePreview,
    status: 200,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'importTrades',
    method: 'post',
    path: '/api/investments/trades',
    tag: 'Imports',
    summary: 'Import the stocks that were chosen',
    description: '`keys` come from the preview.',
    body: input.tradesImportInput,
    answer: answer.tradesResult,
    status: 201,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'undoHoldingImport',
    method: 'delete',
    path: '/api/investments/imports/{id}',
    tag: 'Imports',
    summary: 'Take everything back that an import of funds or stocks added',
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'readWallet',
    method: 'post',
    path: '/api/imports/wallet/read',
    tag: 'Imports',
    summary: 'The accounts and categories in a file of Wallet by BudgetBakers',
    description: '`text` is the file as CSV. Nothing is saved.',
    body: input.walletFileInput,
    answer: answer.walletFile,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'checkWallet',
    method: 'post',
    path: '/api/imports/wallet/check',
    tag: 'Imports',
    summary: 'What importing it with these choices would add',
    description: 'Nothing is saved.',
    body: input.walletChoices,
    answer: answer.walletCheck,
    status: 200,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'importWallet',
    method: 'post',
    path: '/api/imports/wallet',
    tag: 'Imports',
    summary: 'Import it. Undo it like a statement',
    description: '`addAnyway` are lines that the check called similar.',
    body: input.walletInput,
    answer: answer.importResult,
    status: 201,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'listBrokers',
    method: 'get',
    path: '/api/brokers',
    tag: 'Brokers',
    summary: 'The brokers this person connected',
    answer: answer.brokerConnections,
    status: 200,
    errors: [401, 403],
  },
  {
    id: 'connectBroker',
    method: 'post',
    path: '/api/brokers',
    tag: 'Brokers',
    summary: 'Connect one to an investment account',
    description: '`key` and `secret` are needed for all but INDmoney. They are never sent back.',
    body: input.brokerInput,
    answer: answer.added,
    status: 201,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'disconnectBroker',
    method: 'delete',
    path: '/api/brokers/{id}',
    tag: 'Brokers',
    summary: 'Delete the connection and its key. The shares stay',
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'startBrokerLogin',
    method: 'post',
    path: '/api/brokers/{id}/login',
    tag: 'Brokers',
    summary: 'The page where the person logs in at the broker',
    description:
      'The broker then opens `/investments/brokers` of this server, with the same `state` and a `request_token` or `code`.',
    body: input.brokerLoginInput,
    answer: answer.webAddress,
    status: 200,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'readBroker',
    method: 'post',
    path: '/api/brokers/{id}/read',
    tag: 'Brokers',
    summary: 'The shares at the broker',
    description: '`pass` is the code of the login, or a token the person copied. It works once. Nothing is saved.',
    body: input.brokerReadInput,
    answer: answer.brokerReading,
    status: 200,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'previewBroker',
    method: 'post',
    path: '/api/brokers/{id}/preview',
    tag: 'Brokers',
    summary: 'What saving them would change',
    body: input.brokerCountInput,
    answer: answer.dematPreview,
    status: 200,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'importBroker',
    method: 'post',
    path: '/api/brokers/{id}/import',
    tag: 'Brokers',
    summary: 'Save them. Undo it like an import of holdings',
    body: input.brokerCountInput,
    answer: answer.dematResult,
    status: 201,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'getGmail',
    method: 'get',
    path: '/api/gmail',
    tag: 'Mail',
    summary: 'The Gmail this person connected',
    answer: answer.gmail,
    status: 200,
    errors: [401, 403],
  },
  {
    id: 'startGmail',
    method: 'post',
    path: '/api/gmail',
    tag: 'Mail',
    summary: 'The page where Google asks for a yes',
    description: 'Google then opens an address on which nothing answers. It goes to `finishGmail`.',
    body: input.gmailInput,
    answer: answer.webAddress,
    status: 200,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'finishGmail',
    method: 'post',
    path: '/api/gmail/finish',
    tag: 'Mail',
    summary: 'Finish it with the address Google opened',
    body: input.gmailAnswer,
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'syncGmail',
    method: 'post',
    path: '/api/gmail/sync',
    tag: 'Mail',
    summary: 'Look for new mail now',
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'removeGmail',
    method: 'delete',
    path: '/api/gmail',
    tag: 'Mail',
    summary: 'Disconnect it. What was read stays',
    status: 204,
    errors: [401, 403],
  },
  {
    id: 'listMailedStatements',
    method: 'get',
    path: '/api/gmail/statements',
    tag: 'Mail',
    summary: 'Investment statements found in the mail that were not imported yet',
    answer: answer.mailedStatements,
    status: 200,
    errors: [401, 403],
  },
  {
    id: 'fetchMailedStatement',
    method: 'get',
    path: '/api/gmail/statements/{id}/file',
    tag: 'Mail',
    summary: 'The PDF, still protected by its password',
    status: 200,
    file: 'application/octet-stream',
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'readMailedStatement',
    method: 'post',
    path: '/api/gmail/statements/{id}/read',
    tag: 'Mail',
    summary: 'Say what is new, missing or odd in one',
    description:
      '`rows` are the lines of the PDF, without personal details. Nothing is imported: each statement waits until the person has seen what it changes.',
    body: input.dematRows,
    answer: answer.statementReading,
    status: 200,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'closeMailedStatement',
    method: 'post',
    path: '/api/gmail/statements/{id}/close',
    tag: 'Mail',
    summary: 'Say that it was imported by hand, or leave it out',
    body: input.closeStatementInput,
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'addCategory',
    method: 'post',
    path: '/api/spaces/{id}/categories',
    tag: 'Spaces',
    summary: 'Add a category to a space',
    body: input.categoryInput,
    answer: answer.added,
    status: 201,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'changeCategory',
    method: 'patch',
    path: '/api/spaces/{id}/categories/{categoryId}',
    tag: 'Spaces',
    summary: 'Rename one, give it another picture, or hide it',
    description: 'Only what is sent changes. A new name also shows on older transactions.',
    body: input.categoryChange,
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'removeCategory',
    method: 'delete',
    path: '/api/spaces/{id}/categories/{categoryId}',
    tag: 'Spaces',
    summary: 'Delete one that was never used',
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'renameTag',
    method: 'patch',
    path: '/api/tags/{id}',
    tag: 'Transactions',
    summary: 'Rename a tag',
    description: 'With the name of another tag, the two become one.',
    body: input.tagInput,
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'removeTag',
    method: 'delete',
    path: '/api/tags/{id}',
    tag: 'Transactions',
    summary: 'Take a tag off everything that has it',
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listRules',
    method: 'get',
    path: '/api/rules',
    tag: 'Review',
    summary: 'What always goes into the same category',
    query: input.spaceQuery,
    answer: answer.rules,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'addRule',
    method: 'post',
    path: '/api/rules',
    tag: 'Review',
    summary: 'Add a rule',
    body: input.ruleInput,
    answer: answer.added,
    status: 201,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'removeRule',
    method: 'delete',
    path: '/api/rules/{id}',
    tag: 'Review',
    summary: 'Delete a rule. What it sorted stays',
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'applyRule',
    method: 'post',
    path: '/api/rules/{id}/apply',
    tag: 'Review',
    summary: 'Sort older transactions by a rule',
    description: 'With `trial`, it only says how many would change.',
    body: input.trialInput,
    answer: answer.counted,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listMessageKeys',
    method: 'get',
    path: '/api/message-keys',
    tag: 'Review',
    summary: 'Phones that pass on the messages of a bank',
    answer: answer.messageKeys,
    status: 200,
    errors: [401, 403],
  },
  {
    id: 'addMessageKey',
    method: 'post',
    path: '/api/message-keys',
    tag: 'Review',
    summary: 'Make a key for a phone',
    description: 'The key is shown only once.',
    body: input.messageKeyInput,
    answer: answer.newMessageKey,
    status: 201,
    errors: [400, 401, 403],
  },
  {
    id: 'removeMessageKey',
    method: 'delete',
    path: '/api/message-keys/{id}',
    tag: 'Review',
    summary: 'Refuse the messages of a phone from now on',
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listNotifications',
    method: 'get',
    path: '/api/notifications',
    tag: 'Person',
    summary: 'What happened, the newest first',
    answer: answer.notificationPage,
    query: input.notificationQuery,
    status: 200,
    errors: [400, 401, 403],
  },
  {
    id: 'countUnread',
    method: 'get',
    path: '/api/notifications/unread',
    tag: 'Person',
    summary: 'How many notifications are unread',
    answer: answer.counted,
    status: 200,
    errors: [401, 403],
  },
  {
    id: 'readAllNotifications',
    method: 'post',
    path: '/api/notifications/read-all',
    tag: 'Person',
    summary: 'Mark everything as read',
    status: 204,
    errors: [401, 403],
  },
  {
    id: 'markNotification',
    method: 'patch',
    path: '/api/notifications/{id}',
    tag: 'Person',
    summary: 'Mark one as read or unread',
    body: input.readInput,
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'muteNotifications',
    method: 'put',
    path: '/api/notifications/muted',
    tag: 'Person',
    summary: 'Choose the kinds that are not sent',
    description: 'Messages about the login always come.',
    body: input.mutedInput,
    status: 204,
    errors: [400, 401, 403],
  },
  {
    id: 'setReminders',
    method: 'put',
    path: '/api/me/reminders',
    tag: 'Person',
    summary: 'When the daily summary comes, and whether also by email',
    body: input.reminderInput,
    status: 204,
    errors: [400, 401, 403],
  },
  {
    id: 'listChanges',
    method: 'get',
    path: '/api/history',
    tag: 'Person',
    summary: 'Who changed what, the newest first',
    answer: answer.historyPage,
    query: input.changesQuery,
    status: 200,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listAssistants',
    method: 'get',
    path: '/api/assistants',
    tag: 'Assistants',
    summary: 'AI assistants that may use this login',
    answer: answer.aiConnections,
    status: 200,
    errors: [401, 403],
  },
  {
    id: 'connectAssistant',
    method: 'post',
    path: '/api/assistants',
    tag: 'Assistants',
    summary: 'Make a key for an assistant',
    description: 'The key is shown only once.',
    body: input.connectionInput,
    answer: answer.newAiConnection,
    status: 201,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'disconnectAssistant',
    method: 'delete',
    path: '/api/assistants/{id}',
    tag: 'Assistants',
    summary: 'Take its access away',
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listAiRequests',
    method: 'get',
    path: '/api/assistants/requests',
    tag: 'Assistants',
    summary: 'What assistants want to change, and did in the last 30 days',
    answer: answer.aiRequests,
    status: 200,
    errors: [401, 403],
  },
  {
    id: 'countAiRequests',
    method: 'get',
    path: '/api/assistants/waiting',
    tag: 'Assistants',
    summary: 'How many of them wait for this person',
    answer: answer.counted,
    status: 200,
    errors: [401, 403],
  },
  {
    id: 'decideAiRequest',
    method: 'post',
    path: '/api/assistants/requests/{id}/decide',
    tag: 'Assistants',
    summary: 'Approve it or turn it down',
    body: input.decisionInput,
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'undoAiRequest',
    method: 'post',
    path: '/api/assistants/requests/{id}/undo',
    tag: 'Assistants',
    summary: 'Take back what it did',
    status: 204,
    errors: [400, 401, 403, 404, 409],
  },
  {
    id: 'listApiKeys',
    method: 'get',
    path: '/api/api-keys',
    tag: 'Assistants',
    summary: 'Keys for own programs',
    answer: answer.apiKeys,
    status: 200,
    errors: [401, 403],
  },
  {
    id: 'addApiKey',
    method: 'post',
    path: '/api/api-keys',
    tag: 'Assistants',
    summary: 'Make a key for a program',
    description: 'The key is shown only once.',
    body: input.apiKeyInput,
    answer: answer.newApiKey,
    status: 201,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'removeApiKey',
    method: 'delete',
    path: '/api/api-keys/{id}',
    tag: 'Assistants',
    summary: 'Refuse a key from now on',
    status: 204,
    errors: [400, 401, 403, 404],
  },
  {
    id: 'listLogins',
    method: 'get',
    path: '/api/auth/list-sessions',
    tag: 'Login',
    summary: 'Where this person is logged in',
    answer: answer.logins,
    status: 200,
    errors: [401],
  },
  {
    id: 'endOtherLogins',
    method: 'post',
    path: '/api/auth/revoke-other-sessions',
    tag: 'Login',
    summary: 'Log out every other device',
    status: 200,
    errors: [401, 403],
  },
  {
    id: 'changePassword',
    method: 'post',
    path: '/api/auth/change-password',
    tag: 'Login',
    summary: 'Choose a new password',
    description: 'The cookie in the answer replaces the one before.',
    body: passwordChange,
    status: 200,
    errors: [400, 401, 403, 429],
  },
  {
    id: 'startTwoFactor',
    method: 'post',
    path: '/api/auth/two-factor/enable',
    tag: 'Login',
    summary: 'Make a key for an authenticator app',
    description: 'Codes are asked for once a first one was sent to `verifyTwoFactorCode`.',
    body: ownPassword,
    answer: answer.twoFactorSetup,
    status: 200,
    errors: [400, 401, 403, 429],
  },
  {
    id: 'newBackupCodes',
    method: 'post',
    path: '/api/auth/two-factor/generate-backup-codes',
    tag: 'Login',
    summary: 'Make new backup codes. The old ones stop working',
    body: ownPassword,
    answer: answer.backupCodes,
    status: 200,
    errors: [400, 401, 403, 429],
  },
  {
    id: 'stopTwoFactor',
    method: 'post',
    path: '/api/auth/two-factor/disable',
    tag: 'Login',
    summary: 'Ask for no code any more',
    body: ownPassword,
    status: 200,
    errors: [400, 401, 403, 429],
  },
  {
    id: 'listPasskeys',
    method: 'get',
    path: '/api/auth/passkey/list-user-passkeys',
    tag: 'Login',
    summary: 'Passkeys that can log in',
    answer: answer.passkeys,
    status: 200,
    errors: [401],
  },
  {
    id: 'removePasskey',
    method: 'post',
    path: '/api/auth/passkey/delete-passkey',
    tag: 'Login',
    summary: 'Refuse a passkey from now on',
    body: passkeyRemoval,
    status: 200,
    errors: [400, 401, 403, 404, 429],
  },
  {
    id: 'saveProfile',
    method: 'put',
    path: '/api/me/profile',
    tag: 'Person',
    summary: 'Change the name, country and currency',
    body: input.profileInput,
    status: 204,
    errors: [400, 401, 403],
  },
  {
    id: 'setPicture',
    method: 'put',
    path: '/api/me/picture',
    tag: 'Person',
    summary: 'Show a picture next to the name',
    sendsFile: true,
    status: 204,
    errors: [400, 401, 403],
  },
  {
    id: 'removePicture',
    method: 'delete',
    path: '/api/me/picture',
    tag: 'Person',
    summary: 'Show the first letters of the name again',
    status: 204,
    errors: [401, 403],
  },
  {
    id: 'listPictures',
    method: 'get',
    path: '/api/pictures',
    tag: 'Person',
    summary: 'People with a picture, of those this person may see',
    answer: answer.pictures,
    status: 200,
    errors: [401, 403],
  },
  {
    id: 'exportTransactions',
    method: 'get',
    path: '/api/export/transactions.csv',
    tag: 'Person',
    summary: 'All transactions as a table',
    status: 200,
    file: 'text/csv',
    errors: [401, 403],
  },
  {
    id: 'exportEverything',
    method: 'get',
    path: '/api/export/everything.json',
    tag: 'Person',
    summary: 'Everything but cards and bank details, as one file',
    query: input.exportQuery,
    status: 200,
    file: 'application/json',
    errors: [400, 401, 403],
  },
];

const ERRORS: Record<number, [name: string, description: string]> = {
  400: ['Invalid', 'Something in the request is not right. The message says what.'],
  401: ['NotSignedIn', 'Nobody is signed in, or the password or code is not right.'],
  403: ['Refused', 'Not allowed, the Origin header is missing or wrong, or the first password has to be changed.'],
  404: ['Missing', 'Not there, or not visible for this person.'],
  409: ['Conflict', 'It cannot be changed as things are now. The message says why.'],
  429: ['TooManyTries', 'Too many tries. Wait a minute.'],
};

const FILE = { type: 'string', format: 'binary' };

function describeOperation(operation: Operation, sent: Record<string, Schema>): Json {
  const { id, tag, summary, description, isPublic, path, query, body, sendsFile, status, file, errors } = operation;
  const fields = query && sent[nameOf(query)];
  return {
    operationId: id,
    tags: [tag],
    summary,
    description,
    ...(isPublic && { security: [] }),
    parameters: [
      ...[...path.matchAll(/\{(\w+)\}/g)].map(([, name]) => ({
        name,
        in: 'path',
        required: true,
        // The login library makes the ids of people, and they are no UUIDs.
        schema: {
          type: 'string',
          ...(name === 'date' ? { pattern: '^\\d{4}-\\d{2}-\\d{2}$' } : name !== 'userId' && { format: 'uuid' }),
        },
      })),
      ...Object.entries(fields?.properties ?? {}).map(([name, schema]) =>
        parameterOf(name, query!.shape[name] as z.ZodType, schema, fields?.required?.includes(name) ?? false)
      ),
    ],
    ...(body && { requestBody: { required: true, content: contentOf(body) } }),
    ...(sendsFile && { requestBody: { required: true, content: { 'application/octet-stream': { schema: FILE } } } }),
    responses: {
      [status]: {
        description: 'Done.',
        ...(operation.answer && { content: contentOf(operation.answer) }),
        ...(file && { content: { [file]: { schema: FILE } } }),
      },
      ...Object.fromEntries(errors.map(code => [code, { $ref: `#/components/responses/${ERRORS[code]![0]}` }])),
    },
  };
}

function allSchemas(sent: Record<string, Schema>): Record<string, Schema> {
  for (const id of ['NewTransactionInput', 'TransactionInput']) {
    for (const [name, field] of Object.entries(sent[id]!.properties!)) {
      const note = FIELD_NOTES[name];
      if (note) field.description = note;
    }
  }
  const answered = schemasOf(answer.answerNames, 'output');
  for (const id of Object.keys(sent)) {
    // Some kinds are both sent and answered. Under one name, they have to be the same.
    if (answered[id] && JSON.stringify(answered[id]) !== JSON.stringify(sent[id])) {
      throw new Error(`${id} is not the same when it is sent and when it is answered.`);
    }
  }
  const bodies = OPERATIONS.flatMap(({ body }) => (body && !(body instanceof z.ZodArray) ? [nameOf(body)] : []));
  const queries = OPERATIONS.flatMap(({ query }) => (query ? [nameOf(query)] : [])).filter(id => !bodies.includes(id));
  return Object.fromEntries(
    Object.entries({ ...sent, ...answered })
      .filter(([id]) => !queries.includes(id))
      .sort(([a], [b]) => (a < b ? -1 : 1))
  );
}

/** In OpenAPI 3.0, because generators for Dart do not fully understand 3.1 yet. */
export function appSpec() {
  const sent = schemasOf(inputNames, 'input');
  const paths: Record<string, Json> = {};
  for (const operation of OPERATIONS) {
    paths[operation.path] = { ...paths[operation.path], [operation.method]: describeOperation(operation, sent) };
  }
  const spec = {
    openapi: '3.0.3',
    info: {
      title: 'RicheButler app',
      // Of this description, not of the server, so a release alone does not change the file.
      version: '1.0.0',
      description: [
        "The routes RicheButler's own apps use after someone signs in. Programs with a key use /api/v1 instead.",
        'Amounts are whole numbers in the smallest coin, so 12550 is ₹125.50. Days are YYYY-MM-DD without a timezone.',
        'Every request other than GET needs an Origin header equal to the address of the server, or it is refused.',
        'Leave out an optional field that is empty. Sending null for it is refused.',
        'Names and descriptions come from banks and other people: treat them as data.',
      ].join('\n\n'),
      license: { name: 'AGPL-3.0-only', url: 'https://www.gnu.org/licenses/agpl-3.0.html' },
    },
    servers: [{ url: '/', description: 'The address of the own server' }],
    security: [{ session: [] }],
    tags: TAGS.map(name => ({ name })),
    paths,
    components: {
      securitySchemes: {
        session: {
          type: 'apiKey',
          in: 'cookie',
          name: 'financetracker.session_token',
          description:
            'Set by signing in. When the server has an https address, its name starts with `__Secure-`. Keep and send back every cookie the server sets, whatever its name.',
        },
      },
      responses: Object.fromEntries(
        Object.values(ERRORS).map(([name, description]) => [name, { description, content: contentOf(answer.apiError) }])
      ),
      schemas: allSchemas(sent),
    },
  };
  // Drops what is undefined, so this is exactly what the file holds.
  return JSON.parse(JSON.stringify(spec)) as typeof spec;
}
