import 'dart:math';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/card_terms_form.dart';
import 'package:richebutler/providers/rewards_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/card_look.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show Account, CardGoalKind, CardGoalProgress, CardOverview;

/// How much went over the card, how far the goals of the bank are, and whether the card pays for itself.
class CardGoalsPage extends ConsumerWidget {
  const CardGoalsPage(this.account, {super.key});

  final Account account;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final provider = cardOverviewProvider(account.id);
    final overview = ref.watch(provider);
    final known = overview.value;
    return SectionPage(
      title: texts.spendingGoals,
      subtitle: account.name,
      error: overview.hasValue ? overview.error : null,
      onRefresh: () => ref.refresh(provider.future),
      action: known != null && account.canEdit
          ? IconButton(
              tooltip: texts.setUp,
              icon: const Icon(LucideIcons.settings2),
              onPressed: () => openForm<void>(context, CardTermsForm(account, known.terms)),
            )
          : null,
      children: switch (overview) {
        AsyncValue(:final value?) => [
          Panel(
            child: Facts([
              for (final (label, time) in [
                (texts.thisMonth, value.month),
                (texts.thisQuarter, value.quarter),
                if (value.terms.feeDate != null) (texts.thisCardYear, value.year),
                (texts.financialYear, value.financialYear),
              ])
                (label, Facts.amount(context, time.spent)),
            ]),
          ),
          if (value.goals.isEmpty)
            Panel(
              child: Message(
                icon: LucideIcons.goal,
                text: texts.goalsEmptyCard,
                action: account.canEdit
                    ? FilledButton(
                        onPressed: () => openForm<void>(context, CardTermsForm(account, value.terms)),
                        child: Text(texts.setUp),
                      )
                    : null,
              ),
            )
          else
            Section(
              title: texts.goalsTitle,
              children: [
                for (final goal in value.goals)
                  _Goal(goal, fee: value.terms.annualFee, feeOn: Day(value.year.to).plus(1)),
              ],
            ),
          if (value.value.fee > 0 || value.value.goals > 0 || (value.value.earned ?? 0) != 0) _Value(value),
        ],
        AsyncError(:final error) => [Problem(text: failureText(texts, error), onRetry: () => ref.invalidate(provider))],
        _ => const [Skeleton(height: 160), Skeleton(height: 200)],
      },
    );
  }
}

/// What the card gave and cost in this year of it.
class _Value extends StatelessWidget {
  const _Value(this.overview);

  final CardOverview overview;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final value = overview.value;
    Widget signed(int amount, {Color? color}) => Amount(
      amount,
      format: AmountFormat.signed,
      style: context.styles.titleSmall!.copyWith(color: color),
    );
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 4,
        children: [
          Text(value.net >= 0 ? texts.paysItself : texts.costsMore, style: context.styles.titleMedium),
          Facts([
            if (value.earned case final earned?) (texts.cashbackSince, signed(earned)),
            if (value.goals > 0) (texts.goalsReached, signed(value.goals)),
            if (value.fee > 0)
              (value.isFeeWaived ? texts.feeWaived : texts.yearlyFee, signed(value.isFeeWaived ? 0 : -value.fee)),
            (
              texts.sinceDay(dayText(texts, overview.year.from)),
              signed(value.net, color: value.net < 0 ? context.colors.loss : context.colors.gain),
            ),
          ]),
        ],
      ),
    );
  }
}

/// One goal: what is missing, by when, and what it is worth.
class _Goal extends StatelessWidget {
  const _Goal(this.goal, {required this.fee, required this.feeOn});

  final CardGoalProgress goal;
  final int fee;

  /// When the next yearly fee is charged.
  final Day feeOn;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final look = cardGoalLook(texts, goal.kind);
    final days = Day.today().daysUntil(Day(goal.to)) + 1;
    final isFee = goal.kind == CardGoalKind.fee;
    final worth = isFee ? fee : goal.worth ?? 0;
    final until = dayText(texts, goal.to);
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 12,
        children: [
          IconTile(icon: goal.isReached ? LucideIcons.circleCheck : look.icon, tint: goal.isReached ? 1 : look.tint),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: 6,
              children: [
                Wrap(
                  alignment: WrapAlignment.spaceBetween,
                  crossAxisAlignment: WrapCrossAlignment.end,
                  spacing: 12,
                  children: [
                    Text(goal.label.isEmpty ? look.label : goal.label, style: context.styles.titleSmall),
                    AmountText(
                      (show) => texts.spentOf(show(goal.spent), show(goal.spend)),
                      style: context.styles.bodySmall,
                    ),
                  ],
                ),
                ShareBar(
                  // Never the whole while something is missing.
                  share: goal.isReached ? 1 : min(goal.spent / goal.spend, 0.99),
                  tint: goal.isReached ? 1 : 0,
                ),
                if (goal.isReached)
                  Text(
                    isFee ? texts.feeReached(dayText(texts, feeOn)) : texts.reachedUntil(until),
                    style: context.styles.bodySmall!.copyWith(color: context.colors.gain),
                  )
                else
                  AmountText(
                    (show) => days > 1
                        ? texts.moreUntil(show(goal.left), until, show((goal.left / days / 100).ceil() * 100))
                        : texts.moreToday(show(goal.left)),
                    style: context.styles.bodySmall,
                  ),
                if (worth > 0)
                  AmountText(
                    (show) => isFee ? texts.savesWorth(show(worth)) : texts.worthWorth(show(worth)),
                    style: context.styles.bodySmall,
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
