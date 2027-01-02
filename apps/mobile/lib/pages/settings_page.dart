import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/home_network_page.dart';
import 'package:richebutler/pages/sections.dart';
import 'package:richebutler/providers/look_provider.dart';
import 'package:richebutler/providers/menu_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/version.dart';
import 'package:richebutler/widgets/folding_groups.dart';
import 'package:richebutler/widgets/motion.dart';
import 'package:richebutler/widgets/night.dart';
import 'package:richebutler/widgets/parts.dart';

/// What is set once: about the person, how money is sorted, connections, and how this device shows the app.
class SettingsPage extends ConsumerStatefulWidget {
  const SettingsPage({super.key});

  @override
  ConsumerState<SettingsPage> createState() => _SettingsPageState();
}

class _SettingsPageState extends ConsumerState<SettingsPage> {
  String? _open;

  void _show(WidgetBuilder page) => Navigator.of(context).push(MaterialPageRoute<void>(builder: page));

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final session = ref.watch(signedInProvider);
    final look = ref.watch(lookProvider);
    final change = ref.read(lookProvider.notifier);
    return Scaffold(
      appBar: AppBar(title: BarTitle(texts.settings)),
      body: SafeArea(
        top: false,
        child: Cascade(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(20, 8, 20, 16),
            children: arriving([
              FoldingGroups(
                open: _open ?? texts.you,
                onOpen: (group) => setState(() => _open = group),
                groups: [
                  for (final group in settingsGroupsOf(texts, session.me, requests: ref.watch(waitingRequestsProvider)))
                    sectionGroup(group, onTap: (section) => _show(section.page)),
                  (
                    label: texts.thisDevice,
                    icon: LucideIcons.smartphone,
                    tint: 5,
                    count: 0,
                    children: [
                      const SizedBox(height: 8),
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
                      SwitchListTile(
                        contentPadding: EdgeInsets.zero,
                        title: Text(texts.hideAmounts, style: context.styles.titleSmall),
                        value: look.hidesAmounts,
                        onChanged: (_) => change.toggleAmounts(),
                      ),
                      ListTile(
                        contentPadding: EdgeInsets.zero,
                        leading: const FoldedIcon(LucideIcons.house),
                        title: Text(texts.homeNetwork, style: context.styles.titleSmall),
                        subtitle: RouteText(session.api.route),
                        onTap: () => _show((_) => HomeNetworkPage(session.api.route)),
                      ),
                      MenuRow(
                        leading: const FoldedIcon(LucideIcons.scale),
                        label: texts.licences,
                        onTap: () =>
                            showLicensePage(context: context, applicationName: appName, applicationVersion: appVersion),
                      ),
                    ],
                  ),
                ],
              ),
            ]),
          ),
        ),
      ),
    );
  }
}
