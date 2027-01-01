import 'dart:math';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/account_form.dart';
import 'package:richebutler/pages/bills_page.dart';
import 'package:richebutler/pages/entry_page.dart';
import 'package:richebutler/pages/net_worth_page.dart';
import 'package:richebutler/pages/pay_page.dart';
import 'package:richebutler/providers/handover_provider.dart';
import 'package:richebutler/providers/look_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/people_provider.dart';
import 'package:richebutler/providers/review_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/bill_look.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/page_list.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/to_check.dart';
import 'package:richebutler/widgets/transaction_row.dart';
import 'package:richebutler/widgets/waiting_cards.dart';
import 'package:richebutler_api/api.dart' show DueItem, EntryType, SpaceRole, TodaySummary;

/// What needs attention: what is left this month, what is due, and what happened last.
class TodayPage extends ConsumerWidget {
  const TodayPage({required this.onSeeAll, super.key});

  final VoidCallback onSeeAll;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final session = ref.watch(signedInProvider);
    final today = ref.watch(todayProvider);
    final hour = DateTime.now().hour;
    final greeting = hour < 12 ? texts.goodMorning : (hour < 17 ? texts.goodAfternoon : texts.goodEvening);
    return PageList(
      onRefresh: () => Future.wait([
        ref.refresh(todayProvider.future),
        ref.refresh(reviewCountProvider.future),
        ref.refresh(invitationsProvider.future),
        ref.refresh(handoverProvider.future),
      ]),
      error: today.hasValue ? today.error : null,
      title: texts.greeting(greeting, session.me.name.split(' ').first),
      subtitle: Day.today().long(texts.localeName),
      children: [
        if (session.me.spaces.any((space) => space.role != SpaceRole.viewer))
          Row(
            spacing: 8,
            children: [
              for (final (type, icon, label) in [
                (EntryType.expense, LucideIcons.shoppingBag, texts.iSpent),
                (EntryType.income, LucideIcons.coins, texts.iReceived),
              ])
                Expanded(
                  child: OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(backgroundColor: context.colors.surface),
                    onPressed: () => showAdd(context, type: type),
                    icon: Icon(icon, size: 18, color: context.colors.accent),
                    label: ShrinkingText(label),
                  ),
                ),
            ],
          ),
        if (ref.watch(reviewCountProvider).value case final count? when count > 0) ToCheck(count),
        // Someone is waiting for an answer.
        ...invitationCards(ref),
        ...handoverRequests(ref),
        ...switch (today) {
          AsyncValue(:final value?) => [
            _Month(value),
            if (session.me.features['bills'] ?? false)
              Section(
                title: texts.dueSoon,
                action: TextButton(onPressed: () => openPage(context, const BillsPage()), child: Text(texts.seeAll)),
                children: value.dues.isEmpty
                    ? [Message(icon: LucideIcons.calendarClock, title: texts.nothingDue, text: texts.nothingDueText)]
                    : [for (final item in value.dues) _Due(item)],
              ),
            Section(
              title: texts.latest,
              action: value.recent.isEmpty ? null : TextButton(onPressed: onSeeAll, child: Text(texts.seeAll)),
              children: [
                if (value.recent.isEmpty)
                  value.accountCount == 0
                      ? const StartWithAccount()
                      : Message(
                          icon: LucideIcons.walletCards,
                          title: texts.noTransactions,
                          text: texts.noTransactionsText,
                        ),
                for (final row in value.recent) TransactionRow(row),
              ],
            ),
          ],
          AsyncError(:final error) => [
            Problem(text: failureText(texts, error), onRetry: () => ref.invalidate(todayProvider)),
          ],
          _ => const [Skeleton(height: 260), Skeleton(height: 180)],
        },
      ],
    );
  }
}

/// The month as one sum: what came in, less spent, saved and still due, is what is left. The server worked it out.
class _Month extends ConsumerWidget {
  const _Month(this.summary);

