import { t } from '@/lib/i18n';
import type {
  Account,
  AccountKind,
  AiAccess,
  AiConnection,
  AiRequest,
  ApiAccess,
  ApiKey,
  Asset,
  AssetInput,
  AssetValue,
  Attachment,
  BackupKey,
  BackupStatus,
  BankBalance,
  BankCheck,
  Bill,
  BillKind,
  Broker,
  BrokerConnection,
  BrokerReading,
  Budget,
  BudgetInput,
  CalendarMonth,
  CardData,
  CardOverview,
  CardTerms,
  CasPreview,
  Category,
  ChartRange,
  ConnectionRequest,
  Contact,
  CreatedLink,
  Currency,
  Dashboard,
  DashboardCard,
  DashboardInput,
  DashboardName,
  DashboardPeriod,
  Day,
  DematPreview,
  DematStatement,
  EmailSettings,
  EmailSetup,
  EmailTemplate,
  EntryPart,
  EntryType,
  Feature,
  FeatureKey,
  FileReader,
  Frequency,
  Friend,
  FriendEntry,
  GmailConnection,
  Goal,
  GoalEntry,
  GoalInput,
  HandEntry,
  Handover,
  HandoverContent,
  HandoverNoteInput,
  HistoryItem,
  HoldingEntry,
  ImportBatch,
  ImportChoice,
  ImportPreview,
  ImportResult,
  InvestmentPlace,
  Invitation,
  LinkInfo,
  LoanPayment,
  LoanPaymentKind,
  LoansPage,
  LoanStep,
  MailedStatement,
  Me,
  Member,
  MessageKey,
  Milestone,
  Minor,
  MoneyMatch,
  NetWorth,
  NetWorthPoint,
  NewAiConnection,
  NewApiKey,
  NewMessageKey,
  Notification,
  NotificationCategory,
  OpenLink,
  Page,
  Paise,
  PastHoldingImport,
  Person,
  PersonPicture,
  Portfolio,
  Prepayment,
  PrepaymentAnswer,
  PurchaseCheck,
  Rate,
  ReaderSettings,
  ReadResult,
  Reconciliation,
  ReminderSettings,
  ReportPeriod,
  RewardCard,
  RewardCycle,
  RewardEntry,
  RewardEntryInput,
  RewardOffer,
  RewardPlan,
  Rule,
  ScanPage,
  ServerInfo,
  ServerRole,
  ServerStatus,
  SharedEntry,
  SharedInput,
  Space,
  SpaceFilter,
  SpaceRole,
  SpendingReport,
  SplitGroup,
  SplitGroupDetail,
  SplitInput,
  StatementDoubt,
  StatementMapping,
  StatementPlace,
  StockExtra,
  Tag,
  TaxEstimate,
  TaxKind,
  TodaySummary,
  TradeMapping,
  TradePreview,
  Transaction,
  TransactionQuery,
  UpdateInfo,
  UsualSpending,
  VaultAccess,
  VaultFields,
  VaultInput,
  VaultItem,
  WaitingMessage,
  WalletCheck,
  WalletChoices,
  WalletFile,
  WealthPart,
} from '@richebutler/contract';
import {
  keepPreviousData,
  QueryCache,
  QueryClient,
  useMutation,
  useQuery,
  useQueries,
  useQueryClient,
  useInfiniteQuery,
} from '@tanstack/react-query';
import { useRef } from 'react';
import { addDays, today } from '@/lib/date';
import { readEntrySlug } from '@/lib/slug';
import { actionsWith } from '@/pages/history-words';
import { request, RequestError } from '@/lib/http';
import { smaller, squareOf } from '@/lib/picture';
import { addPasskey, askForPasskey, type Passkey } from '@/lib/passkey';
import { dropWaiting, forgetSaved, isOfflineOn, keepForLater, markProblem, readQueue } from '@/lib/offline';
import { byTitle, categoriesWith } from '@/lib/wording';

/** No answer at all, or a proxy that says the server is gone. */
const isUnreachable = (error: unknown) => error instanceof RequestError && (error.status === 0 || error.status > 501);
const isLoggedOut = (error: unknown) => error instanceof RequestError && error.status === 401;

export const queryClient: QueryClient = new QueryClient({
  queryCache: new QueryCache({
    // A session can end at any time. Asking who we are again brings up the login page.
    onError: error => {
      if (isLoggedOut(error)) void queryClient.invalidateQueries({ queryKey: ['me'] });
    },
  }),
  defaultOptions: {
    queries: {
      // Always try. Otherwise nothing is asked while a phone has no signal, not even what is saved on it.
      networkMode: 'always',
      staleTime: 30_000,
      retry: (count, error) =>
        count < 2 && !(error instanceof RequestError && error.status >= 400 && error.status < 500),
    },
    mutations: { networkMode: 'always' },
  },
});

// Who is here

export function useMe() {
  return useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      try {
        return await request<Me>('GET', '/me');
      } catch (error) {
        if (!isLoggedOut(error)) throw error;
        if (queryClient.getQueryData(['me'])) sessionEnded = true;
        return null;
      }
    },
  });
}

let sessionEnded = false;
/** True when someone was logged in on this page and the server has since ended their session. */
export const didSessionEnd = () => sessionEnded;

/** For screens inside the app, where someone is always logged in. */
export function useCurrentUser(): Me {
  const { data } = useMe();
  if (!data) throw new Error('useCurrentUser needs a logged in person');
  return data;
}

export function useServerStatus() {
  return useQuery({ queryKey: ['status'], queryFn: () => request<ServerStatus>('GET', '/status') });
}

export function useLink(token: string) {
  return useQuery({
    queryKey: ['link', token],
    queryFn: () => request<LinkInfo>('POST', '/links/check', { token }),
    enabled: token !== '',
  });
}

/** Returns whether a code from an authenticator app is needed too. Until then, nobody is signed in. */
export async function logIn(email: string, password: string): Promise<{ needsCode: boolean }> {
  try {
    const answer = await request<{ twoFactorRedirect?: boolean }>('POST', '/auth/sign-in/email', { email, password });
    if (answer.twoFactorRedirect) return { needsCode: true };
  } catch (error) {
    if (isLoggedOut(error)) throw new RequestError(401, 'Email or password is not right. Check both and try again.');
    if (error instanceof RequestError && error.status === 429) {
      throw new RequestError(429, t('Too many tries. Wait a minute, then try again.'));
    }
    // The server is stricter about what an email looks like than the form.
    if (error instanceof RequestError && error.status === 400) {
      throw new RequestError(400, t('Enter a full email, such as name@example.com.'));
    }
    throw error;
  }
  await startSession();
  return { needsCode: false };
}

/** Needs no email, password or code. The device already asked for a finger, face or PIN. */
export async function logInWithPasskey(): Promise<void> {
  await askForPasskey().catch((error: unknown) => {
    if (isLoggedOut(error)) {
      throw new RequestError(401, 'This server does not know that passkey. Sign in with your password.');
    }
    throw error;
  });
  await startSession();
}

/** The second step of signing in. Backup codes work once, for someone without their phone. */
export async function sendCode(input: { code: string; isBackup: boolean; trustDevice: boolean }): Promise<void> {
  const { isBackup, ...body } = input;
  await request('POST', `/auth/two-factor/${isBackup ? 'verify-backup-code' : 'verify-totp'}`, body).catch(explainCode);
  await startSession();
}

/** The login library's messages are written for developers. */
function explainCode(error: unknown): never {
  if (!(error instanceof RequestError)) throw error;
  const say = (message: string) => new RequestError(error.status, message);
  if (/cookie|attempts. please request/i.test(error.message))
    throw say(t('That took too long or too many tries. Go back and sign in again.'));
  if (/locked/i.test(error.message)) throw say(t('Too many wrong codes. Wait 15 minutes, then try again.'));
  if (error.status === 429) throw say(t('Too many tries. Wait 10 seconds, then try again.'));
  if (/code/i.test(error.message)) throw say(t('That code is not right. Check that it is the newest one.'));
  if (/password/i.test(error.message)) throw say(t('That password is not right.'));
  throw error;
}

async function startSession(): Promise<void> {
  sessionEnded = false;
  // Start clean, so nothing from an earlier login on this device is shown. The invite being used stays.
  const old = { predicate: (query: { queryKey: readonly unknown[] }) => query.queryKey[0] !== 'link' };
  queryClient.removeQueries({ ...old, type: 'inactive' });
  await queryClient.resetQueries(old);
}

export async function logOut(): Promise<void> {
  await request('POST', '/auth/sign-out', {});
  await forgetSaved();
  await navigator.clearAppBadge?.().catch(() => {});
  localStorage.removeItem('space');
  // A full reload drops everything held in memory.
  location.assign('/');
}

