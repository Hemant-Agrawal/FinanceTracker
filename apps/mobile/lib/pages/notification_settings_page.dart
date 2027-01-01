import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/person_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/transaction_filter.dart' show toggled;
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler_api/api.dart' show NotificationCategory, ReminderInput, ServerRole;

/// Which notifications someone gets, and when the daily summary of payments comes.
class NotificationSettingsPage extends ConsumerStatefulWidget {
  const NotificationSettingsPage({super.key});

  @override
  ConsumerState<NotificationSettingsPage> createState() => _NotificationSettingsPageState();
}

class _NotificationSettingsPageState extends ConsumerState<NotificationSettingsPage> with Sending {
  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final me = ref.watch(signedInProvider).me;
    final muted = me.muted.toSet();
    final now = me.reminders;
    final isOff = muted.contains(NotificationCategory.bills);
    final device = ref.watch(timezoneProvider).value;
    final changes = ref.read(changesProvider);
    void save({int? hour, String? timezone, bool? email, bool? showAmounts}) => send(
      () => changes.person(
        (service) => service.setReminders(
          ReminderInput(
            hour: hour ?? now.hour,
            timezone: timezone ?? now.timezone,
            email: email ?? now.email,
            showAmounts: showAmounts ?? now.showAmounts,
          ),
        ),
      ),
    );
    Widget choice(String label, String about, {required bool isOn, required ValueChanged<bool>? onChanged}) =>
        SwitchListTile(
          contentPadding: const EdgeInsets.symmetric(horizontal: Sizes.side),
          title: Text(label, style: context.styles.titleSmall),
          subtitle: Text(about, style: context.styles.bodySmall),
          value: isOn,
          onChanged: isBusy ? null : onChanged,
        );
    Widget kind(NotificationCategory category, String label, String about) => choice(
      label,
      about,
      isOn: !muted.contains(category),
      onChanged: (_) => send(() => changes.person((service) => service.mute(toggled(muted, category)))),
    );
    return SectionPage(
      title: texts.notificationSettings,
      onRefresh: changes.refreshPerson,
      children: [
        if (failure != null) FailureLine(failure),
        Section(
          title: texts.notifications,
          children: [
            kind(NotificationCategory.bills, texts.muteBills, texts.muteBillsText),
            kind(NotificationCategory.approvals, texts.aiAssistants, texts.muteAiText),
            if (me.role == ServerRole.admin)
              kind(NotificationCategory.updates, texts.muteUpdates, texts.muteUpdatesText),
            kind(NotificationCategory.people, texts.mutePeople, texts.mutePeopleText),
            Padding(
              padding: const EdgeInsets.all(Sizes.side),
              child: Text(texts.securityAlways, style: context.styles.bodySmall),
            ),
          ],
        ),
        if (isOff)
          Section(
            title: texts.paymentReminders,
            children: [
              Padding(
                padding: const EdgeInsets.all(Sizes.side),
                child: Text(texts.offUnder, style: context.styles.bodySmall),
              ),
            ],
          )
        else ...[
          OptionTile<int>(
            icon: const IconTile(icon: LucideIcons.clock, tint: 2),
            label: texts.summaryAt,
            chosen: now.hour,
            options: [
              for (var hour = 0; hour < 24; hour++)
                (hour, DateFormat.jm(texts.localeName).format(DateTime(2026, 1, 1, hour))),
            ],
            onChosen: (hour) => save(hour: hour),
          ),
          Text(texts.zoneText(now.timezone), style: context.styles.bodySmall),
          if (device != null && !_isSameZone(device, now.timezone))
            OutlinedButton(
              onPressed: isBusy ? null : () => save(timezone: device),
              child: Text(texts.useZone(device)),
            ),
          Section(
            title: texts.paymentReminders,
            children: [
              choice(
                texts.alsoEmail,
                texts.alsoEmailText(me.email),
                isOn: now.email,
                onChanged: (isOn) => save(email: isOn),
              ),
              choice(
                texts.emailAmounts,
                texts.emailAmountsText,
                isOn: now.showAmounts,
                onChanged: now.email ? (isOn) => save(showAmounts: isOn) : null,
              ),
            ],
          ),
        ],
        Text(texts.pushOnWebsite, style: context.styles.bodySmall),
      ],
    );
  }
}

/// Older phones still say Calcutta.
bool _isSameZone(String one, String other) {
  String newest(String zone) => zone == 'Asia/Calcutta' ? 'Asia/Kolkata' : zone;
  return newest(one) == newest(other);
}
