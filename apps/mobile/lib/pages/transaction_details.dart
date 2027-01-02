import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/entry_page.dart';
import 'package:richebutler/pages/history_page.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/attached_files.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/loan_payment.dart';
import 'package:richebutler/widgets/motion.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/reward_text.dart';
import 'package:richebutler/widgets/share_actions.dart';
import 'package:richebutler_api/api.dart' show Transaction, TransactionType;

Future<void> showTransaction(BuildContext context, Transaction row) => showModalBottomSheet<void>(
  context: context,
  isScrollControlled: true,
  useSafeArea: true,
  constraints: const BoxConstraints(maxWidth: 560),
  builder: (_) => TransactionDetails(row),
);

/// Everything about one transaction, with what can be done about it at the bottom.
class TransactionDetails extends ConsumerStatefulWidget {
  const TransactionDetails(this.row, {super.key});

  final Transaction row;

  @override
  ConsumerState<TransactionDetails> createState() => _TransactionDetailsState();
}

class _TransactionDetailsState extends ConsumerState<TransactionDetails> {
  Object? _failure;
  bool _isBusy = false;

  Transaction get row => widget.row;

  Future<void> _edit() async {
    final navigator = Navigator.of(context)..pop();
    await navigator.push(MaterialPageRoute<void>(fullscreenDialog: true, builder: (_) => EntryPage(row: row)));
  }