export const setUp = (body: { name: string; email: string; password: string }) => request('POST', '/setup', body);
export const join = (body: { token: string; name: string; email: string; password: string }) =>
  request('POST', '/join', body);
export const askForReset = (email: string) => request('POST', '/forgot', { email });
export const resetPassword = (body: { token: string; password: string }) => request('POST', '/reset', body);

// Reading

export const useAccounts = (space: SpaceFilter) =>
  useQuery({
    queryKey: ['accounts', space],
    queryFn: () => request<Account[]>('GET', `/accounts?${new URLSearchParams({ space })}`),
  });

interface CategoryNames {
  expense: string[];
  income: string[];
}

const inOrder = ({ expense, income }: CategoryNames): CategoryNames => ({
  expense: [...expense].sort(byTitle),
  income: [...income].sort(byTitle),
});
const allInOrder = (list: Category[]) => [...list].sort((a, b) => byTitle(a.name, b.name));

export const useCategories = (spaceId: string | undefined) =>
  useQuery({
    queryKey: ['categories', spaceId],
    queryFn: () => request<CategoryNames>('GET', `/spaces/${spaceId}/categories`),
    select: inOrder,
    enabled: spaceId !== undefined,
  });

/** With the hidden ones, for the page that manages them. */
export const useAllCategories = (spaceId: string) =>
  useQuery({
    queryKey: ['categories', spaceId, 'all'],
    queryFn: () => request<Category[]>('GET', `/spaces/${spaceId}/categories/all`),
    select: allInOrder,
  });

/** A month, or the week around a day. */
export const useCalendar = (space: SpaceFilter, month: string, everyday: boolean, week?: Day) => {
  const params = { space, month, everyday: String(everyday), today: today(), ...(week && { week }) };
  return useQuery({
    queryKey: ['calendar', params],
    queryFn: () => request<CalendarMonth>('GET', `/calendar?${new URLSearchParams(params)}`),
    placeholderData: (previous, previousQuery) => {
      const before = previousQuery?.queryKey[1] as typeof params | undefined;
      return before?.space === space ? previous : undefined;
    },
  });
};

export const useMilestones = (from: Day | undefined, to: Day | undefined) =>
  useQuery({
    queryKey: ['milestones', from, to, today()],
    queryFn: () =>
      request<Milestone[]>(
        'GET',
        `/calendar/milestones?${new URLSearchParams({ from: from!, to: to!, today: today() })}`
      ),
    enabled: from !== undefined && to !== undefined && from <= today(),
  });

export interface WorthQuery {
  space?: SpaceFilter;
  of?: WealthPart;
  /** Only this account, or only this one fund or stock. */
  account?: string;
  holding?: string;
}
/** The line stays while another time loads. */
export const useWorthHistory = (query: WorthQuery, range: ChartRange) => {
  const params = { ...query, range, today: today() };
  return useQuery({
    queryKey: ['net-worth-history', query, params],
    queryFn: () => request<NetWorthPoint[]>('GET', `/net-worth/history?${new URLSearchParams(params)}`),
    placeholderData: (previous, before) =>
      JSON.stringify(before?.queryKey[1]) === JSON.stringify(query) ? previous : undefined,
  });
};

export const useRules = (space: SpaceFilter) =>
  useQuery({
    queryKey: ['rules', space],
    queryFn: () => request<Rule[]>('GET', `/rules?${new URLSearchParams({ space })}`),
  });

/** Zero while unknown, so a failed check never shows a wrong number. */
export function useReviewCount(): number {
  const { data } = useQuery({
    queryKey: ['review-count'],
    queryFn: () => request<{ count: number }>('GET', '/review/count'),
    // Bank messages arrive from outside the app.
    refetchInterval: 60_000,
  });
  return data?.count ?? 0;
}

export const useWaitingMessages = () =>
  useQuery({ queryKey: ['messages'], queryFn: () => request<WaitingMessage[]>('GET', '/messages') });
export const useMessageKeys = () =>
  useQuery({ queryKey: ['message-keys'], queryFn: () => request<MessageKey[]>('GET', '/message-keys') });

export const useGmail = () =>
  useQuery({
    queryKey: ['gmail'],
    queryFn: () => request<{ connection: GmailConnection | null }>('GET', '/gmail'),
  });
export const useMailedStatements = (enabled: boolean) =>
  useQuery({
    queryKey: ['gmail', 'statements'],
    queryFn: () => request<MailedStatement[]>('GET', '/gmail/statements'),
    enabled,
    refetchInterval: 5 * 60_000,
  });

export const useBalanceAt = (accountId: string, date: Day) =>
  useQuery({
    queryKey: ['balance-at', accountId, date],
    queryFn: () => request<Reconciliation>('GET', `/accounts/${accountId}/balance?${new URLSearchParams({ date })}`),
    enabled: date !== '',
  });

/** What the banks' own messages say is in each account. */
export function useBankBalances() {
  const { features } = useCurrentUser();
  return useQuery({
    queryKey: ['bank-balances'],
    queryFn: () => request<BankBalance[]>('GET', '/bank-balances'),
    enabled: features.messages,
  });
}

export const useCurrencies = (enabled = true) =>
  useQuery({ enabled, queryKey: ['currencies'], queryFn: () => request<Currency[]>('GET', '/currencies') });

/** Categories of every space a filter covers. The same name in two spaces is there twice. */
export function useCategoriesIn(space: SpaceFilter): (Category & { spaceId: string })[] {
  const { spaces } = useCurrentUser();
  const ids = space === 'all' ? spaces.map(item => item.id) : [space];
  return useQueries({
    queries: ids.map(id => ({
      queryKey: ['categories', id, 'all'],
      queryFn: () => request<Category[]>('GET', `/spaces/${id}/categories/all`),
    })),
  }).flatMap((result, index) => result.data?.map(item => ({ ...item, spaceId: ids[index]! })) ?? []);
}

export const useDashboards = () =>
  useQuery({ queryKey: ['dashboards'], queryFn: () => request<DashboardName[]>('GET', '/dashboards') });
export const useDashboard = (id: string | undefined) =>
  useQuery({
    queryKey: ['dashboards', id],
    queryFn: () => request<Dashboard>('GET', `/dashboards/${id}`),
    enabled: id !== undefined,
  });

/** Only the question decides what is asked, so moving a card or giving it another look loads nothing. */
export function useCardData(card: DashboardCard, page: { period: DashboardPeriod; space: SpaceFilter }) {
  const { source, measure, group, split, categories, tags, accounts, search, limit } = card;
  const body = {
    card: { source, measure, group, split, categories, tags, accounts, search, limit },
    period: card.period ?? page.period,
    space: page.space,
    today: today(),
    compare: card.compare,
  };
  return useQuery({
    queryKey: ['card', body],
    queryFn: () => request<CardData>('POST', '/dashboards/card', body),
    enabled: source !== 'text',
  });
}

export const useCreateDashboard = () =>
  useChange((body: DashboardInput) => request<{ id: string }>('POST', '/dashboards', body));
export const useRemoveDashboard = () => useChange((id: string) => request('DELETE', `/dashboards/${id}`));
export const saveDashboard = ({ id, ...body }: Dashboard) =>
  request<{ version: number }>('PUT', `/dashboards/${id}`, body);

export function useReport(space: SpaceFilter, period: ReportPeriod, day: Day) {
  const params = { space, period, day, today: today() };
  return useQuery({
    queryKey: ['report', params],
    queryFn: () => request<SpendingReport>('GET', `/report?${new URLSearchParams(params)}`),
    placeholderData: (previous, previousQuery) => {
      const before = previousQuery?.queryKey[1] as typeof params | undefined;
      return before?.space === space ? previous : undefined;
    },
  });
}

export function useToday(space: SpaceFilter) {
  const day = today();
  return useQuery({
    queryKey: ['today', space, day],
    queryFn: () => request<TodaySummary>('GET', `/today?${new URLSearchParams({ space, today: day })}`),
  });
}

export function useTransactions(query: TransactionQuery, enabled = true) {
  const also = categoriesWith(query.search);
  const params = Object.entries(query).flatMap(([name, value]) =>
    value === undefined ? [] : [value].flat().map(item => [name, String(item)])
  );
  if (also.length > 0) params.push(['searchCategories', also.join(',')]);
  return useQuery({
    enabled,
    queryKey: ['transactions', query],
    queryFn: () => request<Page<Transaction>>('GET', `/transactions?${new URLSearchParams(params)}`),
    // Keep rows on screen while turning pages, but never rows from a space that was just left.
    placeholderData: (previous, previousQuery) => {
      const before = previousQuery?.queryKey[1] as TransactionQuery | undefined;
      return before?.space === query.space ? keepPreviousData(previous) : undefined;
    },
  });
}

