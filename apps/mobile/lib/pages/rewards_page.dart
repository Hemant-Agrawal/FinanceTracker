import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/reward_entries.dart';
import 'package:richebutler/pages/reward_form.dart';
import 'package:richebutler/providers/rewards_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/reward_text.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show RewardCard, RewardCycle, RewardKind, RewardPart, RewardPlan;

/// What one card gives back.
class RewardsPage extends ConsumerWidget {
  const RewardsPage(this.accountId, {super.key});

  final String accountId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final cards = ref.watch(rewardsProvider);
    final card = cards.value?.where((card) => card.accountId == accountId).firstOrNull;
    return SectionPage(
      title: texts.rewards,
      subtitle: card?.account,
      error: cards.hasValue ? cards.error : null,
      onRefresh: () {
        ref
          ..invalidate(rewardCyclesProvider(accountId))
          ..invalidate(rewardEntriesProvider(accountId));
        return ref.refresh(rewardsProvider.future);
      },
      action: card?.plan != null && card!.canEdit
          ? IconButton(
              tooltip: texts.changeRates,
              icon: const Icon(LucideIcons.settings2),
              onPressed: () => openForm<void>(context, RewardForm(card)),
            )
          : null,
      children: [
        if (card == null)
          if (cards.hasError && !cards.hasValue)
            Problem(text: failureText(texts, cards.error!), onRetry: () => ref.invalidate(rewardsProvider))
          else if (!cards.hasValue)
            const Skeleton(height: 240)
          else
            const SizedBox.shrink()
        else if (card.plan == null || card.now == null)
          _Start(card)
        else ...[
          _Now(card.now!, card.plan!),
          if (card.last case final last? when last.earned > 0 || last.received != null) _Last(card, last),
          if (card.points != null) _Points(card),
          PastRewards(card),
        ],
      ],
    );
  }
}

/// For a card without rates: what they are good for, and the way to enter them.
class _Start extends StatelessWidget {
  const _Start(this.card);

  final RewardCard card;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: Sizes.gap,
        children: [
          for (final (index, (title, text)) in [
            (texts.step1, texts.step1Text),
            (texts.step2, texts.step2Text),
            (texts.step3, texts.step3Text),
          ].indexed)
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 12,
              children: [
                CircleAvatar(
                  radius: 14,
                  backgroundColor: context.colors.tones.moved,
                  child: Text(
                    '${index + 1}',
                    textScaler: TextScaler.noScaling,
                    style: context.styles.titleSmall!.copyWith(color: context.colors.accent),
                  ),
                ),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(title, style: context.styles.titleSmall),
                      Text(text, style: context.styles.bodyMedium!.copyWith(color: context.colors.muted)),
                    ],
                  ),
                ),
              ],
            ),
          if (card.canEdit)
            FilledButton(onPressed: () => openForm<void>(context, RewardForm(card)), child: Text(texts.addRates)),
        ],
      ),
    );
  }
}

/// The statement that is running, and how it was worked out.
class _Now extends StatelessWidget {
  const _Now(this.cycle, this.plan);

  final RewardCycle cycle;
  final RewardPlan plan;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final muted = context.styles.bodyMedium!.copyWith(color: context.colors.muted);
    String short(String day) => Day(day).short(texts.localeName);
    return Section(
      title: texts.earnedStatement,
      children: [
        Padding(
          padding: const EdgeInsets.all(Sizes.side),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 4,
            children: [
              FittedBox(
                fit: BoxFit.scaleDown,
                child: RewardText(
                  (_, reward) => reward(plan.kind, cycle.earned),
                  style: context.styles.headlineMedium!.copyWith(color: context.colors.gain),
                ),
              ),
              RewardText(
                (money, _) =>
                    texts.cycleSpent(short(cycle.from), short(cycle.to), money(cycle.spent)) +
                    (plan.kind == RewardKind.points ? texts.worthAbout(money(cycle.worth)) : ''),
                style: muted,
              ),
              if (cycle.lost > 0)
                RewardText(
                  (_, reward) => texts.lostLimits(reward(plan.kind, cycle.lost)),
                  style: muted.copyWith(color: context.colors.due),
                ),
            ],
          ),
        ),
        if (cycle.parts.isEmpty)
          Padding(
            padding: const EdgeInsets.all(Sizes.side),
            child: Text(texts.noCardPayment, style: muted),
          ),
        for (final part in cycle.parts) _Part(part, plan),
      ],
    );
  }
}

/// What was spent at one rate, and what that gave.
class _Part extends StatelessWidget {
  const _Part(this.part, this.plan);

  final RewardPart part;
  final RewardPlan plan;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final rule = plan.rules.where((rule) => rule.label == part.label).firstOrNull;
    final (earn, per) = rule == null ? (plan.earn, plan.per) : (rule.earn, rule.per);
    final cap = part.cap;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 10),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 6,
        children: [
          WithEnd(
            end: Column(
              crossAxisAlignment: context.hasLargeText ? CrossAxisAlignment.start : CrossAxisAlignment.end,
              children: [
                RewardText((_, reward) => reward(plan.kind, part.earned), style: context.styles.titleSmall),
                RewardText((money, _) => texts.spentAmount(money(part.spent)), style: context.styles.bodySmall),
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(rateLabel(texts, part.label), style: context.styles.titleSmall),
                RewardText(
                  (money, reward) =>
                      (plan.kind == RewardKind.points
                          ? texts.pointsFor(reward(plan.kind, earn), money(per))
                          : shareText(earn / per, 2)) +
                      (cap == null ? '' : texts.atMostReward(reward(plan.kind, cap))),
                  style: context.styles.bodySmall,
                ),
              ],
            ),
          ),
          if (cap != null && cap > 0) ShareBar(share: part.earned / cap, tint: part.earned >= cap ? 2 : 0),
        ],
      ),
    );
  }
}

/// The statement before, to compare with what the bank gave.
class _Last extends StatelessWidget {
  const _Last(this.card, this.cycle);

  final RewardCard card;
  final RewardCycle cycle;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final kind = card.plan!.kind;
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 4,
        children: [
          RewardText(
            (_, reward) => texts.statementExpected(Day(cycle.to).short(texts.localeName), reward(kind, cycle.earned)),
            style: context.styles.titleSmall,
          ),
          ReceivedLine(cycle, kind),
          if (card.canEdit && cycle.received == null)
            OutlinedButton(onPressed: () => openForm<void>(context, ReceivedForm(card)), child: Text(texts.enterCame)),
        ],
      ),
    );
  }
}

/// Points that were received and not used yet.
class _Points extends StatelessWidget {
  const _Points(this.card);

  final RewardCard card;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final points = card.points!;
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 4,
        children: [
          RewardText(
            (money, reward) => texts.toUse(reward(RewardKind.points, points.balance), money(points.worth)),
            style: context.styles.titleSmall,
          ),
          if (points.next case final next?)
            RewardText(
              (_, reward) => texts.expireOn(reward(RewardKind.points, next.amount), dayText(texts, next.on_)),
              style: context.styles.bodySmall,
            ),
          if (card.canEdit)
            Wrap(
              spacing: 8,
              children: [
                if (points.balance > 0)
                  OutlinedButton(onPressed: () => openForm<void>(context, UsedForm(card)), child: Text(texts.usedSome)),
                OutlinedButton(
                  onPressed: () => openForm<void>(context, ReceivedForm(card)),
                  child: Text(texts.addPoints),
                ),
              ],
            ),
        ],
      ),
    );
  }
}
