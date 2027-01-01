import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/budgets_page.dart';
import 'package:richebutler/pages/net_worth_page.dart';
import 'package:richebutler_api/api.dart' show Me;

/// A page that is opened from the menu.
typedef AppSection = ({String label, IconData icon, int tint, WidgetBuilder page});

/// The pages beyond the bar at the bottom, in the groups the browser has in apps/web/src/layout/navigation.ts.
/// Without features that are off, and without groups that end up empty.
List<(String, List<AppSection>)> sectionsOf(Texts texts, Me me) {
  bool isOn(String feature) => me.features[feature] ?? false;
  return [
    (
      texts.plan,
      <AppSection>[
        if (isOn('budgets')) (label: texts.budgets, icon: LucideIcons.gauge, tint: 0, page: (_) => const BudgetsPage()),
      ],
    ),
    (
      texts.wealth,
      <AppSection>[(label: texts.netWorth, icon: LucideIcons.scale, tint: 1, page: (_) => const NetWorthPage())],
    ),
  ].where((group) => group.$2.isNotEmpty).toList();
}