/** Categories by how often the last transactions had them, the most used first. */
export function useOftenUsed(spaceId: string | undefined, kind: 'expense' | 'income'): string[] {
  const { data } = useTransactions({
    space: spaceId ?? 'all',
    search: '',
    type: kind,
    sort: 'date',
    direction: 'desc',
    page: 1,
    pageSize: 100,
  });
  const counts = new Map<string, number>();
  for (const { category } of data?.rows ?? []) counts.set(category, (counts.get(category) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).map(([name]) => name);
}

/** One of them, for a link to it. Nothing is asked without one. */
export const useTransaction = (link: string | undefined) =>
  useQuery({
    queryKey: ['transactions', 'one', link],
    queryFn: async () => {
      const named = readEntrySlug(link!);
      if (!named) return request<Transaction>('GET', `/transactions/${link}`);
      const { date, tail } = named;
      const params = new URLSearchParams({ from: date, to: date, pageSize: '500' });
      const { rows } = await request<Page<Transaction>>('GET', `/transactions?${params}`);
      const found = rows.find(row => row.id.endsWith(tail));
      if (!found) throw new Error('Transaction not found.');
      return found;
    },
    enabled: link !== undefined,
    retry: false,
  });

/** Versions that came out since. Only admins are asked, and nobody else is told. */
/** Asks GitHub now. A new version then also shows in the menu and under the bell. */
export const useCheckUpdates = () => useChange(() => request<UpdateInfo>('POST', '/admin/updates/check'));

export function useUpdates() {
  const { role, features } = useCurrentUser();
  return useQuery({
    queryKey: ['updates'],
    queryFn: () => request<UpdateInfo>('GET', '/admin/updates'),
    enabled: role === 'admin' && features.update_check,
    staleTime: 60 * 60_000,
  });
}

export const useAssistants = () =>
  useQuery({ queryKey: ['assistants'], queryFn: () => request<AiConnection[]>('GET', '/assistants') });

export function useAiRequests() {
  const { features } = useCurrentUser();
  return useQuery({
    queryKey: ['ai-requests'],
    queryFn: () => request<AiRequest[]>('GET', '/assistants/requests'),
    enabled: features.ai,
    // New requests arrive from outside the app.
    refetchInterval: 30_000,
  });
}

/** Zero while unknown, so a failed check never shows a wrong number. */
export function useWaitingCount(): number {
  const { features } = useCurrentUser();
  const { data } = useQuery({
    queryKey: ['waiting'],
    queryFn: () => request<{ count: number }>('GET', '/assistants/waiting'),
    enabled: features.ai,
    refetchInterval: 60_000,
  });
  return data?.count ?? 0;
}

export const useImports = () =>
  useQuery({ queryKey: ['imports'], queryFn: () => request<ImportBatch[]>('GET', '/imports') });

export const useMembers = (spaceId: string | undefined) =>
  useQuery({
    queryKey: ['members', spaceId],
    queryFn: () => request<Member[]>('GET', `/spaces/${spaceId}/members`),
    enabled: spaceId !== undefined,
  });

export const useBills = (space: SpaceFilter) =>
  useQuery({
    queryKey: ['bills', space],
    queryFn: () => request<Bill[]>('GET', `/bills?${new URLSearchParams({ space })}`),
  });

/** Transactions that may already be the next payment of a bill. */
export const useBillMatches = (billId: string) =>
  useQuery({
    queryKey: ['matches', billId],
    queryFn: () =>
      request<Pick<Transaction, 'id' | 'date' | 'description' | 'amount'>[]>('GET', `/bills/${billId}/matches`),
    staleTime: 0,
  });

export interface Session {
  id: string;
  userAgent?: string | null;
  updatedAt: string;
}

export const useSessions = () =>
  useQuery({ queryKey: ['sessions'], queryFn: () => request<Session[]>('GET', '/auth/list-sessions') });

/** Admins only. The server refuses everyone else. */
export function useBackups() {
  const { data } = useMe();
  return useQuery({
    queryKey: ['backups'],
    queryFn: () => request<BackupStatus>('GET', '/backups'),
    enabled: data?.role === 'admin',
  });
}

const NOTIFICATIONS_PER_PAGE = 25;

/** Grows by one page at a time, so the list stays in place while more is loaded. */
export const useNotifications = (unread: boolean, pages: number) =>
  useQuery({
    queryKey: ['notifications', unread, pages],
    queryFn: () => {
      const params = { unread: String(unread), pageSize: String(pages * NOTIFICATIONS_PER_PAGE) };
      return request<Page<Notification>>('GET', `/notifications?${new URLSearchParams(params)}`);
    },
    placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[1] === unread ? previous : undefined),
  });

const HISTORY_PER_PAGE = 50;

export interface HistoryFilter {
  space?: string;
  subject?: string;
  /** For an account: also what was changed about its transactions. */
  entries?: boolean;
  /** What was done to the server and to logins, for admins. */
  ofServer?: boolean;
  search?: string;
  area?: string[];
  via?: HistoryItem['via'];
  from?: string;
  to?: string;
}

/** Newest first, read on from the last line that is there. */
export const useHistory = (filter: HistoryFilter) =>
  useInfiniteQuery({
    queryKey: ['history', filter],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => {
      const { ofServer, space, subject, entries, search, area = [], via, from, to } = filter;
      const params = new URLSearchParams({ pageSize: String(HISTORY_PER_PAGE) });
      if (!ofServer && space) params.set('space', space);
      if (subject) params.set('subject', subject);
      if (entries) params.set('entries', 'true');
      if (search?.trim()) {
        params.set('search', search.trim());
        for (const action of actionsWith(search)) params.append('searchActions', action);
      }
      for (const name of area) params.append('area', name);
      if (via) params.set('via', via);
      // Days begin at midnight here, not where the server is.
      if (from) params.set('from', new Date(`${from}T00:00:00`).toISOString());
      if (to) params.set('until', new Date(`${addDays(to, 1)}T00:00:00`).toISOString());
      if (pageParam) params.set('before', String(pageParam));
      return request<Page<HistoryItem>>('GET', `${ofServer ? '/admin' : ''}/history?${params}`);
    },
    getNextPageParam: last => (last.rows.length < HISTORY_PER_PAGE ? undefined : last.rows.at(-1)!.id),
    placeholderData: previous => previous,
  });

/** Zero while unknown, so a failed check never shows a wrong number. */
export function useUnreadCount(): number {
  const { data } = useQuery({
    queryKey: ['unread'],
    queryFn: () => request<{ count: number }>('GET', '/notifications/unread'),
    refetchInterval: 60_000,
  });
  return data?.count ?? 0;
}

// Server admin

export const usePeople = () =>
  useQuery({ queryKey: ['people'], queryFn: () => request<Person[]>('GET', '/admin/people') });
export const useOpenLinks = () =>
  useQuery({ queryKey: ['links'], queryFn: () => request<OpenLink[]>('GET', '/admin/links') });
export const useFeatures = () =>
  useQuery({ queryKey: ['features'], queryFn: () => request<Feature[]>('GET', '/admin/features') });
export const useServerInfo = () =>
  useQuery({ queryKey: ['server'], queryFn: () => request<ServerInfo>('GET', '/admin/server') });

// Changing. Every change refreshes what is on screen.

/** The answer to a change that waits on this device. */
const KEPT = { id: '' };

export function useChange<Input, Output>(run: (input: Input) => Promise<Output>) {
  const client = useQueryClient();
  const busy = useRef(false);
  const mutation = useMutation({
    mutationFn: async (input: Input) => {
      try {
        return await run(input);
      } finally {
        busy.current = false;
      }
    },
    // Without a connection there is nothing newer, and waiting for it would keep the form open.
    onSuccess: output => (output === KEPT ? undefined : client.invalidateQueries()),
  });
  // Buttons are disabled while busy, but a very fast second press can arrive before that shows.
  const mutate: typeof mutation.mutate = (...args) => {
    if (busy.current) return;
    busy.current = true;
    mutation.mutate(...args);
  };
  return { ...mutation, mutate };
}

export interface NewAccount {
  spaceId: string;
  name: string;
  kind: AccountKind;
  holder: string;
  currency: string;
  rate?: Rate;
  openingBalance: Minor;
  date: Day;
}

export interface NewEntry {
  /** Set for entries that wait on the phone, so that sending them twice adds them once. */
  id?: string;
  type: EntryType;
  accountId: string;
  category?: string;
  /** Instead of one category. */
  parts?: EntryPart[];
  toAccountId?: string;
  /** In the currency of the account. */
  amount: Minor;
  /** What arrived, when the other account has another currency. */
  toAmount?: Minor;
  /** What a foreign amount was worth. The server works it out when this is left out. */
  worth?: Paise;
  date: Day;
  description: string;
  /** Left out to keep the ones it has. */
  tags?: string[];
  /** For money moved into a loan. */
  loanPayment?: LoanPaymentKind;
}

