import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/bill_form.dart';
import 'package:richebutler/pages/pay_page.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/planning_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/planning_service.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/bill_look.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler_api/api.dart' show Bill, PaymentStatus, SpaceRole;

/// Says what was done, with the way back while it can be seen.
void showUndo(
  ScaffoldMessengerState messenger,
  Changes changes,
  Texts texts,
  String text,
  Future<void> Function(PlanningService service) undo,
) => messenger
  ..clearSnackBars()
  ..showSnackBar(
    SnackBar(
      content: Text(text),
      duration: const Duration(seconds: 8),
      persist: false,
      action: SnackBarAction(
        label: texts.undo,
        onPressed: () async {
          try {
            await changes.planning(undo);
          } on Exception catch (failure) {
            messenger.showSnackBar(SnackBar(content: Text(failureText(texts, failure))));
          }
        },
      ),
    ),
  );

/// What has to be paid, and what is expected to come in.
class BillsPage extends ConsumerWidget {
  const BillsPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final bills = ref.watch(billsProvider);
    final canAdd = ref.watch(signedInProvider).me.spaces.any((space) => space.role != SpaceRole.viewer);
    final today = Day.today();
    final all = bills.value ?? const <Bill>[];
    Iterable<Bill> open(bool Function(int days) fits) =>
        all.where((bill) => !bill.isIncome && bill.due != null && fits(today.daysUntil(bill.due!)));
    return SectionPage(
      title: texts.billsTitle,
      error: bills.hasValue ? bills.error : null,
      onRefresh: () {
        ref.invalidate(todayProvider);
        return ref.refresh(billsProvider.future);
      },
      action: canAdd
          ? IconButton(
              tooltip: texts.addBill,
              icon: const Icon(LucideIcons.plus, size: 22),
              onPressed: () => openForm<void>(context, const BillForm()),
            )
          : null,
      children: [
        const _StillDue(),
        ...switch (bills) {
          AsyncValue(value: []) => [
            Panel(
              child: Message(
                icon: LucideIcons.calendarClock,
                title: texts.billsEmpty,
                text: canAdd ? texts.billsEmptyText : texts.billsViewer,
              ),
            ),
          ],
          AsyncValue(hasValue: true) => [
            for (final (title, rows) in [
              (texts.late, open((days) => days < 0)),
              (texts.next7Days, open((days) => days >= 0 && days <= 7)),
              (texts.later, open((days) => days > 7)),
              (texts.expectedIncome, all.where((bill) => bill.isIncome && bill.due != null)),
              (texts.ended, all.where((bill) => bill.due == null)),
            ])
              if (rows.isNotEmpty) Section(title: title, children: [for (final bill in rows) _BillRow(bill)]),
          ],
          AsyncError(:final error) => [
            Problem(text: failureText(texts, error), onRetry: () => ref.invalidate(billsProvider)),
          ],
          _ => const [Skeleton(height: 180)],
        },
      ],
    );
  }
}

class _StillDue extends ConsumerWidget {
  const _StillDue();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final due = ref.watch(todayProvider).value?.stillDue;
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            texts.stillToPay(Day.today().endOfMonth.short(texts.localeName)),
            style: context.styles.bodyMedium!.copyWith(color: context.colors.muted),
          ),
          const SizedBox(height: 4),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: switch (due) {
              null => Text('…', style: context.styles.headlineLarge),
              > 0 => Amount(due, style: context.styles.headlineLarge),
              _ => Text(texts.allPaid, style: context.styles.headlineLarge),
            },
          ),
          const SizedBox(height: 4),
          Text(texts.cardsNotCounted, style: context.styles.bodySmall),
        ],
      ),
    );
  }
}

class _BillRow extends StatelessWidget {
  const _BillRow(this.bill);

  final Bill bill;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final look = billLook(texts, bill.kind);
    final due = bill.due;
    final isLate = due != null && Day.today().daysUntil(due) < 0;
    return InkWell(
      onTap: () => openSheet(context, BillDetails(bill.id)),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(Sizes.side, 8, 4, 8),
        child: Row(
          children: [
            IconTile(icon: look.icon, tint: look.tint),
            const SizedBox(width: 12),
            Expanded(
              child: WithEnd(
                end: Amount(
                  bill.amount,
                  format: bill.isIncome ? AmountFormat.signed : AmountFormat.plain,
                  style: context.styles.titleSmall,
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(bill.name, maxLines: 2, overflow: TextOverflow.ellipsis, style: context.styles.titleSmall),
                    Text(
                      due == null ? texts.ended : dueText(texts, due),
                      style: context.styles.bodySmall!.copyWith(color: isLate ? context.colors.loss : null),
                    ),
                  ],
                ),
              ),
            ),
            if (bill.canEdit && due != null)
              IconButton(
                tooltip: texts.markAs(bill.name, bill.isIncome ? texts.receivedWord : texts.paidWord),
                icon: Icon(LucideIcons.circleCheck, size: 22, color: context.colors.accent),
                onPressed: () => openForm<void>(context, PayPage(bill)),
              )
            else
              const SizedBox(width: 12),
          ],
        ),
      ),
    );
  }
}

