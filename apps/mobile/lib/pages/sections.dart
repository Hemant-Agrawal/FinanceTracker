import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/bank_check_page.dart';
import 'package:richebutler/pages/bills_page.dart';
import 'package:richebutler/pages/brokers_page.dart';
import 'package:richebutler/pages/budgets_page.dart';
import 'package:richebutler/pages/calendar_page.dart';
import 'package:richebutler/pages/categories_page.dart';
import 'package:richebutler/pages/dashboards_page.dart';
import 'package:richebutler/pages/gmail_page.dart';
import 'package:richebutler/pages/goals_page.dart';
import 'package:richebutler/pages/handover_page.dart';
import 'package:richebutler/pages/import_page.dart';
import 'package:richebutler/pages/investments_page.dart';
import 'package:richebutler/pages/loans_page.dart';
import 'package:richebutler/pages/messages_page.dart';
import 'package:richebutler/pages/net_worth_page.dart';
import 'package:richebutler/pages/people_page.dart';
import 'package:richebutler/pages/reports_page.dart';
import 'package:richebutler/pages/rules_page.dart';
import 'package:richebutler/pages/splitting_page.dart';
import 'package:richebutler/pages/statements_page.dart';
import 'package:richebutler_api/api.dart' show Me;

/// A page that is opened from the menu.
typedef AppSection = ({String label, IconData icon, int tint, WidgetBuilder page});

/// The pages beyond the bar at the bottom, in the groups the browser has in apps/web/src/layout/navigation.ts.
/// Without features that are off, and without groups that end up empty.
List<(String, List<AppSection>)> sectionsOf(Texts texts, Me me) {
  bool isOn(String feature) => me.features[feature] ?? false;
  return [
    (
      texts.money,
      <AppSection>[
        (label: texts.importStatement, icon: LucideIcons.fileUp, tint: 3, page: (_) => const ImportPage()),
        (label: texts.statements, icon: LucideIcons.fileText, tint: 0, page: (_) => const StatementsPage()),
        (label: texts.categoriesTitle, icon: LucideIcons.tags, tint: 4, page: (_) => const CategoriesPage()),
        (label: texts.rules, icon: LucideIcons.wandSparkles, tint: 5, page: (_) => const RulesPage()),
        if (isOn('messages'))
          (label: texts.bankMessages, icon: LucideIcons.messageSquareText, tint: 1, page: (_) => const MessagesPage()),
        if (isOn('gmail')) (label: texts.bankMail, icon: LucideIcons.mail, tint: 2, page: (_) => const GmailPage()),
        if (isOn('splitting'))
          (label: texts.splitting, icon: LucideIcons.split, tint: 1, page: (_) => const SplittingPage()),
      ],
    ),
    (
      texts.plan,
      <AppSection>[
        if (isOn('budgets')) (label: texts.budgets, icon: LucideIcons.gauge, tint: 0, page: (_) => const BudgetsPage()),
        if (isOn('bills')) ...[
          (label: texts.billsTitle, icon: LucideIcons.receiptText, tint: 2, page: (_) => const BillsPage()),
          (label: texts.calendarTitle, icon: LucideIcons.calendarDays, tint: 5, page: (_) => const CalendarPage()),
        ],
        if (isOn('goals')) (label: texts.goalsTitle, icon: LucideIcons.goal, tint: 3, page: (_) => const GoalsPage()),
      ],
    ),
    (
      texts.wealth,
      <AppSection>[
        (label: texts.netWorth, icon: LucideIcons.scale, tint: 1, page: (_) => const NetWorthPage()),
        if (isOn('investments')) ...[
          (label: texts.investments, icon: LucideIcons.trendingUp, tint: 3, page: (_) => const InvestmentsPage()),
          if (isOn('brokers'))
            (label: texts.brokers, icon: LucideIcons.plug, tint: 1, page: (_) => const BrokersPage()),
          (label: texts.worthLoans, icon: LucideIcons.handCoins, tint: 4, page: (_) => const LoansPage()),
        ],
      ],
    ),
    (
      texts.insights,
      <AppSection>[
        if (isOn('reports')) ...[
          (label: texts.reports, icon: LucideIcons.chartPie, tint: 0, page: (_) => const ReportsPage()),
          (
            label: texts.customDashboards,
            icon: LucideIcons.layoutDashboard,
            tint: 3,
            page: (_) => const DashboardsPage(),
          ),
        ],
        if (isOn('checks'))
          (label: texts.bankCheck, icon: LucideIcons.badgeCheck, tint: 1, page: (_) => const BankCheckPage()),
      ],
    ),
    (
      texts.familyAndFriends,
      <AppSection>[
        (label: texts.people, icon: LucideIcons.users, tint: 2, page: (_) => const PeoplePage()),
        if (isOn('handover'))
          (label: texts.handover, icon: LucideIcons.fileHeart, tint: 5, page: (_) => const HandoverPage()),
      ],
    ),
  ].where((group) => group.$2.isNotEmpty).toList();
}