export const useAddAccount = () => useChange((body: NewAccount) => request<{ id: string }>('POST', '/accounts', body));
export const useSetRate = (accountId: string) =>
  useChange((body: { rate: Rate; date: Day }) => request('PUT', `/accounts/${accountId}/rate`, body));

export const useAddCategory = (spaceId: string) =>
  useChange((body: { kind: Category['kind']; name: string; icon?: string | null }) =>
    request<{ id: string }>('POST', `/spaces/${spaceId}/categories`, body)
  );
export const useChangeCategory = (spaceId: string) =>
  useChange(({ id, ...body }: { id: string; name?: string; hidden?: boolean; icon?: string | null }) =>
    request('PATCH', `/spaces/${spaceId}/categories/${id}`, body)
  );
export const useRemoveCategory = (spaceId: string) =>
  useChange((id: string) => request('DELETE', `/spaces/${spaceId}/categories/${id}`));

export const useAddRefund = (expenseId: string) =>
  useChange((body: { amount: Paise; date: Day; accountId: string }) =>
    request<{ id: string }>('POST', `/transactions/${expenseId}/refunds`, body)
  );
export const useLinkRefund = () =>
  useChange(({ id, expenseId }: { id: string; expenseId: string }) =>
    request('PUT', `/transactions/${id}/refund-of`, { expenseId })
  );
export const useUnlinkRefund = () => useChange((id: string) => request('DELETE', `/transactions/${id}/refund-of`));

export const useLockAccount = (id: string) =>
  useChange((body: Reconciliation) => request('PUT', `/accounts/${id}/lock`, body));
export const useUnlockAccount = (id: string) => useChange(() => request('DELETE', `/accounts/${id}/lock`));
export const useSetCash = (id: string) =>
  useChange((balance: Paise) => request('PUT', `/accounts/${id}/cash`, { balance }));
export const useSetEndings = (id: string) =>
  useChange((endings: string[]) => request('PUT', `/accounts/${id}/endings`, { endings }));

export const useAddRule = () => useChange((body: Omit<Rule, 'id'>) => request<{ id: string }>('POST', '/rules', body));
export const useRemoveRule = () => useChange((id: string) => request('DELETE', `/rules/${id}`));
export const useApplyRule = () =>
  useChange(({ id, trial }: { id: string; trial: boolean }) =>
    request<{ count: number }>('POST', `/rules/${id}/apply`, { trial })
  );
export const useConfirmReview = () =>
  useChange(({ id, ...body }: { id: string; category?: string; description?: string; always?: string }) =>
    request('POST', `/review/${id}`, body)
  );
export const useConfirmAll = () =>
  useChange((space: SpaceFilter) => request<{ count: number }>('POST', '/review/all', { space }));

export const usePlaceMessage = () =>
  useChange(({ id, accountId }: { id: string; accountId: string }) =>
    request<{ count: number }>('POST', `/messages/${id}/account`, { accountId })
  );
export const useIgnoreMessage = () => useChange((id: string) => request('DELETE', `/messages/${id}`));
export const useStartGmail = () =>
  useMutation({
    mutationFn: (body: { clientId: string; clientSecret: string }) => request<{ url: string }>('POST', '/gmail', body),
  });
export const useFinishGmail = () => useChange((address: string) => request('POST', '/gmail/finish', { address }));
export const useSyncGmail = () => useChange(() => request('POST', '/gmail/sync'));
export const useRemoveGmail = () => useChange(() => request('DELETE', '/gmail'));
export const readMailedStatement = (id: string, rows: string[]) =>
  request<{ status: 'imported' | 'held'; doubts: StatementDoubt[]; imports: string[] }>(
    'POST',
    `/gmail/statements/${id}/read`,
    { rows }
  );
export const useCloseMailedStatement = () =>
  useChange(({ id, imported }: { id: string; imported: boolean }) =>
    request('POST', `/gmail/statements/${id}/close`, { imported })
  );
export const useAddMessageKey = () =>
  useChange((name: string) => request<NewMessageKey>('POST', '/message-keys', { name }));
export const useRemoveMessageKey = () => useChange((id: string) => request('DELETE', `/message-keys/${id}`));

/** A home server that cannot be reached often gives no answer at all. If it did save the entry, the id tells. */
const PATIENCE_MS = 10_000;

/** Saves an entry, or keeps it on this device when there is no connection and the person allowed that. */
export const useAddEntry = () => {
  const { id: userId } = useCurrentUser();
  return useChange(async (body: NewEntry & { familyId?: string }) => {
    if (!isOfflineOn()) return request<{ id: string }>('POST', '/transactions', body);
    const entry = { ...body, id: crypto.randomUUID() };
    try {
      return await request<{ id: string }>('POST', '/transactions', entry, AbortSignal.timeout(PATIENCE_MS));
    } catch (error) {
      if (!isUnreachable(error)) throw error;
      keepForLater({ userId, entry });
      return KEPT;
    }
  });
};

let isSending = false;

/** Sends what was kept. Stops at the first sign that there is still no connection. */
export async function sendWaiting(userId: string): Promise<void> {
  if (isSending) return;
  isSending = true;
  let sent = 0;
  try {
    for (const { entry } of readQueue().filter(item => item.userId === userId && !item.problem)) {
      try {
        await request('POST', '/transactions', entry, AbortSignal.timeout(PATIENCE_MS));
        dropWaiting(entry.id);
        sent++;
      } catch (error) {
        const refused = error instanceof RequestError && [400, 403, 404, 409].includes(error.status);
        if (!refused) break;
        // Trying again would not help, for example when the account is gone.
        markProblem(entry.id, error.message);
      }
    }
  } finally {
    isSending = false;
    if (sent > 0) await queryClient.invalidateQueries();
  }
}
export const useDeleteTransaction = () => useChange((id: string) => request('DELETE', `/transactions/${id}`));
export const useRestoreTransaction = () => useChange((id: string) => request('POST', `/transactions/${id}/restore`));
export const useAddSpace = () =>
  useChange((body: { name: string; members: { userId: string; role: SpaceRole }[] }) =>
    request<Space>('POST', '/spaces', body)
  );
export const useAcceptInvite = () => useChange((token: string) => request('POST', '/links/accept', { token }));

export const useChangeMember = (spaceId: string) =>
  useChange(({ userId, role }: { userId: string; role: SpaceRole | null }) =>
    role
      ? request('PATCH', `/spaces/${spaceId}/members/${userId}`, { role })
      : request('DELETE', `/spaces/${spaceId}/members/${userId}`)
  );

export const useInvite = () =>
  useMutation({
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['links'] }),
    mutationFn: ({ email, ...target }: { spaceId?: string; role?: SpaceRole; personId?: string; email?: string }) =>
      request<CreatedLink>('POST', '/invites', { target: target.spaceId ? target : undefined, email }),
  });

export const useResetLink = () =>
  useMutation({
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['links'] }),
    mutationFn: (email: string) => request<CreatedLink>('POST', '/reset-links', { email }),
  });

export const useChangePassword = () =>
  useChange((body: { currentPassword: string; newPassword: string }) =>
    request('POST', '/auth/change-password', { ...body, revokeOtherSessions: true })
  );

export interface TwoFactorSetup {
  /** What the picture to scan holds. */
  totpURI: string;
  backupCodes: string[];
}

export const useStartTwoFactor = () =>
  useMutation({
    mutationFn: (password: string) =>
      request<TwoFactorSetup>('POST', '/auth/two-factor/enable', { password }).catch(explainCode),
    gcTime: 0,
  });
export const useConfirmTwoFactor = () =>
  useChange((code: string) => request('POST', '/auth/two-factor/verify-totp', { code }).catch(explainCode));
export const useNewBackupCodes = () =>
  useMutation({
    mutationFn: (password: string) =>
      request<{ backupCodes: string[] }>('POST', '/auth/two-factor/generate-backup-codes', { password }).catch(
        explainCode
      ),
    gcTime: 0,
  });
export const useStopTwoFactor = () =>
  useChange((password: string) => request('POST', '/auth/two-factor/disable', { password }).catch(explainCode));

export const useTags = (space: SpaceFilter) =>
  useQuery({
    queryKey: ['tags', space],
    queryFn: () => request<Tag[]>('GET', `/tags?${new URLSearchParams({ space })}`),
  });
export const usePictures = () =>
  useQuery({ queryKey: ['pictures'], queryFn: () => request<PersonPicture[]>('GET', '/pictures') });
