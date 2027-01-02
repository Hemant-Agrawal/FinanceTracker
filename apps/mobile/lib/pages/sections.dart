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
import 'package:richebutler/pages/people_page.dart';
import 'package:richebutler/pages/profile_page.dart';
import 'package:richebutler/pages/reports_page.dart';
import 'package:richebutler/pages/rules_page.dart';
import 'package:richebutler/pages/splitting_page.dart';
import 'package:richebutler/pages/statements_page.dart';
import 'package:richebutler/widgets/folding_groups.dart';
import 'package:richebutler_api/api.dart' show Me;

/// A page that is opened from the menu.
///
/// The count is what waits for the person there.
typedef AppSection = ({String label, IconData icon, WidgetBuilder page, int count});

/// Pages about the same thing. The menu opens one group at a time.
typedef SectionGroup = ({String label, IconData icon, int tint, List<AppSection> sections});

/// The pages beyond the bar at the bottom, in the groups the browser has in apps/web/src/layout/navigation.ts.
/// Without features that are off, and without groups that end up empty.
List<SectionGroup> menuGroupsOf(Texts texts, Me me) {
  bool isOn(String feature) => me.features[feature] ?? false;
  return _filled([
    (
      label: texts.money,
      icon: LucideIcons.wallet,
      tint: 0,
      sections: [
        _section(texts.importStatement, LucideIcons.fileUp, const ImportPage()),
        _section(texts.statements, LucideIcons.fileText, const StatementsPage()),
        if (isOn('splitting')) _section(texts.splitting, LucideIcons.split, const SplittingPage()),
      ],
    ),
    (
      label: texts.plan,
      icon: LucideIcons.calendarClock,
      tint: 2,
      sections: [
        if (isOn('budgets')) _section(texts.budgets, LucideIcons.gauge, const BudgetsPage()),
        if (isOn('bills')) ...[
          _section(texts.billsTitle, LucideIcons.receiptText, const BillsPage()),
          _section(texts.calendarTitle, LucideIcons.calendarDays, const CalendarPage()),
        ],
        if (isOn('goals')) _section(texts.goalsTitle, LucideIcons.goal, const GoalsPage()),
      ],
    ),
    (
      label: texts.wealth,
      icon: LucideIcons.trendingUp,
      tint: 3,
      sections: [
        _section(texts.netWorth, LucideIcons.scale, const NetWorthPage()),
        if (isOn('investments')) ...[
          _section(texts.investments, LucideIcons.chartCandlestick, const InvestmentsPage()),
          if (isOn('brokers')) _section(texts.brokers, LucideIcons.plug, const BrokersPage()),
          _section(texts.worthLoans, LucideIcons.handCoins, const LoansPage()),
        ],
      ],
    ),
    (
      label: texts.insights,
      icon: LucideIcons.chartPie,
      tint: 4,
      sections: [
        if (isOn('reports')) ...[
          _section(texts.reports, LucideIcons.chartColumn, const ReportsPage()),
          _section(texts.customDashboards, LucideIcons.layoutDashboard, const DashboardsPage()),
        ],
        if (isOn('checks')) _section(texts.bankCheck, LucideIcons.badgeCheck, const BankCheckPage()),
      ],
    ),
    (
      label: texts.familyAndFriends,
      icon: LucideIcons.users,
      tint: 5,
      sections: [
        _section(texts.people, LucideIcons.userPlus, const PeoplePage()),
        if (isOn('handover')) _section(texts.handover, LucideIcons.fileHeart, const HandoverPage()),
      ],
    ),
  ]);
}

/// What is set once and rarely opened again. It has a page of its own, as in the browser.
List<SectionGroup> settingsGroupsOf(Texts texts, Me me, {int requests = 0}) {
  bool isOn(String feature) => me.features[feature] ?? false;
  return _filled([
    (
      label: texts.you,
      icon: LucideIcons.userRound,
      tint: 0,
      sections: [
        _section(texts.profile, LucideIcons.idCard, const ProfilePage()),
        _section(texts.loginAndSecurity, LucideIcons.keyRound, const LoginPage()),
        _section(texts.history, LucideIcons.history, const HistoryPage()),
        _section(texts.yourData, LucideIcons.download, const DataPage()),
        _section(texts.aboutTitle, LucideIcons.info, const AboutPage()),
      ],
    ),
    (
      label: texts.money,
      icon: LucideIcons.wallet,
      tint: 4,
      sections: [
        _section(texts.categoriesTitle, LucideIcons.tags, const CategoriesPage()),
        _section(texts.rules, LucideIcons.wandSparkles, const RulesPage()),
        if (isOn('messages')) _section(texts.bankMessages, LucideIcons.messageSquareText, const MessagesPage()),
        if (isOn('gmail')) _section(texts.bankMail, LucideIcons.mail, const GmailPage()),
      ],
    ),
    (
      label: texts.connections,
      icon: LucideIcons.plug,
      tint: 3,
      sections: [
        if (isOn('ai')) _section(texts.aiAssistants, LucideIcons.sparkles, const AssistantsPage(), count: requests),
        if (isOn('api')) _section(texts.apiKeys, LucideIcons.webhook, const ApiKeysPage()),
      ],
    ),
  ]);
}

List<SectionGroup> _filled(List<SectionGroup> groups) => groups.where((group) => group.sections.isNotEmpty).toList();

AppSection _section(String label, IconData icon, Widget page, {int count = 0}) =>
    (label: label, icon: icon, page: (_) => page, count: count);

/// The pages of a group as rows below its heading.
FoldingGroup sectionGroup(SectionGroup group, {required void Function(AppSection) onTap}) => (
  label: group.label,
  icon: group.icon,
  tint: group.tint,
  count: group.sections.fold(0, (sum, section) => sum + section.count),
  children: [
    for (final section in group.sections)
      MenuRow(
        leading: FoldedIcon(section.icon),
        label: section.label,
        count: section.count,
        onTap: () => onTap(section),
      ),
  ],
);
