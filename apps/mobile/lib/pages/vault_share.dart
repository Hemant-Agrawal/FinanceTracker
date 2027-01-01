import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/vault_provider.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/avatar.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler_api/api.dart' show VaultAccess, VaultAction, VaultItem, VaultShareInput;

/// Says who else may see everything in it, and until when.
class VaultShareForm extends ConsumerStatefulWidget {
  const VaultShareForm(this.item, {super.key});

  final VaultItem item;

  @override
  ConsumerState<VaultShareForm> createState() => _VaultShareFormState();
}

class _VaultShareFormState extends ConsumerState<VaultShareForm> with Sending {
  /// Each person with the moment it ends, or nothing when it does not.
  late final Map<String, String?> _chosen = {for (final share in widget.item.shares) share.userId: share.expiresAt};

  /// For who is chosen next. Empty for no end.
  int? _days = 1;

  void _toggle(String userId) => setState(() {
    if (_chosen.containsKey(userId)) {
      _chosen.remove(userId);
    } else {
      final days = _days;
      _chosen[userId] = days == null ? null : DateTime.now().add(Duration(days: days)).toUtc().toIso8601String();
    }
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final contacts = ref.watch(contactsProvider);
    return FormPage(
      title: widget.item.label,
      action: texts.save,
      isBusy: isBusy,
      failure: failure,
      onSave: contacts.hasValue
          ? () => sendAndClose(
              () => ref
                  .read(changesProvider)
                  .vault(
                    (service) => service.share(widget.item.id, [
                      for (final MapEntry(key: userId, value: expiresAt) in _chosen.entries)
                        VaultShareInput(userId: userId, expiresAt: expiresAt),
                    ]),
                  ),
            )
          : null,
      children: [
        ChoicePills<int?>(
          title: texts.howLong,
          options: [(1, texts.forADay), (7, texts.forAWeek), (null, texts.untilStop)],
          chosen: _days,
          onChosen: (days) => setState(() => _days = days),
        ),
        Text(texts.withWhomAsk, style: context.styles.titleSmall),
        ...switch (contacts) {
          AsyncValue(value: []) => [Text(texts.connectFirst)],
          AsyncValue(:final value?) => [
            Panel(
              padding: EdgeInsets.zero,
              child: Column(
                children: [
                  for (final (index, person) in value.indexed) ...[
                    if (index > 0) const Divider(),
                    CheckboxListTile(
                      secondary: Avatar(person.name),
                      title: Text(person.name, style: context.styles.titleSmall),
                      subtitle: !_chosen.containsKey(person.id)
                          ? null
                          : Text(
                              _chosen[person.id] == null
                                  ? texts.untilYouStop
                                  : texts.untilMoment(momentText(_chosen[person.id]!, texts.localeName)),
                              style: context.styles.bodySmall,
                            ),
                      value: _chosen.containsKey(person.id),
                      onChanged: (_) => _toggle(person.id),
                    ),
                  ],
                ],
              ),
            ),
          ],
          AsyncError(:final error) => [
            Problem(text: failureText(texts, error), onRetry: () => ref.invalidate(contactsProvider)),
          ],
          _ => const [Skeleton(height: 120)],
        },
        Text(texts.shareNote, style: context.styles.bodySmall),
      ],
    );
  }
}

/// Everything that happened to it. For someone it is shared with, only what they did themselves and what was shared.
class VaultAccessPage extends ConsumerWidget {
  const VaultAccessPage(this.item, {super.key});

  final VaultItem item;

  /// Whole sentences, because in many languages the verb depends on who it is about. Only the owner shares.
  static String _said(Texts texts, VaultAccess entry) {
    final VaultAccess(:who, :isMe, :what) = entry;
    final person = entry.person ?? '';
    return switch (what) {
      VaultAction.add => isMe ? texts.youSaved : texts.whoSaved(who),
      VaultAction.change => isMe ? texts.youChanged : texts.whoChanged(who),
      VaultAction.reveal => isMe ? texts.youLooked : texts.whoLookedAt(who),
      VaultAction.share => isMe ? texts.youShared(person) : texts.whoShared(who),
      VaultAction.unshare => isMe ? texts.youStopped(person) : texts.whoStopped(who),
      _ => who,
    };
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final access = ref.watch(vaultAccessProvider(item.id));
    return SectionPage(
      title: item.isMine ? texts.whoLooked : texts.whenLooked,
      error: access.hasValue ? access.error : null,
      onRefresh: () => ref.refresh(vaultAccessProvider(item.id).future),
      children: switch (access) {
        AsyncValue(:final value?) => [
          Section(
            title: item.label,
            children: [
              for (final entry in value)
                ListTile(
                  leading: Avatar(entry.who),
                  title: Text(_said(texts, entry), style: context.styles.bodyMedium),
                  subtitle: Text(momentText(entry.at, texts.localeName), style: context.styles.bodySmall),
                ),
            ],
          ),
        ],
        AsyncError(:final error) => [
          Problem(text: failureText(texts, error), onRetry: () => ref.invalidate(vaultAccessProvider(item.id))),
        ],
        _ => const [Skeleton(height: 160)],
      },
    );
  }
}