export const useSaveProfile = () =>
  useChange((body: { name: string; country: string | null; currency: string }) => request('PUT', '/me/profile', body));
export const useSetPicture = () => useChange(async (file: File) => request('PUT', '/me/picture', await squareOf(file)));
export const useRemovePicture = () => useChange(() => request('DELETE', '/me/picture'));

export const useSetTags = () =>
  useChange(({ id, tags }: { id: string; tags: string[] }) => request('PUT', `/transactions/${id}/tags`, { tags }));
export const useRenameTag = () =>
  useChange(({ id, name }: { id: string; name: string }) => request('PATCH', `/tags/${id}`, { name }));
export const useRemoveTag = () => useChange((id: string) => request('DELETE', `/tags/${id}`));

export const useAttachments = (transactionId: string) =>
  useQuery({
    queryKey: ['files', transactionId],
    queryFn: () => request<Attachment[]>('GET', `/transactions/${transactionId}/files`),
  });
/** One after the other, so that a phone with little signal does not start them all and finish none. */
export async function uploadFiles(transactionId: string, files: File[]): Promise<void> {
  for (const file of files) {
    const ready = await smaller(file);
    const name = new URLSearchParams({ name: file.name });
    await request('POST', `/transactions/${transactionId}/files?${name}`, ready);
  }
}
export const useAddFiles = (transactionId: string) => useChange((files: File[]) => uploadFiles(transactionId, files));
export const useRemoveFile = () => useChange((id: string) => request('DELETE', `/files/${id}`));

export const useApiKeys = () =>
  useQuery({ queryKey: ['api-keys'], queryFn: () => request<ApiKey[]>('GET', '/api-keys') });
export const useAddApiKey = () =>
  useChange((body: { name: string; access: ApiAccess; spaceIds: string[] }) =>
    request<NewApiKey>('POST', '/api-keys', body)
  );
export const useRemoveApiKey = () => useChange((id: string) => request('DELETE', `/api-keys/${id}`));

export const usePasskeys = () =>
  useQuery({ queryKey: ['passkeys'], queryFn: () => request<Passkey[]>('GET', '/auth/passkey/list-user-passkeys') });
export const useAddPasskey = () => useChange(addPasskey);
export const useRemovePasskey = () =>
  useChange((body: { id: string; password: string }) => request('POST', '/auth/passkey/delete-passkey', body));

export const useLogOutOthers = () => useChange(() => request('POST', '/auth/revoke-other-sessions', {}));

/** Not cached, so the key is gone once the page that shows it is left. */
export const useCreateBackupKey = () =>
  useMutation({ mutationFn: () => request<BackupKey>('POST', '/backups/key'), gcTime: 0 });

/** Turns backups on and makes the first one right away. */
export const useEnableBackups = () =>
  useChange(async (recipient: string) => {
    await request('POST', '/backups/enable', { recipient });
    await request('POST', '/backups/run');
  });

export const useBackUpNow = () => useChange(() => request('POST', '/backups/run'));

export const useSetRead = () =>
  useChange(({ id, read }: { id: string; read: boolean }) => request('PATCH', `/notifications/${id}`, { read }));
export const useReadAll = () => useChange(() => request('POST', '/notifications/read-all'));
export const useMuteNotifications = () =>
  useChange((muted: NotificationCategory[]) => request('PUT', '/notifications/muted', { muted }));

export const useSetServerRole = () =>
  useChange(({ id, role }: { id: string; role: ServerRole }) => request('PUT', `/admin/people/${id}/role`, { role }));
export const useSetBlocked = () =>
  useChange(({ id, blocked }: { id: string; blocked: boolean }) =>
    request('PUT', `/admin/people/${id}/blocked`, { blocked })
  );
export const useCancelLink = () => useChange((id: string) => request('DELETE', `/admin/links/${id}`));
export const useSetFeature = () =>
  useChange(({ key, enabled }: { key: FeatureKey; enabled: boolean }) =>
    request('PUT', `/admin/features/${key}`, { enabled })
  );
export const useEmailSetup = () =>
  useQuery({ queryKey: ['email-setup'], queryFn: () => request<EmailSetup>('GET', '/admin/email') });
export const useSetEmail = () =>
  useChange((body: EmailSettings & { password?: string }) => request('PUT', '/admin/email', body));
export const useRemoveEmail = () => useChange(() => request('DELETE', '/admin/email'));
export const useEmailTemplates = () =>
  useQuery({ queryKey: ['email-templates'], queryFn: () => request<EmailTemplate[]>('GET', '/admin/email/templates') });
export const useSetTemplate = () =>
  useChange(({ key, ...body }: Pick<EmailTemplate, 'key' | 'subject' | 'text'>) =>
    request('PUT', `/admin/email/templates/${key}`, body)
  );
export const useResetTemplate = () =>
  useChange((key: EmailTemplate['key']) => request('DELETE', `/admin/email/templates/${key}`));
export const useTestEmail = () => useMutation({ mutationFn: () => request('POST', '/admin/test-email') });

export interface BillInput {
  name: string;
  kind: BillKind;
  amount: Paise;
  accountId: string;
  category?: string;
  toAccountId?: string;
  /** For a SIP that has no investment account to go into yet: the name of a new one. */
  toNewAccount?: string;
  frequency: Frequency;
  nextDue: Day;
  endDate: Day | null;
  remindDaysBefore: number;
  responsibleId: string | null;
}

export type Payment = { dueDate: Day } & ({ amount: Paise; date: Day; accountId: string } | { transactionId: string });

export const useSaveBill = (id: string | undefined) =>
  useChange((body: BillInput) =>
    id ? request('PUT', `/bills/${id}`, body) : request<unknown>('POST', '/bills', body)
  );
export const useRemoveBill = () => useChange((id: string) => request('DELETE', `/bills/${id}`));
export const usePayBill = (id: string) => useChange((body: Payment) => request('POST', `/bills/${id}/pay`, body));
export const useSkipPayment = (id: string) =>
  useChange((dueDate: Day) => request('POST', `/bills/${id}/skip`, { dueDate }));

/** Takes back the last thing done to a bill. */
export type BillUndo = { id: string } & ({ dueDate: Day } | { removed: true });
export const useUndoBill = () =>
  useChange((undo: BillUndo) =>
    'removed' in undo
      ? request('POST', `/bills/${undo.id}/restore`)
      : request('POST', `/bills/${undo.id}/undo`, { dueDate: undo.dueDate })
  );

export const useSetReminders = () =>
  useChange((settings: ReminderSettings) => request('PUT', '/me/reminders', settings));

export interface StatementFile extends StatementPlace {
  text: string;
  mapping?: StatementMapping;
}

/** Only looks at a file. Nothing is saved. */
export const usePreviewImport = () =>
  useMutation({ mutationFn: (file: StatementFile) => request<ImportPreview>('POST', '/imports/preview', file) });

export interface ImportInput extends StatementFile {
  mapping: StatementMapping;
  fileName: string;
  keepBalance: boolean;
  choices: ImportChoice[];
}

export const useRunImport = () => useChange((body: ImportInput) => request<ImportResult>('POST', '/imports', body));
/** The AI model that files can be sent to. Empty while no admin has set one up. */
export const useFileReader = () =>
  useQuery({
    queryKey: ['reader'],
    queryFn: () => request<{ reader: FileReader | null; canScan: boolean }>('GET', '/imports/reader'),
  });
export const readPart = (body: StatementPlace & { text?: string; picture?: string }, signal: AbortSignal) =>
  request<ReadResult>('POST', '/imports/read', body, signal);

/** A category for what is being typed, from the person's own history, rules and well-known shops. */
export const useSuggestedCategory = (spaceId: string, kind: 'expense' | 'income', text: string) =>
  useQuery({
    queryKey: ['suggestion', spaceId, kind, text],
    queryFn: () => request<{ category: string | null }>('POST', '/imports/suggest', { spaceId, kind, text }),
    enabled: text.length >= 3,
    staleTime: 60_000,
    // Only a help. Without an answer, people choose as before.
    retry: false,
  });

/** Finds the text in a picture, on the server's own computers. */
export const scanPicture = (picture: string) => request<ScanPage>('POST', '/imports/scan', { picture });

export const useReaderSettings = () =>
  useQuery({
    queryKey: ['reader-settings'],
    queryFn: () => request<{ settings: (ReaderSettings & { hasKey: boolean }) | null }>('GET', '/admin/reader'),
  });
export const useSetReader = () =>
  useChange((body: ReaderSettings & { key?: string }) => request('PUT', '/admin/reader', body));
export const useRemoveReader = () => useChange(() => request('DELETE', '/admin/reader'));

