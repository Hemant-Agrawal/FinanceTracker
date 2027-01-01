import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/notification_link.dart';
import 'package:richebutler/pages/notification_settings_page.dart';
import 'package:richebutler/providers/person_provider.dart';
import 'package:richebutler/services/person_service.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/server_words.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler_api/api.dart' as api show Notification;
import 'package:richebutler_api/api.dart' show NotificationCategory, NotificationPage;

IconData _iconOf(NotificationCategory category) => switch (category) {
  NotificationCategory.security => LucideIcons.shieldCheck,
  NotificationCategory.people => LucideIcons.users,
  NotificationCategory.backup => LucideIcons.hardDrive,
  NotificationCategory.bills => LucideIcons.calendarClock,
  NotificationCategory.approvals => LucideIcons.sparkles,
  NotificationCategory.updates => LucideIcons.circleArrowUp,
  _ => LucideIcons.bell,
};

/// What the server told someone, newest first.
class NotificationsPage extends ConsumerStatefulWidget {
  const NotificationsPage({super.key});

  @override
  ConsumerState<NotificationsPage> createState() => _NotificationsPageState();
}

class _NotificationsPageState extends ConsumerState<NotificationsPage> with Sending {
  bool _unreadOnly = false;
  int _count = PersonService.notificationSize;

  /// Stays while more are on their way.
  NotificationPage? _last;

  Future<void> _change(Future<void> Function(PersonService service) change) => send(() async {
    await change(ref.read(personServiceProvider));
    ref
      ..invalidate(notificationsProvider)
      ..invalidate(unreadProvider);
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final provider = notificationsProvider((unreadOnly: _unreadOnly, count: _count));
    final asked = ref.watch(provider);
    if (asked.hasValue) _last = asked.value;
    final page = asked.value ?? (asked.isLoading ? _last : null);
    final rows = page?.rows ?? const <api.Notification>[];
    final unread = ref.watch(unreadProvider).value ?? 0;
    return SectionPage(
      title: texts.notifications,
      error: page != null ? asked.error : null,
      onRefresh: () {
        ref.invalidate(unreadProvider);
        return ref.refresh(provider.future);
      },
      action: IconButton(
        tooltip: texts.notificationSettings,
        icon: const Icon(LucideIcons.settings, size: 20),
        onPressed: () => openPage(context, const NotificationSettingsPage()),
      ),
      children: [
        ChoicePills<bool>(
          options: [(false, texts.all), (true, texts.unreadWord)],
          chosen: _unreadOnly,
          onChosen: (unreadOnly) => setState(() {
            _unreadOnly = unreadOnly;
            _count = PersonService.notificationSize;
            _last = null;
          }),
        ),
        if (unread > 0)
          Align(
            alignment: AlignmentDirectional.centerStart,
            child: OutlinedButton(
              onPressed: isBusy ? null : () => _change((service) => service.readAll()),
              child: Text(texts.markAllRead),
            ),
          ),
        if (failure != null) FailureLine(failure),
        if (page == null)
          asked.hasError
              ? Problem(text: failureText(texts, asked.error!), onRetry: () => ref.invalidate(provider))
              : const Skeleton(height: 240)
        else if (rows.isEmpty)
          Panel(
            child: _unreadOnly
                ? Message(icon: LucideIcons.circleCheck, title: texts.upToDate, text: texts.nothingUnread)
                : Message(icon: LucideIcons.bellOff, title: texts.noNotifications, text: texts.noNotificationsText),
          )
        else
          Panel(
            padding: EdgeInsets.zero,
            child: Column(
              children: [
                for (final (index, item) in rows.indexed) ...[
                  if (index > 0) const Divider(),
                  _Row(
                    item,
                    onOpen: () {
                      if (!item.read) _change((service) => service.markNotification(item.id, isRead: true));
                      if (item.link case final link?) openNotificationLink(context, ref, link);
                    },
                    onMark: isBusy
                        ? null
                        : () => _change((service) => service.markNotification(item.id, isRead: !item.read)),
                  ),
                ],
              ],
            ),
          ),
        if (page != null && rows.length < page.total)
          Center(
            child: OutlinedButton(
              // The server answers at most 500 at a time.
              onPressed: asked.isLoading || _count >= 500
                  ? null
                  : () => setState(() => _count += PersonService.notificationSize),
              child: Text(texts.loadMore),
            ),
          ),
      ],
    );
  }
}

class _Row extends StatelessWidget {
  const _Row(this.item, {required this.onOpen, required this.onMark});

  final api.Notification item;
  final VoidCallback onOpen;
  final VoidCallback? onMark;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final title = serverText(texts, item.title);
    return InkWell(
      onTap: onOpen,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(Sizes.side, 10, 4, 10),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 12,
          children: [
            Padding(
              padding: const EdgeInsets.only(top: 2),
              child: Icon(
                _iconOf(item.category),
                size: 18,
                color: item.read ? context.colors.muted : context.colors.accent,
              ),
            ),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    semanticsLabel: item.read ? null : '${texts.unreadPrefix} $title',
                    style: item.read ? context.styles.bodyMedium : context.styles.titleSmall,
                  ),
                  if (item.body case final body?) Text(serverText(texts, body), style: context.styles.bodySmall),
                  Text(momentText(item.createdAt, texts.localeName), style: context.styles.bodySmall),
                ],
              ),
            ),
            IconButton(
              tooltip: item.read ? texts.markUnread : texts.markRead,
              icon: Icon(item.read ? LucideIcons.mail : LucideIcons.mailOpen, size: 18),
              onPressed: onMark,
            ),
          ],
        ),
      ),
    );
  }
}
