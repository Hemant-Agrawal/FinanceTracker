import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { queryClient, useMe, useServerStatus } from '@/data/api';
import { Shell } from '@/layout/shell';
import { ShellSkeleton } from '@/layout/shell-skeleton';
import { rememberInside, wasInside } from '@/lib/inside';
import { startRipples } from '@/lib/ripple';
import { PreferencesProvider } from '@/lib/preferences';
import { AccountsPage } from '@/pages/accounts';
import { BackupsPage, FeaturesPage, ReadingPage, StatusPage, UsersPage } from '@/pages/admin';
import { ApiKeysPage } from '@/pages/api-keys';
import { AssistantsPage } from '@/pages/assistants';
import { BillsPage } from '@/pages/bills';
import { ImportPage } from '@/pages/import';
import { StatementsPage } from '@/pages/statements';
import { SplitFriendPage } from '@/pages/split-friend';
import { SplitGroupPage } from '@/pages/split-group';
import { SplittingPage } from '@/pages/splitting';
import { AccountPage } from '@/pages/account';
import { BudgetsPage } from '@/pages/budgets';
import { CalendarPage } from '@/pages/calendar';
import { CardsPage } from '@/pages/cards';
import { DashboardPage, DashboardsPage } from '@/pages/dashboards';
import { BrokersPage } from '@/pages/brokers';
import { DematPage } from '@/pages/demat';
import { CategoriesPage } from '@/pages/categories';
import { NetWorthPage } from '@/pages/net-worth';
import { GoalsPage } from '@/pages/goals';
import { TradesPage } from '@/pages/stock-trades';
import { InvestmentPage } from '@/pages/investment';
import { InvestmentsPage } from '@/pages/investments';
import { StatementPage } from '@/pages/investment-statement';
import { NotFoundPage } from '@/pages/not-found';
import { PeoplePage } from '@/pages/people';
import { AuditLogPage, HistoryPage } from '@/pages/history';
import { ProfilePage } from '@/pages/profile';
import { GetAppPage } from '@/pages/get-app';
import { AboutPage } from '@/pages/about';
import { NotificationsPage } from '@/pages/notifications';
import { ReportsPage } from '@/pages/reports';
import { ReviewPage } from '@/pages/review';
import { RulesPage } from '@/pages/rules';
import { GmailPage } from '@/pages/gmail';
import { MessagesPage } from '@/pages/messages';
import { DeviceSettingsPage, NotificationSettingsPage, SettingsPage } from '@/pages/settings';
import { TodayPage } from '@/pages/today';
import { TransactionsPage } from '@/pages/transactions';
import { WalletImportPage } from '@/pages/wallet-import';
import { JoinPage, LoginPage, OwnPasswordPage, ResetPage, ServerProblemPage, SetupPage } from '@/pages/welcome';
import '@/styles.css';
import { HandoverPage } from '@/pages/handover';
import { LoanPage } from '@/pages/loan';
import { LoansPage } from '@/pages/loans';
import { BankCheckPage } from '@/pages/bank-check';

/** Shows the app to people who are logged in, and login or first setup to everyone else. */
function Gate() {
  const me = useMe();
  const status = useServerStatus();
  const isInside = me.data === undefined ? undefined : me.data !== null;
  useEffect(() => {
    if (isInside !== undefined) rememberInside(isInside);
  }, [isInside]);
  const error = me.error ?? status.error;
  if (error) {
    const retry = () => {
      void me.refetch();
      void status.refetch();
    };
    return <ServerProblemPage error={error} busy={me.isFetching || status.isFetching} onRetry={retry} />;
  }
  if (me.data?.mustChangePassword) return <OwnPasswordPage name={me.data.name} email={me.data.email} />;
  if (me.data) return <Shell />;
  if (me.isPending || !status.data) return wasInside() ? <ShellSkeleton /> : null;
  return status.data.needsSetup ? <SetupPage /> : <LoginPage />;
}

startRipples();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <PreferencesProvider>
        <BrowserRouter>
          <Routes>
            <Route path="join" element={<JoinPage />} />
            <Route path="reset" element={<ResetPage />} />
            <Route element={<Gate />}>
              <Route index element={<TodayPage />} />
              <Route path="transactions" element={<TransactionsPage />} />
              <Route path="accounts" element={<AccountsPage />} />
              <Route path="import" element={<ImportPage />} />
              <Route path="statements" element={<StatementsPage />} />
              <Route path="import/wallet" element={<WalletImportPage />} />
              <Route path="assistants" element={<AssistantsPage />} />
              <Route path="bills" element={<BillsPage />} />
              <Route path="investments" element={<InvestmentsPage />} />
              <Route path="investments/statement" element={<StatementPage />} />
              <Route path="investments/trades" element={<TradesPage />} />
              <Route path="investments/demat" element={<DematPage />} />
              <Route path="investments/brokers" element={<BrokersPage />} />
              <Route path="investments/:slug" element={<InvestmentPage />} />
              <Route path="splitting" element={<SplittingPage />} />
              <Route path="splitting/:slug" element={<SplitGroupPage />} />
              <Route path="splitting/friends/:slug" element={<SplitFriendPage />} />
              <Route path="accounts/:slug" element={<AccountPage />} />
              <Route path="budgets" element={<BudgetsPage />} />
              <Route path="cards" element={<CardsPage />} />
              <Route path="net-worth" element={<NetWorthPage />} />
              <Route path="goals" element={<GoalsPage />} />
              <Route path="people" element={<PeoplePage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="history" element={<Navigate to="/settings/history" replace />} />
              <Route path="settings/history" element={<HistoryPage />} />
              <Route path="admin/audit" element={<AuditLogPage />} />
              <Route path="settings/notifications" element={<NotificationSettingsPage />} />
              <Route path="settings/profile" element={<ProfilePage />} />
              <Route path="settings/about" element={<AboutPage />} />
              <Route path="settings/app" element={<GetAppPage />} />
              <Route path="settings/device" element={<DeviceSettingsPage />} />
              <Route path="admin" element={<UsersPage />} />
              <Route path="admin/features" element={<FeaturesPage />} />
              <Route path="admin/backups" element={<BackupsPage />} />
              <Route path="admin/reading" element={<ReadingPage />} />
              <Route path="admin/status" element={<StatusPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="dashboards" element={<DashboardsPage />} />
              <Route path="dashboards/:slug" element={<DashboardPage />} />
              <Route path="categories" element={<CategoriesPage />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="review" element={<ReviewPage />} />
              <Route path="rules" element={<RulesPage />} />
              {/* Older notifications and bookmarks. It is a part of the cards now. */}
              <Route path="rewards" element={<Navigate to="/cards" replace />} />
              <Route path="handover" element={<HandoverPage />} />
              <Route path="loans" element={<LoansPage />} />
              <Route path="loans/:slug" element={<LoanPage />} />
              <Route path="checks" element={<BankCheckPage />} />
              <Route path="keys" element={<ApiKeysPage />} />
              <Route path="messages" element={<MessagesPage />} />
              <Route path="gmail" element={<GmailPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </PreferencesProvider>
    </QueryClientProvider>
  </StrictMode>
);