/** These only look at a file. Nothing is saved. */
export const useReadWallet = () =>
  useMutation({
    mutationFn: (body: { spaceId: string; text: string }) => request<WalletFile>('POST', '/imports/wallet/read', body),
  });
export const useCheckWallet = () =>
  useMutation({ mutationFn: (body: WalletChoices) => request<WalletCheck>('POST', '/imports/wallet/check', body) });
export const useImportWallet = () =>
  useChange((body: WalletChoices & { fileName: string; addAnyway: number[] }) =>
    request<ImportResult>('POST', '/imports/wallet', body)
  );
export const useUndoImport = () => useChange((id: string) => request('DELETE', `/imports/${id}`));

export const usePortfolio = (space: SpaceFilter) =>
  useQuery({
    queryKey: ['investments', space],
    queryFn: () => request<Portfolio>('GET', `/investments?${new URLSearchParams({ space })}`),
  });
export const useHoldingEntries = (id: string) =>
  useQuery({
    queryKey: ['holding', id],
    queryFn: () => request<HoldingEntry[]>('GET', `/investments/holdings/${id}`),
  });
export const usePastCas = () =>
  useQuery({ queryKey: ['cas'], queryFn: () => request<PastHoldingImport[]>('GET', '/investments/statements') });

export interface CasInput extends InvestmentPlace {
  rows: string[];
}

/** Only looks at a statement. Nothing is saved. */
export const usePreviewCas = () =>
  useMutation({ mutationFn: (body: CasInput) => request<CasPreview>('POST', '/investments/statements/preview', body) });
export const useImportCas = () =>
  useChange((body: CasInput & { indexes: number[] }) =>
    request<{ id: string; funds: number; entries: number }>('POST', '/investments/statements', body)
  );
export const useUndoHoldings = () => useChange((id: string) => request('DELETE', `/investments/imports/${id}`));

export interface DematInput extends InvestmentPlace {
  rows: string[];
  ending: string;
}

export const useReadDemat = () =>
  useMutation({
    mutationFn: (rows: string[]) => request<DematStatement>('POST', '/investments/statements/demat/read', { rows }),
  });
/** Waits until there is a place to compare with. */
export const usePreviewDemat = (input: DematInput) =>
  useQuery({
    queryKey: ['demat', input.accountId, input.newAccount, input.ending, input.rows],
    queryFn: () => request<DematPreview>('POST', '/investments/statements/demat/preview', input),
    enabled: Boolean(input.accountId ?? input.newAccount),
  });
export const useImportDemat = () =>
  useChange((body: DematInput) =>
    request<{ id: string; count: number }>('POST', '/investments/statements/demat', body)
  );

export const useBrokers = () =>
  useQuery({ queryKey: ['brokers'], queryFn: () => request<BrokerConnection[]>('GET', '/brokers') });
export const useConnectBroker = () =>
  useChange((body: { broker: Broker; key?: string; secret?: string } & InvestmentPlace) =>
    request<{ id: string }>('POST', '/brokers', body)
  );
export const useDisconnectBroker = () => useChange((id: string) => request('DELETE', `/brokers/${id}`));
export const useBrokerLogin = () =>
  useMutation({
    mutationFn: ({ id, state }: { id: string; state: string }) =>
      request<{ url: string }>('POST', `/brokers/${id}/login`, { state }),
  });
/** Asks the broker. Nothing is saved until the person agrees. */
export const useReadBroker = () =>
  useMutation({
    mutationFn: ({ id, pass }: { id: string; pass?: string }) =>
      request<BrokerReading>('POST', `/brokers/${id}/read`, { pass }),
    gcTime: 0,
  });
export const usePreviewBroker = (id: string, reading: BrokerReading) =>
  useQuery({
    queryKey: ['broker', id, reading],
    queryFn: () => request<DematPreview>('POST', `/brokers/${id}/preview`, reading),
  });
export const useImportBroker = (id: string) =>
  useChange((reading: BrokerReading) =>
    request<{ id: string; count: number }>('POST', `/brokers/${id}/import`, reading)
  );

export const usePastTrades = () =>
  useQuery({ queryKey: ['trades'], queryFn: () => request<PastHoldingImport[]>('GET', '/investments/trades') });

export interface TradesInput extends InvestmentPlace {
  text: string;
  mapping?: TradeMapping;
  extras: StockExtra[];
}

/** Only looks at a file. Nothing is saved. */
export const usePreviewTrades = () =>
  useMutation({
    mutationFn: (body: TradesInput) => request<TradePreview>('POST', '/investments/trades/preview', body),
  });
export const useImportTrades = () =>
  useChange((body: TradesInput & { mapping: TradeMapping; keys: string[] }) =>
    request<{ id: string; stocks: number; trades: number }>('POST', '/investments/trades', body)
  );
export const useAddHandEntry = () =>
  useChange((body: { target: { holdingId: string } | (InvestmentPlace & { symbol: string }); entry: HandEntry }) =>
    request<{ holdingId: string }>('POST', '/investments/entries', body)
  );
export const useRemoveHandEntry = (holdingId: string) =>
  useChange((entryId: string) => request('DELETE', `/investments/holdings/${holdingId}/entries/${entryId}`));
export const useSetPrices = () =>
  useChange((body: { date: Day; prices: { holdingId: string; price: number }[] }) =>
    request('PUT', '/investments/prices', body)
  );

export const useUpdateEntry = () =>
  useChange(({ id, entry }: { id: string; entry: NewEntry }) => request('PUT', `/transactions/${id}`, entry));

export const useConnectAssistant = () =>
  useChange((body: { name: string; access: AiAccess; spaceIds: string[] }) =>
    request<NewAiConnection>('POST', '/assistants', body)
  );
export const useDisconnectAssistant = () => useChange((id: string) => request('DELETE', `/assistants/${id}`));
export const useDecide = () =>
  useChange(({ id, approve }: { id: string; approve: boolean }) =>
    request('POST', `/assistants/requests/${id}/decide`, { approve })
  );
export const useUndoRequest = () => useChange((id: string) => request('POST', `/assistants/requests/${id}/undo`));

export const useAssets = (space: SpaceFilter) =>
  useQuery({
    queryKey: ['assets', space],
    queryFn: () => request<Asset[]>('GET', `/assets?${new URLSearchParams({ space })}`),
  });
export const useAssetValues = (accountId: string) =>
  useQuery({
    queryKey: ['asset-values', accountId],
    queryFn: () => request<AssetValue[]>('GET', `/assets/${accountId}/values`),
  });
export const useAddAsset = () =>
  useChange((body: AssetInput) => request<{ accountId: string }>('POST', '/assets', body));
export const useUpdateAsset = (accountId: string) =>
  useChange((body: Pick<Asset, 'kind' | 'maturesOn' | 'maturityValue'>) =>
    request('PUT', `/assets/${accountId}`, body)
  );
export const useRemoveAsset = () => useChange((accountId: string) => request('DELETE', `/assets/${accountId}`));
export const useSetAssetValue = (accountId: string) =>
  useChange((body: AssetValue) => request('POST', `/assets/${accountId}/values`, body));
export const useRemoveAssetValue = (accountId: string) =>
  useChange((date: Day) => request('DELETE', `/assets/${accountId}/values/${date}`));
export const useCloseAsset = (accountId: string) =>
  useChange((body: { date: Day; payout: { toAccountId: string; amount: Paise } | null }) =>
    request('POST', `/assets/${accountId}/close`, body)
  );
export const useReopenAsset = () => useChange((accountId: string) => request('POST', `/assets/${accountId}/reopen`));

export function useGoals(space: SpaceFilter) {
  const day = today();
  return useQuery({
    queryKey: ['goals', space, day],
    queryFn: () => request<Goal[]>('GET', `/goals?${new URLSearchParams({ space, today: day })}`),
  });
}
export const useGoalEntries = (id: string) =>
  useQuery({ queryKey: ['goal-entries', id], queryFn: () => request<GoalEntry[]>('GET', `/goals/${id}/entries`) });
export const useSaveGoal = (id: string | undefined) =>
  useChange((body: GoalInput & { spaceId: string }) =>
    id ? request('PUT', `/goals/${id}`, body) : request<unknown>('POST', '/goals', body)
  );
export const useFinishGoal = (id: string) =>
  useChange((finished: boolean) => request('PUT', `/goals/${id}/finished`, { finished }));
export const useDeleteGoal = () => useChange((id: string) => request('DELETE', `/goals/${id}`));
export const useAddGoalEntry = (id: string) =>
  useChange((body: Omit<GoalEntry, 'id'>) => request('POST', `/goals/${id}/entries`, body));
export const useRemoveGoalEntry = (id: string) =>
  useChange((entryId: string) => request('DELETE', `/goals/${id}/entries/${entryId}`));

