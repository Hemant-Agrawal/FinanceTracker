import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/notifications_page.dart';
import 'package:richebutler/pages/profile_page.dart';
import 'package:richebutler/pages/sections.dart';
import 'package:richebutler/pages/settings_page.dart';
import 'package:richebutler/providers/menu_provider.dart';
import 'package:richebutler/providers/person_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/version.dart';
import 'package:richebutler/widgets/avatar.dart';
import 'package:richebutler/widgets/folding_groups.dart';
import 'package:richebutler/widgets/motion.dart';
import 'package:richebutler/widgets/parts.dart';

Future<void> showMenuSheet(BuildContext context) => showModalBottomSheet<void>(
  context: context,
  isScrollControlled: true,
  useSafeArea: true,
  constraints: const BoxConstraints(maxWidth: 560),
  builder: (_) => const MenuSheet(),
);

/// Who is signed in and where, the pages that have no place in the bar, and the way out. One group is open at a time,
/// so all of it fits on most phones.
class MenuSheet extends ConsumerStatefulWidget {
  const MenuSheet({super.key});

  @override
  ConsumerState<MenuSheet> createState() => _MenuSheetState();
}

class _MenuSheetState extends ConsumerState<MenuSheet> {
  bool _isBusy = false;
  Object? _failure;

  Future<void> _signOut() async {
    setState(() {
      _isBusy = true;
      _failure = null;
    });
    try {
      await ref.read(sessionProvider.notifier).signOut();
    } on Exception catch (failure) {
      if (!mounted) return;
      setState(() {
        _failure = failure;
        _isBusy = false;
      });
    }
  }

  /// The menu closes, so the way back leads to the page it was opened from.
  void _leaveFor(WidgetBuilder page) => Navigator.of(context)
    ..pop()
    ..push(MaterialPageRoute<void>(builder: page));

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final session = ref.watch(signedInProvider);
    return SafeArea(
      child: Cascade(
        child: ListView(
          shrinkWrap: true,
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 16),
          children: arriving([
            InkWell(
              borderRadius: BorderRadius.circular(Sizes.control),
              onTap: () => _leaveFor((_) => const ProfilePage()),
              child: Row(
                spacing: Sizes.gap,
                children: [
                  const OwnAvatar(size: 56),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(session.me.name, style: context.styles.titleMedium),
                        Text(session.me.email, style: context.styles.bodySmall),
                        Text(session.address.origin, style: context.styles.bodySmall),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 8),
            FoldingGroups(
              open: ref.watch(openGroupProvider) ?? texts.money,
              onOpen: ref.read(openGroupProvider.notifier).open,
              groups: [
                for (final group in menuGroupsOf(texts, session.me))
                  sectionGroup(group, onTap: (section) => _leaveFor(section.page)),
              ],
            ),
            const Divider(height: 16),
            MenuRow(
              leading: const IconTile(icon: LucideIcons.bell, tint: 1),
              label: texts.notifications,
              count: ref.watch(unreadProvider).value ?? 0,
              onTap: () => _leaveFor((_) => const NotificationsPage()),
            ),
            MenuRow(
              leading: const IconTile(icon: LucideIcons.settings, tint: 0),
              label: texts.settings,
              count: ref.watch(waitingRequestsProvider),
              onTap: () => _leaveFor((_) => const SettingsPage()),
            ),
            const Divider(height: 16),
            MenuRow(
              leading: const IconTile(icon: LucideIcons.logOut, tint: 2),
              label: texts.logOut,
              hasPage: false,
              onTap: _isBusy ? null : _signOut,
            ),
            if (_failure case final failure?)
              Text(failureText(texts, failure), style: context.styles.bodyMedium!.copyWith(color: context.colors.loss)),
            const SizedBox(height: 8),
            // Of both, because each has its own.
            Text(texts.versions(appVersion, session.me.version), style: context.styles.bodySmall),
          ]),
        ),
      ),
    );
  }
}
