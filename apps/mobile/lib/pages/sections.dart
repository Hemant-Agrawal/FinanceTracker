import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/about_page.dart';
import 'package:richebutler/pages/api_keys_page.dart';
import 'package:richebutler/pages/assistants_page.dart';
import 'package:richebutler/pages/bank_check_page.dart';
import 'package:richebutler/pages/bills_page.dart';
import 'package:richebutler/pages/brokers_page.dart';
import 'package:richebutler/pages/budgets_page.dart';
import 'package:richebutler/pages/calendar_page.dart';
import 'package:richebutler/pages/categories_page.dart';
import 'package:richebutler/pages/dashboards_page.dart';
import 'package:richebutler/pages/data_page.dart';
import 'package:richebutler/pages/gmail_page.dart';
import 'package:richebutler/pages/goals_page.dart';
import 'package:richebutler/pages/handover_page.dart';
import 'package:richebutler/pages/history_page.dart';
import 'package:richebutler/pages/import_page.dart';
import 'package:richebutler/pages/investments_page.dart';
import 'package:richebutler/pages/loans_page.dart';
import 'package:richebutler/pages/login_page.dart';
import 'package:richebutler/pages/messages_page.dart';
import 'package:richebutler/pages/net_worth_page.dart';
import 'package:richebutler/pages/notifications_page.dart';
import 'package:richebutler/pages/people_page.dart';
import 'package:richebutler/pages/profile_page.dart';
import 'package:richebutler/pages/reports_page.dart';
import 'package:richebutler/pages/rules_page.dart';
import 'package:richebutler/pages/splitting_page.dart';
import 'package:richebutler/pages/statements_page.dart';
import 'package:richebutler_api/api.dart' show Me;

/// A page that is opened from the menu.
typedef AppSection = ({String label, IconData icon, int tint, WidgetBuilder page, int? count});

/// What waits for the person, shown as a number next to its page.
typedef Waiting = ({int unread, int requests});

/// The pages beyond the bar at the bottom, in the groups the browser has in apps/web/src/layout/navigation.ts.
/// Without features that are off, and without groups that end up empty.
List<(String, List<AppSection>)> sectionsOf(Texts texts, Me me, {Waiting waiting = (unread: 0, requests: 0)}) {
  bool isOn(String feature) => me.features[feature] ?? false;
  return [
    (
      texts.money,
      <AppSection>[
        _section(texts.importStatement, LucideIcons.fileUp, 3, const ImportPage()),
        _section(texts.statements, LucideIcons.fileText, 0, const StatementsPage()),
        _section(texts.categoriesTitle, LucideIcons.tags, 4, const CategoriesPage()),
        _section(texts.rules, LucideIcons.wandSparkles, 5, const RulesPage()),
        if (isOn('messages')) _section(texts.bankMessages, LucideIcons.messageSquareText, 1, const MessagesPage()),
        if (isOn('gmail')) _section(texts.bankMail, LucideIcons.mail, 2, const GmailPage()),
        if (isOn('splitting')) _section(texts.splitting, LucideIcons.split, 1, const SplittingPage()),
      ],
    ),
    (
      texts.plan,
      <AppSection>[
        if (isOn('budgets')) _section(texts.budgets, LucideIcons.gauge, 0, const BudgetsPage()),
        if (isOn('bills')) ...[
          _section(texts.billsTitle, LucideIcons.receiptText, 2, const BillsPage()),
          _section(texts.calendarTitle, LucideIcons.calendarDays, 5, const CalendarPage()),
        ],
        if (isOn('goals')) _section(texts.goalsTitle, LucideIcons.goal, 3, const GoalsPage()),
      ],
    ),
    (
      texts.wealth,
      <AppSection>[
        _section(texts.netWorth, LucideIcons.scale, 1, const NetWorthPage()),
        if (isOn('investments')) ...[
          _section(texts.investments, LucideIcons.trendingUp, 3, const InvestmentsPage()),
          if (isOn('brokers')) _section(texts.brokers, LucideIcons.plug, 1, const BrokersPage()),
          _section(texts.worthLoans, LucideIcons.handCoins, 4, const LoansPage()),
        ],
      ],
    ),
    (
      texts.insights,
      <AppSection>[
        if (isOn('reports')) ...[
          _section(texts.reports, LucideIcons.chartPie, 0, const ReportsPage()),
          _section(texts.customDashboards, LucideIcons.layoutDashboard, 3, const DashboardsPage()),
        ],
        if (isOn('checks')) _section(texts.bankCheck, LucideIcons.badgeCheck, 1, const BankCheckPage()),
      ],
    ),
    (
      texts.familyAndFriends,
      <AppSection>[
        _section(texts.people, LucideIcons.users, 2, const PeoplePage()),
        if (isOn('handover')) _section(texts.handover, LucideIcons.fileHeart, 5, const HandoverPage()),
      ],
    ),
    (
      texts.you,
      <AppSection>[
        _section(texts.profile, LucideIcons.userRound, 0, const ProfilePage()),
        _section(texts.loginAndSecurity, LucideIcons.keyRound, 4, const LoginPage()),
        _section(texts.notifications, LucideIcons.bell, 2, const NotificationsPage(), count: waiting.unread),
        _section(texts.history, LucideIcons.history, 5, const HistoryPage()),
        _section(texts.yourData, LucideIcons.download, 3, const DataPage()),
        _section(texts.aboutTitle, LucideIcons.info, 1, const AboutPage()),
      ],
    ),
    (
      texts.connections,
      <AppSection>[
        if (isOn('ai'))
          _section(texts.aiAssistants, LucideIcons.sparkles, 3, const AssistantsPage(), count: waiting.requests),
        if (isOn('api')) _section(texts.apiKeys, LucideIcons.webhook, 4, const ApiKeysPage()),
      ],
    ),
  ].where((group) => group.$2.isNotEmpty).toList();
}

AppSection _section(String label, IconData icon, int tint, Widget page, {int? count}) =>
    (label: label, icon: icon, tint: tint, page: (_) => page, count: count);