/** What the two of you paid for each other. Grows like the entries of a group. */
export const useBetween = (friend: string | undefined, pageSize: number) =>
  useQuery({
    queryKey: ['between', friend, pageSize],
    queryFn: () =>
      request<Page<FriendEntry>>(
        'GET',
        `/splitting/between?${new URLSearchParams({ friend: friend!, pageSize: String(pageSize) })}`
      ),
    enabled: friend !== undefined,
    placeholderData: keepPreviousData,
  });
export const useGroups = () =>
  useQuery({ queryKey: ['groups'], queryFn: () => request<SplitGroup[]>('GET', '/splitting/groups') });
export const useGroup = (id: string, enabled = true) =>
  useQuery({
    enabled,
    queryKey: ['group', id],
    queryFn: () => request<SplitGroupDetail>('GET', `/splitting/groups/${id}`),
  });
/** Grows by one page at a time, so the list stays in place while more is loaded. */
export const useShared = (id: string, pageSize: number) =>
  useQuery({
    queryKey: ['shared', id, pageSize],
    queryFn: () => request<Page<SharedEntry>>('GET', `/splitting/groups/${id}/entries?pageSize=${pageSize}`),
    placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[1] === id ? previous : undefined),
  });
export const useAddGroup = () =>
  useChange((body: Company & { name: string }) => request<{ id: string }>('POST', '/splitting/groups', body));
export const useDeleteGroup = () => useChange((id: string) => request('DELETE', `/splitting/groups/${id}`));
export const useAddPerson = (groupId: string) =>
  useChange((name: string) => request<{ id: string }>('POST', `/splitting/groups/${groupId}/people`, { name }));
export const useRemovePerson = (groupId: string) =>
  useChange((id: string) => request('DELETE', `/splitting/groups/${groupId}/people/${id}`));
export const useSaveShared = (groupId: string, id: string | undefined) =>
  useChange((body: SharedInput) =>
    id
      ? request('PUT', `/splitting/entries/${id}`, body)
      : request<unknown>('POST', `/splitting/groups/${groupId}/entries`, body)
  );
export const useSetSharedDeleted = () =>
  useChange(({ id, deleted }: { id: string; deleted: boolean }) =>
    deleted ? request('DELETE', `/splitting/entries/${id}`) : request('POST', `/splitting/entries/${id}/restore`)
  );
export const useRecordMoney = (id: string) =>
  useChange((body: { accountId: string | null } | { transactionId: string }) =>
    request('PUT', `/splitting/entries/${id}/money`, body)
  );
/** Own bank transactions that could be this payment. */
export const useMoneyMatches = (id: string) =>
  useQuery({
    queryKey: ['money-matches', id],
    queryFn: () => request<MoneyMatch[]>('GET', `/splitting/entries/${id}/matches`),
  });
export const useForgetMoney = (id: string) => useChange(() => request('DELETE', `/splitting/entries/${id}/money`));

// Family and friends

/** People by name, and people with a login. */
export interface Company {
  people: string[];
  contactIds: string[];
}

export const useContacts = () =>
  useQuery({ queryKey: ['contacts'], queryFn: () => request<Contact[]>('GET', '/contacts') });
export const useFriends = () => {
  const { features } = useCurrentUser();
  return useQuery({
    queryKey: ['friends'],
    queryFn: () => request<Friend[]>('GET', '/splitting/friends'),
    enabled: features.splitting,
  });
};
export const useInvitations = () =>
  useQuery({
    queryKey: ['invitations'],
    queryFn: () => request<Invitation[]>('GET', '/invitations'),
    refetchInterval: 60_000,
  });
export const useAnswerInvitation = () =>
  useChange(({ id, accept }: { id: string; accept: boolean }) => request('POST', `/invitations/${id}`, { accept }));
export const useInviteContact = () =>
  useChange((body: { spaceId: string; role: SpaceRole; userId: string; personId?: string }) =>
    request('POST', '/contacts/invite', body)
  );

export const useShareWithFamily = () =>
  useChange(({ id, familyId }: { id: string; familyId: string }) =>
    request('PUT', `/transactions/${id}/family`, { familyId })
  );
export const useTakeBack = () => useChange((id: string) => request('DELETE', `/transactions/${id}/family`));

export interface SplitNow {
  /** A group that is there, or the people to split with. */
  company: { groupId: string } | { friends: { key: string; name: string; userId: string | null }[] };
  date: Day;
  description: string;
  amount: Paise;
  category: string;
  /** Keys of people: `me`, a friend's key, or a person of the group. */
  paidBy: string;
  split: SplitInput;
  accountId: string | null;
  transactionId?: string | null;
}

/** Splits an expense. Without a group, the one with exactly these people is used, or made. */
export const useSplitNow = () =>
  useChange(async ({ company, paidBy, split, ...details }: SplitNow) => {
    let groupId: string;
    if ('groupId' in company) groupId = company.groupId;
    else {
      const contactIds = company.friends.flatMap(friend => friend.userId ?? []);
      const people = company.friends.filter(friend => !friend.userId).map(friend => friend.name);
      ({ id: groupId } = await request<{ id: string }>('POST', '/splitting/with', { people, contactIds }));
    }
    const group = await request<SplitGroupDetail>('GET', `/splitting/groups/${groupId}`);
    const idOf = (key: string): string => {
      if (key === 'me') return group.me!;
      if ('groupId' in company) return key;
      const friend = company.friends.find(item => item.key === key)!;
      const found =
        group.people.find(person => friend.userId && person.userId === friend.userId) ??
        group.people.find(person => person.name.trim().toLowerCase() === friend.name.trim().toLowerCase());
      if (!found) throw new Error(`${friend.name} is not in this group.`);
      return found.id;
    };
    const parts: SplitInput =
      split.type === 'equal'
        ? { type: 'equal', personIds: split.personIds.map(idOf) }
        : { type: split.type, parts: split.parts.map(part => ({ ...part, personId: idOf(part.personId) })) };
    const body: SharedInput = { ...details, paidById: idOf(paidBy), split: parts };
    await request('POST', `/splitting/groups/${groupId}/entries`, body);
    return { groupId, name: group.name };
  });

// Net worth and budgets

export const useNetWorth = (space: SpaceFilter) =>
  useQuery({
    queryKey: ['net-worth', space],
    queryFn: () => request<NetWorth>('GET', `/net-worth?${new URLSearchParams({ space })}`),
  });

export function useBudgets(space: SpaceFilter) {
  const day = today();
  return useQuery({
    queryKey: ['budgets', space, day],
    queryFn: () => request<Budget[]>('GET', `/budgets?${new URLSearchParams({ space, today: day })}`),
  });
}
export const useUsualSpending = (spaceId: string) =>
  useQuery({
    queryKey: ['usual', spaceId],
    queryFn: () =>
      request<UsualSpending[]>('GET', `/budgets/usual?${new URLSearchParams({ space: spaceId, today: today() })}`),
    enabled: spaceId !== '',
  });
export const useSetBudget = () => useChange((body: BudgetInput) => request<{ id: string }>('PUT', '/budgets', body));
export const useRemoveBudget = () => useChange((id: string) => request('DELETE', `/budgets/${id}`));

// Card rewards

export function useRewards(space: SpaceFilter) {
  const day = today();
  return useQuery({
    queryKey: ['rewards', space, day],
    queryFn: () => request<RewardCard[]>('GET', `/rewards?${new URLSearchParams({ space, today: day })}`),
  });
}

export interface BestCardQuery {
  space: SpaceFilter;
  category: string;
  text: string;
  amount: Paise;
}

export function useBestCards({ amount, ...rest }: BestCardQuery) {
  const params = { ...rest, amount: String(amount), today: today() };
  return useQuery({
    queryKey: ['best-cards', params],
    queryFn: () => request<RewardOffer[]>('GET', `/rewards/best?${new URLSearchParams(params)}`),
    enabled: amount > 0,
    // The list stays while another amount is typed.
    placeholderData: previous => previous,
  });
}

export const useCardOverview = (accountId: string, enabled = true) =>
  useQuery({
    queryKey: ['card-overview', accountId, today()],
    queryFn: () =>
      request<CardOverview>('GET', `/rewards/${accountId}/overview?${new URLSearchParams({ today: today() })}`),
    enabled,
  });
export const useSaveCardTerms = (accountId: string) =>
  useChange((body: CardTerms) => request('PUT', `/rewards/${accountId}/terms`, body));
export const useRewardCycles = (accountId: string) =>
  useQuery({
    queryKey: ['reward-cycles', accountId],
    queryFn: () =>
      request<RewardCycle[]>('GET', `/rewards/${accountId}/cycles?${new URLSearchParams({ today: today() })}`),
  });
