import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/bill_form.dart';
import 'package:richebutler/pages/bills_page.dart';
import 'package:richebutler/pages/card_goals.dart';
import 'package:richebutler/pages/rewards_page.dart';
import 'package:richebutler/providers/planning_provider.dart';
import 'package:richebutler/providers/rewards_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/bill_look.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/reward_text.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show Account, BillKind;

/// From here on it is in the colour for what is due.
const _soon = 7;

TextStyle dueStyle(BuildContext context, Day due) => context.styles.bodySmall!.copyWith(
  color: Day.today().daysUntil(due) <= _soon ? context.colors.due : context.colors.muted,
);

/// When the bill of a card is made and due, what is on it, and what is on the one that is running.
class CardBillPart extends ConsumerWidget {
  const CardBillPart(this.account, {super.key});

  final Account account;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final hasOverview = ref.watch(hasRewardsProvider) && account.foreign == null;
    final overview = hasOverview ? ref.watch(cardOverviewProvider(account.id)).value : null;
    final hasBills = ref.watch(signedInProvider).me.features['bills'] ?? false;
    String short(String day) => Day(day).short(texts.localeName);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 12,
      children: [
        if (overview != null) ...[
          const Divider(),
          Wrap(
            alignment: WrapAlignment.spaceBetween,
            spacing: 16,
            runSpacing: 12,
            children: [
              _Fact(
                label: texts.lastBill(short(overview.billed.on_)),
                value: overview.billed.amount,
                note: overview.billed.amount == 0
                    ? null
                    : overview.billed.open == 0
                    ? Text(texts.billPaid, style: context.styles.bodySmall)
                    : AmountText(
                        (show) => texts.notPaidYet(show(overview.billed.open)),
                        style: context.styles.bodySmall!.copyWith(color: context.colors.due),
                      ),
              ),
              _Fact(
                label: texts.nextBill(short(overview.statement.to)),
                value: overview.statement.spent,
                note: Text(texts.spentSoFar, style: context.styles.bodySmall),
              ),
            ],
          ),
        ],
        // Known only once the bills are there. Otherwise a card with a day would seem to have none for a moment.
        if (hasBills && ref.watch(billsProvider).hasValue) ...[const Divider(), _Due(account)],
      ],
    );
  }
}

class _Fact extends StatelessWidget {
  const _Fact({required this.label, required this.value, this.note});

  final String label;
  final int value;
  final Widget? note;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Text(label, style: context.styles.bodySmall),
      Amount(value, format: AmountFormat.total, style: context.styles.titleMedium),
      ?note,
    ],
  );
}

/// When the bill is due, or the way to say so.
class _Due extends ConsumerWidget {
  const _Due(this.account);

  final Account account;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final due = ref.watch(cardDuesProvider)[account.id];
    final canSet = account.canEdit && account.foreign == null;
    final change = due != null
        ? TextButton(onPressed: () => openPage(context, const BillsPage()), child: Text(texts.payOrChange))
        : canSet
        ? TextButton(
            onPressed: () => openForm<void>(
              context,
              BillForm(
                start: (
                  kind: BillKind.card,
                  spaceId: account.spaceId,
                  name: texts.cardBillName(account.name),
                  amount: account.balance < 0 ? -account.balance : null,
                  targetId: account.id,
                ),
              ),
            ),
            child: Text(texts.setDueDate),
          )
        : null;
    return Wrap(
      alignment: WrapAlignment.spaceBetween,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        if (due == null)
          Text(texts.noDueDate, style: context.styles.bodySmall)
        else
          Text(texts.billDue(dueText(texts, due)), style: dueStyle(context, due)),
        ?change,
      ],
    );
  }
}

/// The ways to what a card gives back, and to what it costs.
class CardLinks extends ConsumerWidget {
  const CardLinks(this.account, {super.key});

  final Account account;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    if (!ref.watch(hasRewardsProvider)) return const SizedBox.shrink();
    final texts = Texts.of(context);
    final card = ref.watch(rewardsProvider).value?.where((card) => card.accountId == account.id).firstOrNull;
    final month = ref.watch(cardOverviewProvider(account.id)).value?.month;
    final (plan, now) = (card?.plan, card?.now);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: Sizes.gap,
      children: [
        LinkPanel(
          icon: LucideIcons.badgePercent,
          label: texts.rewards,
          about: plan == null || now == null
              ? null
              : RewardText(
                  (_, reward) => '${texts.earnedStatement}: ${reward(plan.kind, now.earned)}',
                  style: context.styles.bodySmall,
                ),
          onTap: () => openPage(context, RewardsPage(account.id)),
        ),
        LinkPanel(
          icon: LucideIcons.goal,
          label: texts.spendingGoals,
          about: month == null
              ? null
              : AmountText((show) => '${texts.thisMonth}: ${show(month.spent)}', style: context.styles.bodySmall),
          onTap: () => openPage(context, CardGoalsPage(account)),
        ),
      ],
    );
  }
}
