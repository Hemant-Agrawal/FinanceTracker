import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/settle_form.dart';
import 'package:richebutler/pages/split_form.dart';
import 'package:richebutler/pages/split_group_page.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/splitting_provider.dart';
import 'package:richebutler/services/splitting_service.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/motion.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart'
    show MoneyMatch, OwnMoneyState, SharedEntry, SharedEntryKind, SplitGroupDetail;

Future<void> showSharedEntry(BuildContext context, {required SplitGroupDetail group, required SharedEntry entry}) =>
    openSheet(context, _SharedEntrySheet(entry, group: group));

/// Everything about one shared expense or payment, with what can be done about it at the bottom.
class _SharedEntrySheet extends ConsumerStatefulWidget {
  const _SharedEntrySheet(this.entry, {required this.group});

  final SharedEntry entry;
  final SplitGroupDetail group;

  @override
  ConsumerState<_SharedEntrySheet> createState() => _SharedEntrySheetState();
}

class _SharedEntrySheetState extends ConsumerState<_SharedEntrySheet> with Sending {
  String? _accountId;

  SharedEntry get entry => widget.entry;

  Future<void> _edit() async {
    final navigator = Navigator.of(context)..pop();
    await navigator.push(
      MaterialPageRoute<void>(
        fullscreenDialog: true,
        builder: (_) => entry.kind == SharedEntryKind.payment
            ? SettleForm(widget.group, entry: entry)
            : SharedExpenseForm(entry, group: widget.group),
      ),
    );
  }

  Future<void> _delete(Texts texts, String title) async {
    final navigator = Navigator.of(context);
    final messenger = ScaffoldMessenger.of(context);
    final changes = ref.read(changesProvider);
    final isDone = await send(() => changes.splitting((service) => service.deleteEntry(entry.id)));
    if (!isDone || !mounted) return;
    navigator.pop();
    showUndo(
      messenger,
      texts,
      texts.deleted(title),
      () => changes.splitting((service) => service.restoreEntry(entry.id)),
    );
  }

  Future<void> _own(Future<void> Function(SplittingService service) change) =>
      sendAndClose(() => ref.read(changesProvider).splitting(change));

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final group = widget.group;
    final isPayment = entry.kind == SharedEntryKind.payment;
    final title = isPayment ? group.paymentText(texts, entry) : entry.description;
    return SafeArea(
      child: Cascade(
        child: ListView(
          shrinkWrap: true,
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 16),
          children: arriving([
            Semantics(header: true, child: Text(title, style: context.styles.titleMedium)),
            Amount(entry.amount, style: context.styles.titleLarge),
            const SizedBox(height: 8),
            Facts([
              (texts.date, Facts.words(context, Day(entry.date).full(texts.localeName))),
              (texts.paidByLabel, Facts.words(context, group.nameOf(texts, entry.paidById))),
              if (entry.category.isNotEmpty)
                (texts.category, Facts.words(context, categoryTitle(texts, entry.category))),
              (texts.addedBy, Facts.words(context, entry.addedBy)),
            ]),
            const SizedBox(height: 12),
            Text(isPayment ? texts.receivedBy : texts.splitShares, style: context.styles.titleSmall),
            Facts([
              for (final share in entry.shares)
                (group.nameOf(texts, share.personId), Amount(share.amount, style: context.styles.titleSmall)),
            ]),
            if (entry.money == OwnMoneyState.done)
              WithEnd(
                end: TextButton(
                  onPressed: isBusy ? null : () => _own((service) => service.forgetMoney(entry.id)),
                  child: Text(texts.undo),
                ),
                child: Text(texts.ownUpToDate, style: context.styles.bodyMedium),
              )
            else if (entry.money == OwnMoneyState.todo)
              ..._todo(texts),
            FailureLine(failure),
            if (group.canEdit) ...[
              const SizedBox(height: 12),
              Row(
                spacing: 8,
                children: [
                  Expanded(
                    child: FilledButton(onPressed: isBusy ? null : _edit, child: Text(texts.change)),
                  ),
                  Expanded(
                    child: OutlinedButton(
                      style: OutlinedButton.styleFrom(foregroundColor: context.colors.loss),
                      onPressed: isBusy ? null : () => _delete(texts, title),
                      child: Text(texts.delete),
                    ),
                  ),
                ],
              ),
            ],
          ]),
        ),
      ),
    );
  }

  /// Asks which own account it was, so that its balance is right too.
  List<Widget> _todo(Texts texts) {
    final matches = ref.watch(moneyMatchesProvider(entry.id)).value ?? const <MoneyMatch>[];
    return [
      const SizedBox(height: 12),
      if (matches.isNotEmpty) ...[
        Text(texts.isItOneOfThese, style: context.styles.titleSmall),
        for (final match in matches)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 6),
            child: WithEnd(
              end: OutlinedButton(
                onPressed: isBusy
                    ? null
                    : () => _own((service) => service.recordMoney(entry.id, transactionId: match.id)),
                child: Text(texts.thisOne, semanticsLabel: texts.itIs(match.description)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(match.description, style: context.styles.bodyMedium),
                  AmountText(
                    (show) =>
                        '${Day(match.date).short(texts.localeName)}, ${match.account}, ${show(match.amount.abs())}',
                    style: context.styles.bodySmall,
                  ),
                ],
              ),
            ),
          ),
        const SizedBox(height: 8),
      ],
      OwnAccountTile(label: texts.whichOfYours, chosen: _accountId, onChosen: (id) => setState(() => _accountId = id)),
      const SizedBox(height: 6),
      Text('${texts.onlySeenByYou} ${texts.importFirst}', style: context.styles.bodySmall),
      const SizedBox(height: 8),
      Wrap(
        spacing: 8,
        runSpacing: 8,
        children: [
          FilledButton(
            onPressed: isBusy
                ? null
                : () => _own(
                    (service) => service.recordMoney(
                      entry.id,
                      accountId: _accountId ?? (throw FormProblem(texts.chooseAccountBad)),
                    ),
                  ),
            child: Text(texts.save),
          ),
          OutlinedButton(
            onPressed: isBusy ? null : () => _own((service) => service.recordMoney(entry.id)),
            child: Text(texts.leaveOut),
          ),
        ],
      ),
    ];
  }
}