  final TodaySummary summary;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final colors = context.colors;
    final TodaySummary(:income, :spent, :saved, :stillDue, :left, :netWorth) = summary;
    final muted = context.styles.bodyMedium!.copyWith(color: colors.muted);
    final isHidden = ref.watch(lookProvider.select((look) => look.hidesAmounts));
    // Lengths on the screen, in thousandths of the longest sum.
    final whole = max(max(income, spent + saved + stillDue), 1);
    int length(int value) => max(value, 0) * 1000 ~/ whole;
    final used = [
      (length(spent), colors.ink),
      (length(saved), colors.muted),
      (length(stillDue), colors.due),
      (length(left), colors.accent),
    ];
    final bar = [...used, (1000 - used.fold<int>(0, (sum, part) => sum + part.$1), colors.hover)];
    final parts = [
      (texts.cameIn, income, null),
      (texts.spent, -spent, colors.ink),
      (texts.savedMoney, -saved, colors.muted),
      if (stillDue > 0) (texts.stillDue, -stillDue, colors.due),
      (texts.leftMoney, left, colors.accent),
    ];
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            left < 0 ? texts.shortThisMonth : texts.leftUntil(Day.today().endOfMonth.short(texts.localeName)),
            style: muted,
          ),
          const SizedBox(height: 4),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Amount(
              left,
              format: AmountFormat.total,
              style: context.styles.headlineLarge!.copyWith(color: left < 0 ? colors.loss : null),
            ),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Flexible(
                child: InkWell(
                  borderRadius: BorderRadius.circular(Sizes.control),
                  onTap: () => openPage(context, const NetWorthPage()),
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(minHeight: Sizes.controlHeight),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Flexible(child: Text(texts.netWorth, style: muted)),
                        const SizedBox(width: 8),
                        Flexible(
                          child: FittedBox(
                            fit: BoxFit.scaleDown,
                            child: Amount(netWorth, format: AmountFormat.total, style: context.styles.titleMedium),
                          ),
                        ),
                        const SizedBox(width: 2),
                        Icon(LucideIcons.chevronRight, size: 16, color: colors.muted),
                      ],
                    ),
                  ),
                ),
              ),
              IconButton(
                tooltip: isHidden ? texts.showAmounts : texts.hideAmounts,
                icon: Icon(isHidden ? LucideIcons.eyeOff : LucideIcons.eye, size: 18, color: colors.muted),
                onPressed: () => ref.read(lookProvider.notifier).toggleAmounts(),
              ),
            ],
          ),
          const SizedBox(height: 8),
          ExcludeSemantics(
            child: ClipRRect(
              borderRadius: BorderRadius.circular(5),
              child: SizedBox(
                height: 10,
                child: Row(
                  spacing: 2,
                  children: [
                    for (final (length, color) in bar)
                      if (length > 0)
                        Expanded(
                          flex: length,
                          child: ColoredBox(color: color, child: const SizedBox.expand()),
                        ),
                  ],
                ),
              ),
            ),
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 24,
            runSpacing: 12,
            children: [
              for (final (label, value, color) in parts)
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        if (color != null) ...[
                          Container(
                            width: 8,
                            height: 8,
                            decoration: BoxDecoration(color: color, shape: BoxShape.circle),
                          ),
                          const SizedBox(width: 6),
                        ],
                        Flexible(child: Text(label, style: muted)),
                      ],
                    ),
                    Amount(value, format: AmountFormat.signed, style: context.styles.titleMedium),
                  ],
                ),
            ],
          ),
        ],
      ),
    );
  }
}

class _Due extends StatelessWidget {
  const _Due(this.item);

  final DueItem item;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final colors = context.colors;
    final days = Day.today().daysUntil(Day(item.dueDate));
    final row = Padding(
      padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 8),
      child: WithEnd(
        end: Amount(item.amount, style: context.styles.titleSmall),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(item.name, style: context.styles.titleSmall),
            Text(
              texts.dueFrom(dueText(texts, Day(item.dueDate)), item.account),
              style: context.styles.bodySmall!.copyWith(color: days < 0 ? colors.loss : null),
            ),
            if (item.shortBy > 0)
              AmountText(
                (show) => texts.shortBy(show(item.shortBy)),
                style: context.styles.bodySmall!.copyWith(color: colors.due),
              ),
          ],
        ),
      ),
    );
    // Only the next payment of a bill can be recorded.
    if (!item.canEdit || !item.isNext) return row;
    return InkWell(onTap: () => payBillOf(context, item.billId), child: row);
  }
}
