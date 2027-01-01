import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/home_network_page.dart';
import 'package:richebutler/pages/sections.dart';
import 'package:richebutler/providers/assistants_provider.dart';
import 'package:richebutler/providers/look_provider.dart';
import 'package:richebutler/providers/person_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/version.dart';
import 'package:richebutler/widgets/avatar.dart';
import 'package:richebutler/widgets/motion.dart';
import 'package:richebutler/widgets/night.dart';
import 'package:richebutler/widgets/parts.dart';

Future<void> showMenuSheet(BuildContext context) => showModalBottomSheet<void>(
  context: context,
  isScrollControlled: true,
  useSafeArea: true,
  constraints: const BoxConstraints(maxWidth: 560),
  builder: (_) => const MenuSheet(),
);

/// Who is signed in and where, the pages that have no place in the bar, how the app looks, and the way out.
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

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final session = ref.watch(signedInProvider);
    final waiting = (
      unread: ref.watch(unreadProvider).value ?? 0,
      requests: !(session.me.features['ai'] ?? false)
          ? 0
          : (ref.watch(aiRequestsProvider).value ?? const []).where((request) => request.canDecide).length,
    );
    final look = ref.watch(lookProvider);
    final change = ref.read(lookProvider.notifier);
    return SafeArea(
      child: Cascade(
        child: ListView(
          shrinkWrap: true,
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 16),
          children: arriving([
            Row(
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
            for (final (title, sections) in sectionsOf(texts, session.me, waiting: waiting)) ...[
              const SizedBox(height: Sizes.side),
              Semantics(header: true, child: Text(title, style: context.styles.bodySmall)),
              for (final section in sections)
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: IconTile(icon: section.icon, tint: section.tint),
                  title: Text(section.label, style: context.styles.titleSmall),
                  trailing: Row(
                    mainAxisSize: MainAxisSize.min,
                    spacing: 8,
                    children: [
                      if (section.count case final count? when count > 0)
                        Badge(label: Text('$count'), backgroundColor: context.colors.loss),
                      Icon(LucideIcons.chevronRight, size: 18, color: context.colors.muted),
                    ],
                  ),
                  onTap: () => Navigator.of(context)
                    ..pop()
                    ..push(MaterialPageRoute<void>(builder: section.page)),
                ),
            ],
            const Divider(height: 24),
            Text(texts.theme, style: context.styles.titleSmall),
            const SizedBox(height: 6),
            SegmentedButton(
              showSelectedIcon: false,
              segments: [
                ButtonSegment(value: ThemeMode.light, label: ShrinkingText(texts.light)),
                ButtonSegment(value: ThemeMode.dark, label: ShrinkingText(texts.dark)),
                ButtonSegment(value: ThemeMode.system, label: ShrinkingText(texts.followDevice)),
              ],
              selected: {look.theme},
              onSelectionChanged: (chosen) => change.setTheme(chosen.first),
            ),
            const SizedBox(height: 8),
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: Text(texts.hideAmounts, style: context.styles.titleSmall),
              value: look.hidesAmounts,
              onChanged: (_) => change.toggleAmounts(),
            ),
            const Divider(),
            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: const Icon(LucideIcons.house, size: 18),
              title: Text(texts.homeNetwork, style: context.styles.titleSmall),
              subtitle: RouteText(session.api.route),
              onTap: () =>
                  Navigator.of(context)
                      .push(MaterialPageRoute<void>(builder: (_) => HomeNetworkPage(session.api.route))),
            ),
            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: const Icon(LucideIcons.scale, size: 18),
              title: Text(texts.licences, style: context.styles.titleSmall),
              onTap: () => showLicensePage(context: context, applicationName: appName, applicationVersion: appVersion),
            ),
            ListTile(
              contentPadding: EdgeInsets.zero,
              enabled: !_isBusy,
              leading: const Icon(LucideIcons.logOut, size: 18),
              title: Text(texts.logOut, style: context.styles.titleSmall),
              onTap: _signOut,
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