/// Everything about one bill, and what can be done with it.
class BillDetails extends ConsumerStatefulWidget {
  const BillDetails(this.billId, {super.key});

  final String billId;

  @override
  ConsumerState<BillDetails> createState() => _BillDetailsState();
}

class _BillDetailsState extends ConsumerState<BillDetails> with Sending {
  /// Does it, closes the sheet, and offers the way back.
  Future<void> _do(
    Future<void> Function(PlanningService service) change, {
    String? text,
    Future<void> Function(PlanningService service)? undo,
  }) async {
    final texts = Texts.of(context);
    final changes = ref.read(changesProvider);
    final messenger = ScaffoldMessenger.of(context);
    final navigator = Navigator.of(context);
    if (!await send(() => changes.planning(change)) || !mounted) return;
    navigator.pop();
    if (text != null && undo != null) showUndo(messenger, changes, texts, text, undo);
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final bill = ref.watch(billsProvider).value?.where((bill) => bill.id == widget.billId).firstOrNull;
    if (bill == null) return const SizedBox(height: 80);
    final due = bill.due;
    final last = bill.last;
    String full(String day) => Day(day).full(texts.localeName);
    final facts = [
      (texts.kindLabel, billLook(texts, bill.kind).label),
      (texts.nextPayment, due == null ? texts.ended : due.full(texts.localeName)),
      (texts.repeats, frequencyTitle(texts, bill.frequency)),
      if (bill.endDate case final end?) (texts.untilLabel, full(end)),
      (bill.isIncome ? texts.into : texts.from, bill.account),
      bill.isMove ? (texts.to, bill.target) : (texts.category, categoryTitle(texts, bill.target)),
      (texts.space, spaceTitle(texts, bill.spaceName)),
      (texts.reminds, bill.responsible ?? texts.everyOwner),
      if (last != null) (last.status == PaymentStatus.paid ? texts.lastPaidFor : texts.lastSkipped, full(last.dueDate)),
    ];
    return SafeArea(
      child: ListView(
        shrinkWrap: true,
        padding: const EdgeInsets.fromLTRB(20, 0, 20, 16),
        children: [
          Heading(bill.name, style: context.styles.titleMedium),
          Amount(bill.amount, style: context.styles.titleLarge),
          const SizedBox(height: 8),
          for (final (index, (label, value)) in facts.indexed) ...[
            if (index > 0) const Divider(),
            DetailRow(
              label: label,
              value: Text(value, style: context.styles.titleSmall),
            ),
          ],
          FailureLine(failure),
          if (bill.canEdit) ...[
            const SizedBox(height: 12),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                OutlinedButton(
                  onPressed: isBusy
                      ? null
                      : () {
                          final page = Navigator.of(context)..pop();
                          openForm<void>(page.context, BillForm(bill: bill));
                        },
                  child: Text(texts.change),
                ),
                if (due != null)
                  OutlinedButton(
                    onPressed: isBusy
                        ? null
                        : () => _do(
                            (service) => service.skipPayment(bill.id, due),
                            text: texts.skippedText(bill.name, due.full(texts.localeName)),
                            undo: (service) => service.undoPayment(bill.id, due),
                          ),
                    child: Text(texts.skipNext),
                  ),
                if (last != null)
                  OutlinedButton(
                    onPressed: isBusy ? null : () => _do((service) => service.undoPayment(bill.id, Day(last.dueDate))),
                    child: Text(texts.undoLast),
                  ),
                OutlinedButton(
                  style: OutlinedButton.styleFrom(foregroundColor: context.colors.loss),
                  onPressed: isBusy
                      ? null
                      : () => _do(
                          (service) => service.removeBill(bill.id),
                          text: texts.removedText(bill.name),
                          undo: (service) => service.restoreBill(bill.id),
                        ),
                  child: Text(texts.remove),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}
