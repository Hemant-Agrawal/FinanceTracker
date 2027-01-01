import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/look_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/utils/server_words.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler_api/api.dart' show AiChange, AiRequest, AiRequestStatus, AiValue;

/// The words of the server for the change of a category.
const _category = 'Category or receiving account';

/// Behind the description, as in "Milk, 3 Jan, Groceries, HDFC". The description itself stays as it was written.
String _withCategory(Texts texts, String text) {
  final [first, ...rest] = serverText(texts, text).split(', ');
  return [first, for (final part in rest) categoryTitle(texts, part)].join(', ');
}

/// One request of an assistant. What will change is worked out by the server. Only the quoted reason is the
/// assistant's own.
class RequestCard extends ConsumerStatefulWidget {
  const RequestCard(this.request, {super.key});

  final AiRequest request;

  @override
  ConsumerState<RequestCard> createState() => _RequestCardState();
}

class _RequestCardState extends ConsumerState<RequestCard> with Sending {
  static const _few = 5;
  bool _showsAll = false;

  Future<void> _decide({required bool isApproved}) => send(
    () => ref.read(changesProvider).assistants((service) => service.decide(widget.request.id, isApproved: isApproved)),
  );

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final request = widget.request;
    final title = serverText(texts, request.title);
    final all = request.changes;
    final shown = _showsAll ? all : all.take(_few).toList();
    final hidden = all.length - shown.length;
    final small = context.styles.bodySmall;
    final status = switch (request.status) {
      AiRequestStatus.done => texts.done,
      AiRequestStatus.approved => texts.statusApproved,
      AiRequestStatus.rejected => texts.statusRejected,
      AiRequestStatus.undone => texts.statusUndone,
      _ => texts.statusWaiting,
    };
    void showAll() => setState(() => _showsAll = true);
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 4,
        children: [
          Text(title, style: context.styles.titleSmall),
          Text(
            texts.requestedLine(
              request.connection,
              request.requestedBy,
              spaceTitle(texts, request.spaceName),
              momentText(request.createdAt, texts.localeName),
            ),
            style: small,
          ),
          for (final change in shown) _ChangeLine(change),
          if (hidden > 0 && request.canDecide) Text(texts.andHidden('$hidden'), style: small),
          if (hidden > 0 && !request.canDecide)
            Align(
              alignment: AlignmentDirectional.centerStart,
              child: TextButton(onPressed: showAll, child: Text(texts.showAll('${all.length}'))),
            ),
          if (request.note case final note? when request.status == AiRequestStatus.pending)
            Text(serverText(texts, note), style: small),
          if (request.reason case final reason? when reason.isNotEmpty)
            Text(texts.assistantSays(request.connection, reason), style: small),
          FailureLine(failure),
          if (request.canDecide)
            Wrap(
              alignment: WrapAlignment.end,
              spacing: 8,
              runSpacing: 8,
              children: [
                OutlinedButton.icon(
                  onPressed: isBusy ? null : () => _decide(isApproved: false),
                  icon: const Icon(LucideIcons.x, size: 16),
                  label: Text(texts.turnDown, semanticsLabel: texts.turnDownNamed(title)),
                ),
                // Nobody should approve something they have not been shown.
                if (hidden > 0)
                  FilledButton(onPressed: showAll, child: Text(texts.showAllFirst('${all.length}')))
                else
                  FilledButton.icon(
                    onPressed: isBusy ? null : () => _decide(isApproved: true),
                    icon: const Icon(LucideIcons.check, size: 16),
                    label: Text(texts.approve, semanticsLabel: texts.approveNamed(title)),
                  ),
              ],
            )
          else
            Row(
              mainAxisAlignment: MainAxisAlignment.end,
              spacing: 12,
              children: [
                Text(status, style: small),
                if (request.canUndo)
                  OutlinedButton(
                    onPressed: isBusy
                        ? null
                        : () => send(() => ref.read(changesProvider).assistants((service) => service.undo(request.id))),
                    child: Text(texts.undo, semanticsLabel: texts.undoNamed(title)),
                  ),
              ],
            ),
        ],
      ),
    );
  }
}

class _ChangeLine extends ConsumerWidget {
  const _ChangeLine(this.change);

  final AiChange change;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final hidesAmounts = ref.watch(lookProvider.select((look) => look.hidesAmounts));
    String words(AiValue value) {
      if (value.amount case final amount?) return hidesAmounts ? '₹••••' : formatTotal(amount);
      final text = value.text ?? '';
      return change.label == _category ? categoryTitle(texts, serverText(texts, text)) : _withCategory(texts, text);
    }

    final muted = TextStyle(color: context.colors.muted);
    final AiChange(:label, :before, :after) = change;
    return Text.rich(
      TextSpan(
        children: [
          TextSpan(text: '${_withCategory(texts, label)}: ', style: muted),
          if (before != null)
            TextSpan(
              text: words(before),
              style: (after == null ? const TextStyle() : muted).copyWith(decoration: TextDecoration.lineThrough),
            ),
          if (before != null && after != null)
            WidgetSpan(
              alignment: PlaceholderAlignment.middle,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 4),
                child: Icon(
                  LucideIcons.arrowRight,
                  size: 12,
                  color: context.colors.muted,
                  semanticLabel: texts.becomes,
                ),
              ),
            ),
          if (after != null)
            TextSpan(
              text: words(after),
              style: const TextStyle(fontWeight: FontWeight.w600),
            ),
        ],
      ),
      style: context.styles.bodyMedium,
    );
  }
}
