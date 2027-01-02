import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/accounts_page.dart';
import 'package:richebutler/pages/entry_page.dart';
import 'package:richebutler/pages/menu_sheet.dart';
import 'package:richebutler/pages/today_page.dart';
import 'package:richebutler/pages/transactions_page.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/person_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/widgets/avatar.dart';
import 'package:richebutler/widgets/mailed_statements.dart';
import 'package:richebutler/widgets/motion.dart';
import 'package:richebutler/widgets/night.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart' show SpaceRole;

/// The frame around the main pages, with the bar at the bottom.
class HomePage extends ConsumerWidget {
  const HomePage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final open = ref.read(homeTabProvider.notifier).open;
    final chosen = ref.watch(homeTabProvider);
    final canAdd = ref.watch(signedInProvider).me.spaces.any((space) => space.role != SpaceRole.viewer);
    Widget tab(HomeTab tab, IconData icon, String label) =>
        _BarButton(icon: icon, label: label, isSelected: chosen == tab, onTap: () => open(tab));
    return PopScope(
      // Back leads to the first page before it leaves the app.
      canPop: chosen == HomeTab.today,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) open(HomeTab.today);
      },
      child: Scaffold(
        // A phone held sideways needs the room for the page itself.
        appBar: MediaQuery.sizeOf(context).height > 500
            ? AppBar(
                toolbarHeight: 52,
                titleSpacing: Sizes.side,
                backgroundColor: context.colors.surface,
                shape: Border(bottom: BorderSide(color: context.colors.line)),
                title: MediaQuery.withClampedTextScaling(maxScaleFactor: 1.2, child: const Brand()),
              )
            : null,
        body: SafeArea(
          bottom: false,
          child: MailedStatements(
            child: SlidingStack(
              index: chosen.index,
              children: [
                TodayPage(onSeeAll: () => open(HomeTab.transactions)),
                const TransactionsPage(),
                const AccountsPage(),
              ],
            ),
          ),
        ),
        bottomNavigationBar: Material(
          color: context.colors.surface,
          shape: Border(top: BorderSide(color: context.colors.line)),
          // Five names side by side have no room for the largest text.
          child: MediaQuery.withClampedTextScaling(
            maxScaleFactor: 1.2,
            child: SafeArea(
              top: false,
              child: ConstrainedBox(
                constraints: const BoxConstraints(minHeight: 56),
                child: Row(
                  children: [
                    tab(HomeTab.today, LucideIcons.house, texts.home),
                    tab(HomeTab.transactions, LucideIcons.arrowLeftRight, texts.transactions),
                    if (canAdd)
                      Expanded(
                        // Without the factor it would take all the height there is.
                        child: Center(
                          heightFactor: 1,
                          child: IconButton.filled(
                            tooltip: texts.add,
                            icon: const Icon(LucideIcons.plus, size: 22),
                            onPressed: () => showAdd(context),
                          ),
                        ),
                      ),
                    tab(HomeTab.accounts, LucideIcons.landmark, texts.accounts),
                    Expanded(
                      child: Semantics(
                        button: true,
                        label: [
                          texts.menuOf(ref.watch(signedInProvider).me.name),
                          if (ref.watch(unreadProvider).value case final unread? when unread > 0)
                            texts.unreadCount('$unread'),
                        ].join(', '),
                        child: InkWell(
                          onTap: () => showMenuSheet(context),
                          child: const Padding(
                            padding: EdgeInsets.symmetric(vertical: 12),
                            child: Center(heightFactor: 1, child: _PictureWithDot()),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _BarButton extends StatelessWidget {
  const _BarButton({required this.icon, required this.label, required this.isSelected, required this.onTap});

  final IconData icon;
  final String label;
  final bool isSelected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final color = isSelected ? context.colors.accent : context.colors.muted;
    return Expanded(
      child: Semantics(
        selected: isSelected,
        button: true,
        child: InkWell(
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 8),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(icon, size: 20, color: color),
                const SizedBox(height: 2),
                ShrinkingText(label, style: context.styles.labelSmall!.copyWith(color: color, fontSize: 11)),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// A dot says that there are notifications nobody has read.
class _PictureWithDot extends ConsumerWidget {
  const _PictureWithDot();

  @override
  Widget build(BuildContext context, WidgetRef ref) => Badge(
    isLabelVisible: (ref.watch(unreadProvider).value ?? 0) > 0,
    backgroundColor: context.colors.loss,
    smallSize: 10,
    child: const OwnAvatar(size: 32),
  );
}