  Future<void> _delete() async {
    final texts = Texts.of(context);
    final name = fixedName(texts, row.description);
    final isSure = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(texts.deleteTitle(name)),
        content: Text(texts.deleteText),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: Text(texts.cancel)),
          TextButton(
            style: TextButton.styleFrom(foregroundColor: context.colors.loss),
            onPressed: () => Navigator.pop(context, true),
            child: Text(texts.delete),
          ),
        ],
      ),
    );
    if (isSure != true || !mounted) return;
    setState(() {
      _isBusy = true;
      _failure = null;
    });
    final messenger = ScaffoldMessenger.of(context);
    try {
      await ref.read(changesProvider).money((service) => service.delete(row.id));
      messenger.showSnackBar(SnackBar(content: Text(texts.deleted(name))));
      if (mounted) Navigator.pop(context);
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
    final colors = context.colors;
    final muted = context.styles.bodyMedium!.copyWith(color: colors.muted);
    final isMoved = row.type == TransactionType.transfer;
    final space = ref.watch(signedInProvider).me.spaces.where((space) => space.id == row.spaceId).firstOrNull;
    final parts = row.parts ?? const [];
    final tags = [
      if (row.needsReview) Tagged(icon: LucideIcons.circleQuestionMark, label: texts.toCheck, color: colors.due),
      if (row.split case final split?) Tagged(icon: LucideIcons.split, label: texts.splitIn(split.name)),
      if (row.family case final family?)
        Tagged(icon: LucideIcons.house, label: texts.forFamily(family))
      else if (row.acrossSpaces && isMoved)
        Tagged(icon: LucideIcons.arrowLeftRight, label: texts.betweenSpaces),
      if (row.refunded > 0) Tagged(icon: LucideIcons.undo2, label: texts.moneyCameBack),
      for (final tag in row.tags) Tagged(icon: LucideIcons.tag, label: tag),
    ];
    final details = [
      (texts.date, Day(row.date).full(texts.localeName)),
      (isMoved ? texts.from : texts.account, accountOf(texts, row)),
      if (isMoved || parts.isEmpty) (isMoved ? texts.to : texts.category, categoryOf(texts, row)),
      if (space != null) (texts.space, spaceTitle(texts, space.name)),
      if (row.people.length > 1) (texts.people, row.people.join(', ')),
      if (row.bankText case final bankText?) (texts.bankWrote, bankText),
      (texts.addedBy, row.addedByName),
    ];
    final amounts = context.styles.titleLarge!;
    return SafeArea(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Flexible(
            child: Cascade(
              child: ListView(
                shrinkWrap: true,
                padding: const EdgeInsets.fromLTRB(20, 0, 20, 16),
                children: arriving([
                  Semantics(
                    header: true,
                    child: Text(fixedName(texts, row.description), style: context.styles.titleMedium),
                  ),
                  const SizedBox(height: 4),
                  TransactionAmount(row, style: amounts),
                  if (row.foreign != null && !isMoved)
                    _WithAmount(
                      text: texts.worthThen,
                      amount: Amount(row.amount.abs(), style: muted),
                      style: muted,
                    ),
                  if (isMoved && (row.foreign ?? row.received) != null)
                    _WithAmount(
                      text: texts.arrived,
                      amount: Amount(row.amount, foreign: row.received, style: muted),
                      style: muted,
                    ),
                  if (tags.isNotEmpty) ...[const SizedBox(height: 8), Wrap(spacing: 6, runSpacing: 6, children: tags)],
                  const SizedBox(height: 12),
                  for (final (index, (label, value)) in details.indexed) ...[
                    if (index > 0) const Divider(),
                    DetailRow(
                      label: label,
                      value: Text(value, textAlign: TextAlign.right, style: context.styles.titleSmall),
                    ),
                  ],
                  if (row.reward != null && row.amount != 0) ...[
                    const Divider(),
                    DetailRow(
                      label: texts.reward,
                      value: RewardOf(row, style: context.styles.titleSmall),
                    ),
                  ],
                  for (final part in parts) ...[
                    const Divider(),
                    DetailRow(
                      label: categoryTitle(texts, part.category),
                      value: Amount(part.amount, style: context.styles.titleSmall),
                    ),
                  ],
                  if (row.split case final split? when row.canEdit) Text(texts.splitNote(split.name), style: muted),
                  if (row.acrossSpaces && row.family == null && row.split == null) Text(texts.acrossNote, style: muted),
                  ShareActions(row),
                  LoanPaymentPart(row),
                  AttachedFiles(row),
                  Align(
                    alignment: AlignmentDirectional.centerStart,
                    child: TextButton.icon(
                      onPressed: () =>
                          openPage(context, HistoryOfPage(id: row.id, name: fixedName(texts, row.description))),
                      icon: const Icon(LucideIcons.history, size: 16),
                      label: Text(texts.history),
                    ),
                  ),
                  if (_failure case final failure?) ...[
                    const SizedBox(height: 12),
                    Semantics(
                      liveRegion: true,
                      child: Text(
                        failureText(texts, failure),
                        style: context.styles.bodyMedium!.copyWith(color: colors.loss),
                      ),
                    ),
                  ],
                ]),
              ),
            ),
          ),
          if (row.isDeletable) ...[
            const Divider(),
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 12, 20, 12),
              child: Row(
                spacing: 8,
                children: [
                  if (row.isEditable)
                    Expanded(
                      child: FilledButton.icon(
                        onPressed: _isBusy ? null : _edit,
                        icon: const Icon(LucideIcons.pencil, size: 16),
                        label: Text(texts.edit),
                      ),
                    ),
                  Expanded(
                    child: OutlinedButton(
                      style: OutlinedButton.styleFrom(foregroundColor: colors.loss),
                      onPressed: _isBusy ? null : _delete,
                      child: Text(texts.delete),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }
}

/// A sentence with an amount in it, wherever the language puts it.
class _WithAmount extends StatelessWidget {
  const _WithAmount({required this.text, required this.amount, required this.style});

  final String Function(String amount) text;
  final Amount amount;
  final TextStyle style;

  @override
  Widget build(BuildContext context) {
    const place = '\u0000';
    final [before, after] = text(place).split(place);
    return Text.rich(
      TextSpan(
        children: [
          TextSpan(text: before),
          WidgetSpan(alignment: PlaceholderAlignment.baseline, baseline: TextBaseline.alphabetic, child: amount),
          TextSpan(text: after),
        ],
      ),
      style: style,
    );
  }
}
