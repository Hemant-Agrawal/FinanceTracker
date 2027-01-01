import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/split_form.dart';
import 'package:richebutler/pages/split_group_page.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/providers/splitting_provider.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler_api/api.dart' show SpaceKind, SpaceRole, Transaction, TransactionType;

/// For an expense that is already there: split it, or make it one of the family. Both can be undone.
class ShareActions extends ConsumerStatefulWidget {
  const ShareActions(this.row, {super.key});

  final Transaction row;

  @override
  ConsumerState<ShareActions> createState() => _ShareActionsState();
}

class _ShareActionsState extends ConsumerState<ShareActions> with Sending {
  Transaction get row => widget.row;

  void _instead(Widget page, {bool isForm = false}) =>
      (Navigator.of(context)..pop()).push(MaterialPageRoute<void>(fullscreenDialog: isForm, builder: (_) => page));

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final spaces = ref.watch(signedInProvider).me.spaces;
    final hasSplitting = ref.watch(hasSplittingProvider);
    final isOwn = spaces.any((space) => space.id == row.spaceId && space.kind == SpaceKind.private);
    if (row.split case final split?) {
      if (!hasSplitting) return const SizedBox.shrink();
      return Align(
        alignment: AlignmentDirectional.centerStart,
        child: TextButton.icon(
          onPressed: () => _instead(SplitGroupPage(split.groupId, name: split.name)),
          icon: const Icon(LucideIcons.split, size: 16),
          label: Text(texts.openNamed(split.name)),
        ),
      );
    }
    if (row.family case final family? when isOwn) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(texts.youPaidForFamily(family), style: context.styles.bodyMedium),
          if (row.canEdit)
            TextButton.icon(
              onPressed: isBusy
                  ? null
                  : () =>
                        sendAndClose(() => ref.read(changesProvider).splitting((service) => service.takeBack(row.id))),
              icon: const Icon(LucideIcons.undo2, size: 16),
              label: Text(texts.makeMine),
            ),
          FailureLine(failure),
        ],
      );
    }
    if (!isOwn || !row.canEdit || row.type != TransactionType.expense) return const SizedBox.shrink();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (hasSplitting)
          TextButton.icon(
            onPressed: isBusy ? null : () => _instead(SplitForm(row: row), isForm: true),
            icon: const Icon(LucideIcons.split, size: 16),
            label: Text(texts.splitThis),
          ),
        for (final family in spaces)
          if (family.kind == SpaceKind.family && family.role != SpaceRole.viewer)
            TextButton.icon(
              onPressed: isBusy
                  ? null
                  : () => sendAndClose(
                      () =>
                          ref.read(changesProvider).splitting((service) => service.shareWithFamily(row.id, family.id)),
                    ),
              icon: const Icon(LucideIcons.house, size: 16),
              label: Text(texts.itWasFor(family.name)),
            ),
        FailureLine(failure),
      ],
    );
  }
}
