import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/goal_form.dart';
import 'package:richebutler/pages/goal_page.dart';
import 'package:richebutler/providers/planning_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler_api/api.dart' show Goal, SpaceRole;

extension GoalProgress on Goal {
  /// Rounded down, so a goal never says 100% before it is reached.
  int get percent => (saved * 100 ~/ target).clamp(0, 100);
}

/// How far it still is, and what gets there in time.
class GoalPace extends StatelessWidget {
  const GoalPace(this.goal, {super.key});

  final Goal goal;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final style = context.styles.bodySmall!;
    if (goal.saved >= goal.target) {
      return Text(
        texts.reached,
        style: style.copyWith(color: context.colors.gain, fontWeight: FontWeight.w600),
      );
    }
    final until = goal.targetDate == null ? null : Day(goal.targetDate!).full(texts.localeName);
    if (until == null) return AmountText((show) => texts.toGo(show(goal.target - goal.saved)), style: style);
    return switch (goal.monthly) {
      null => Text(texts.plannedFor(until), style: style),
      final monthly => AmountText((show) => texts.monthUntil(show(monthly), until), style: style),
    };
  }
}

/// What is saved for, alone or together.
class GoalsPage extends ConsumerWidget {
  const GoalsPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final goals = ref.watch(goalsProvider);
    final canAdd = ref.watch(signedInProvider).me.spaces.any((space) => space.role != SpaceRole.viewer);
    final all = goals.value ?? const <Goal>[];
    final open = all.where((goal) => !goal.finished).toList();
    final finished = all.where((goal) => goal.finished).toList();
    void add() => openForm<void>(context, const GoalForm());
    return SectionPage(
      title: texts.goalsTitle,
      error: goals.hasValue ? goals.error : null,
      onRefresh: () => ref.refresh(goalsProvider.future),
      action: canAdd
          ? IconButton(tooltip: texts.addGoal, icon: const Icon(LucideIcons.plus, size: 22), onPressed: add)
          : null,
      children: switch (goals) {
        AsyncValue(value: []) => [
          Panel(
            child: Message(
              icon: LucideIcons.goal,
              title: texts.goalsEmpty,
              text: canAdd ? texts.goalsEmptyText : texts.goalsViewer,
              action: canAdd ? FilledButton(onPressed: add, child: Text(texts.addGoal)) : null,
            ),
          ),
        ],
        AsyncValue(hasValue: true) => [
          _Total(open),
          for (final goal in open) _GoalCard(goal),
          if (finished.isNotEmpty)
            Section(
              title: texts.finished,
              children: [
                for (final goal in finished)
                  InkWell(
                    onTap: () => openPage(context, GoalPage(goal.id)),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 8),
                      child: Row(
                        children: [
                          const IconTile(icon: LucideIcons.check, tint: 1),
                          const SizedBox(width: 12),
                          Expanded(
                            child: WithEnd(
                              end: Amount(goal.target, style: context.styles.bodyMedium),
                              child: Text(goal.name, style: context.styles.titleSmall),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
        ],
        AsyncError(:final error) => [
          Problem(text: failureText(texts, error), onRetry: () => ref.invalidate(goalsProvider)),
        ],
        _ => const [Skeleton(height: 110), Skeleton(height: 110)],
      },
    );
  }
}

class _Total extends StatelessWidget {
  const _Total(this.goals);

  final List<Goal> goals;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final muted = context.styles.bodyMedium!.copyWith(color: context.colors.muted);
    final monthly = goals.fold(0, (sum, goal) => sum + (goal.monthly ?? 0));
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(texts.savedForGoals, style: muted),
          const SizedBox(height: 4),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Amount(
              goals.fold(0, (sum, goal) => sum + goal.saved),
              format: AmountFormat.total,
              style: context.styles.headlineLarge,
            ),
          ),
          if (monthly > 0) AmountText((show) => texts.monthlyForGoals(show(monthly)), style: muted),
        ],
      ),
    );
  }
}

class _GoalCard extends StatelessWidget {
  const _GoalCard(this.goal);

  final Goal goal;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final people = [
      for (final share in goal.shares)
        if (share.amount > 0) personTitle(texts, share.person),
    ];
    return Panel(
      padding: EdgeInsets.zero,
      child: InkWell(
        onTap: () => openPage(context, GoalPage(goal.id)),
        child: Padding(
          padding: const EdgeInsets.all(Sizes.side),
          child: Row(
            spacing: Sizes.side,
            children: [
              _Ring(goal),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(goal.name, style: context.styles.titleMedium),
                    AmountText(
                      (show) => texts.amountOf(show(goal.saved), show(goal.target)),
                      style: context.styles.bodyMedium,
                    ),
                    GoalPace(goal),
                    if (people.length > 1) Text(people.join(', '), style: context.styles.bodySmall),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Fills up like a clock. The number inside says the same.
class _Ring extends StatelessWidget {
  const _Ring(this.goal);

  final Goal goal;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final done = goal.percent;
    return SizedBox.square(
      dimension: 64,
      child: Stack(
        fit: StackFit.expand,
        children: [
          ExcludeSemantics(
            child: Padding(
              padding: const EdgeInsets.all(3),
              child: CircularProgressIndicator(
                value: done / 100,
                strokeWidth: 6,
                strokeCap: done == 0 ? null : StrokeCap.round,
                color: done == 100 ? colors.gain : colors.accent,
                backgroundColor: colors.hover,
              ),
            ),
          ),
          Center(
            child: Text('$done%', textScaler: TextScaler.noScaling, style: context.styles.labelMedium),
          ),
        ],
      ),
    );
  }
}