export const useRewardEntries = (accountId: string) =>
  useQuery({
    queryKey: ['reward-entries', accountId],
    queryFn: () => request<RewardEntry[]>('GET', `/rewards/${accountId}/entries`),
  });
export const useSaveRewardPlan = (accountId: string) =>
  useChange((body: RewardPlan) => request('PUT', `/rewards/${accountId}`, body));
export const useRemoveRewardPlan = (accountId: string) => useChange(() => request('DELETE', `/rewards/${accountId}`));
export const useAddRewardEntry = (accountId: string) =>
  useChange((body: RewardEntryInput) => request<{ id: string }>('POST', `/rewards/${accountId}/entries`, body));
export const useRemoveRewardEntry = () => useChange((id: string) => request('DELETE', `/rewards/entries/${id}`));

// Cards and bank details

export function useVault() {
  const { features } = useCurrentUser();
  return useQuery({
    queryKey: ['vault'],
    queryFn: () => request<VaultItem[]>('GET', '/vault'),
    enabled: features.vault,
  });
}
export const useSaveVault = (id: string | undefined) =>
  useChange((body: VaultInput) =>
    id ? request('PUT', `/vault/${id}`, body) : request<unknown>('POST', '/vault', body)
  );
export const useDeleteVault = () => useChange((id: string) => request('DELETE', `/vault/${id}`));
export const useShareVault = (id: string) =>
  useChange((shares: { userId: string; expiresAt: string | null }[]) =>
    request('PUT', `/vault/${id}/shares`, { shares })
  );
export const useVaultAccess = (id: string) =>
  useQuery({ queryKey: ['vault-access', id], queryFn: () => request<VaultAccess[]>('GET', `/vault/${id}/access`) });
/** Never cached. What comes back lives only in the component that asked, and is gone when that closes. */
export const useReveal = (id: string) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => request<VaultFields>('POST', `/vault/${id}/reveal`),
    gcTime: 0,
    onSuccess: () => client.invalidateQueries({ queryKey: ['vault-access', id] }),
  });
};

// Connections and logins

export const useConnectionRequests = () =>
  useQuery({
    queryKey: ['connections'],
    queryFn: () => request<ConnectionRequest[]>('GET', '/connections'),
    refetchInterval: 60_000,
  });
export const useConnect = () => useChange((email: string) => request('POST', '/connections', { email }));
export const useAnswerConnection = () =>
  useChange(({ id, accept }: { id: string; accept: boolean }) => request('POST', `/connections/${id}`, { accept }));
export const useTakeBackRequest = () => useChange((id: string) => request('DELETE', `/connections/${id}`));
export const useDisconnect = () => useChange((userId: string) => request('DELETE', `/contacts/${userId}`));

/** Not cached, so the password is gone once the page that shows it is left. */
export const useCreateLogin = () =>
  useMutation({
    mutationFn: (body: { name: string; email: string }) => request<{ password: string }>('POST', '/admin/people', body),
    gcTime: 0,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['people'] }),
  });
export const chooseOwnPassword = (password: string) => request('POST', '/me/password', { password });

export function useHandover() {
  const { features } = useCurrentUser();
  return useQuery({
    queryKey: ['handover'],
    queryFn: () => request<Handover>('GET', '/handover'),
    enabled: features.handover,
  });
}
export const useSaveHandoverPlan = () =>
  useChange((body: Pick<Handover, 'letter' | 'showAmounts'>) => request('PUT', '/handover/plan', body));
export const useSaveHandoverNote = () =>
  useChange((body: HandoverNoteInput) => request<{ id: string }>('PUT', '/handover/notes', body));
export const useRemoveHandoverNote = () => useChange((id: string) => request('DELETE', `/handover/notes/${id}`));
export const useSaveTrustee = () =>
  useChange(({ userId, waitDays }: { userId: string; waitDays: number }) =>
    request('PUT', `/handover/trustees/${userId}`, { waitDays })
  );
export const useRemoveTrustee = () => useChange((userId: string) => request('DELETE', `/handover/trustees/${userId}`));
export const useAnswerHandover = () =>
  useChange(({ userId, allow }: { userId: string; allow: boolean }) =>
    request('POST', `/handover/trustees/${userId}/answer`, { allow })
  );
export const useAskHandover = () => useChange((ownerId: string) => request('POST', `/handover/from/${ownerId}/ask`));
export const useTakeBackHandover = () =>
  useChange((ownerId: string) => request('DELETE', `/handover/from/${ownerId}/ask`));
/** Never cached. Left out, it is the own one, as others would see it. */
export const useReadHandover = () =>
  useMutation({
    mutationFn: (ownerId: string | null) =>
      request<HandoverContent>('POST', ownerId ? `/handover/from/${ownerId}/read` : '/handover/preview'),
    gcTime: 0,
  });

export function useBankCheck() {
  const params = { space: 'all', today: today() };
  return useQuery({
    queryKey: ['bank-check', params],
    queryFn: () => request<BankCheck>('GET', `/checks?${new URLSearchParams(params)}`),
  });
}
export const useSetFindingDone = () =>
  useChange((body: { spaceId: string; key: string; done: boolean }) => request('PUT', '/checks/done', body));
export const useSetSavingsRate = () =>
  useChange(({ accountId, rate }: { accountId: string; rate: number | null }) =>
    request('PUT', `/checks/rates/${accountId}`, { rate })
  );

/** Every EMI to come of each of these loans, in the same order. */
export const useLoanSteps = (ids: string[]) =>
  useQueries({
    queries: ids.map(id => ({
      queryKey: ['loan-steps', id, today()],
      queryFn: () => request<LoanStep[]>('GET', `/loans/${id}/steps?${new URLSearchParams({ today: today() })}`),
    })),
  }).map(result => result.data);

export interface TaxQuery {
  kind: TaxKind;
  /** In hundredths of a percent. */
  incomeRate: number;
  used: Paise;
  amount?: Paise;
}
/** Asked again while someone types, so the last answer stays until the next is there. */
export const useHoldingTax = (id: string, query: TaxQuery) =>
  useQuery({
    queryKey: ['holding-tax', id, query],
    queryFn: () => {
      const params = Object.entries({ ...query, today: today() }).filter(([, value]) => value !== undefined);
      return request<TaxEstimate>(
        'GET',
        `/investments/holdings/${id}/tax?${new URLSearchParams(params.map(([name, value]) => [name, String(value)]))}`
      );
    },
    placeholderData: (previous, before) => (before?.queryKey[1] === id ? previous : undefined),
    retry: false,
  });

/** The names of everyone in each space, the person themself first. */
export function usePeopleOf(): (spaceId: string) => string[] {
  const { id, name, spaces } = useCurrentUser();
  const members = useQueries({
    queries: spaces
      .filter(space => space.kind !== 'private')
      .map(space => ({
        queryKey: ['members', space.id],
        queryFn: () => request<Member[]>('GET', `/spaces/${space.id}/members`),
      })),
  });
  const shared = spaces.filter(space => space.kind !== 'private');
  return spaceId => {
    const found = members[shared.findIndex(space => space.id === spaceId)]?.data;
    return [name, ...(found?.filter(member => member.userId !== id).map(member => member.name) ?? [])];
  };
}

export function useLoans(space: SpaceFilter = 'all') {
  const params = { space, today: today() };
  return useQuery({
    queryKey: ['loans', params],
    queryFn: () => request<LoansPage>('GET', `/loans?${new URLSearchParams(params)}`),
  });
}
/** Asked again while someone types, so the last answer stays until the next is there. */
export const useLoanPayments = (loanId: string) =>
  useQuery({
    queryKey: ['loan-payments', loanId],
    queryFn: () => request<LoanPayment[]>('GET', `/loans/${loanId}/payments`),
  });
export const useSetLoanPayment = () =>
  useChange(({ id, ...body }: { id: string; loanId: string; kind: LoanPaymentKind | null }) =>
    request('PUT', `/transactions/${id}/loan-payment`, body)
  );
export const usePrepayment = (loanId: string, input: Prepayment) =>
  useQuery({
    queryKey: ['prepayment', loanId, input],
    queryFn: () => request<PrepaymentAnswer>('POST', `/loans/${loanId}/prepayment`, { ...input, today: today() }),
    enabled: input.once > 0 || input.monthly > 0,
    placeholderData: (previous, before) => (before?.queryKey[1] === loanId ? previous : undefined),
    retry: false,
  });
export const useCheckPurchase = () =>
  useMutation({
    mutationFn: (body: { accountId: string; amount: Paise; date: Day; months: number }) =>
      request<PurchaseCheck>('POST', '/calendar/purchase', { ...body, today: today() }),
  });
