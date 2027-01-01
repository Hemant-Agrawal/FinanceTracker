import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/goal_form.dart';
import 'package:richebutler/pages/goals_page.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/planning_provider.dart';
import 'package:richebutler/services/planning_service.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/avatar.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler_api/api.dart' show Goal, GoalEntry;

/// One goal: how far it is, who put in what, and where the money lies.
class GoalPage extends ConsumerStatefulWidget {
  const GoalPage(this.goalId, {super.key});

  final String goalId;

  @override
  ConsumerState<GoalPage> createState() => _GoalPageState();
}

class _GoalPageState extends ConsumerState<GoalPage> with Sending {
  Future<void> _change(Future<void> Function(PlanningService service) change) =>
      send(() => ref.read(changesProvider).planning(change));

  Future<void> _removeEntry(Texts texts, GoalEntry entry) async {
    if (await confirm(context, title: texts.removeEntry, action: texts.remove) && mounted) {
      await _change((service) => service.removeGoalEntry(widget.goalId, entry.id));
    }
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final goals = ref.watch(goalsProvider);
    final entries = ref.watch(goalEntriesProvider(widget.goalId));
    final goal = goals.value?.where((goal) => goal.id == widget.goalId).firstOrNull;
    return SectionPage(
      title: goal?.name ?? '',
      error: goals.error ?? entries.error,
      onRefresh: () {
        ref.invalidate(goalEntriesProvider(widget.goalId));
        return ref.refresh(goalsProvider.future);
      },
      children: goal == null
          ? [
              if (goals.hasValue)
                const SizedBox.shrink()
              else if (goals.hasError)
                Problem(text: failureText(texts, goals.error!), onRetry: () => ref.invalidate(goalsProvider))
              else
                const Skeleton(height: 180),
            ]
          : [
              _overview(context, texts, goal),
              if (goal.shares.isNotEmpty && !goal.finished)
                Section(
                  title: texts.whoPutIn,
                  children: [
                    for (final share in goal.shares)
                      _Line(
                        icon: Avatar(share.person),
                        end: Amount(share.amount, format: AmountFormat.total, style: context.styles.titleSmall),
                        child: Text(personTitle(texts, share.person)),
                      ),
                  ],
                ),
              if (goal.accounts.isNotEmpty && !goal.finished)
                Section(
                  title: texts.goalAccounts,
                  children: [
                    for (final account in goal.accounts)
                      _Line(
                        end: Amount(account.balance, format: AmountFormat.total, style: context.styles.titleSmall),
                        child: Text(account.name),
                      ),
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 12),
                      child: Text(texts.goalAccountsText, style: context.styles.bodySmall),
                    ),
                  ],
                ),
              if (entries.value case final entries? when entries.isNotEmpty)
                Section(
                  title: texts.asideByHand,
                  children: [
                    for (final entry in entries)
                      _Line(
                        end: Amount(entry.amount, format: AmountFormat.signed, style: context.styles.titleSmall),
                        button: goal.canEdit
                            ? IconButton(
                                tooltip: texts.remove,
                                icon: const Icon(LucideIcons.trash2, size: 18),
                                onPressed: isBusy ? null : () => _removeEntry(texts, entry),
                              )
                            : null,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(personTitle(texts, entry.person)),
                            Text(Day(entry.date).full(texts.localeName), style: context.styles.bodySmall),
                          ],
                        ),
                      ),
                  ],
                ),
            ],
    );
  }

  Widget _overview(BuildContext context, Texts texts, Goal goal) => Panel(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        FittedBox(
          fit: BoxFit.scaleDown,
          child: Amount(
            goal.finished ? goal.target : goal.saved,
            format: AmountFormat.total,
            style: context.styles.headlineLarge,
          ),
        ),
        if (goal.finished)
          Text(texts.finished, style: context.styles.bodyMedium)
        else ...[
          AmountText((show) => texts.ofAmount(show(goal.target)), style: context.styles.bodyMedium),
          const SizedBox(height: 12),
          LinearProgressIndicator(
            value: goal.percent / 100,
            semanticsLabel: goal.name,
            minHeight: 8,
            borderRadius: BorderRadius.circular(4),
            color: goal.percent == 100 ? context.colors.gain : context.colors.accent,
            backgroundColor: context.colors.hover,
          ),
          const SizedBox(height: 8),
          GoalPace(goal),
        ],
        FailureLine(failure),
        if (goal.canEdit) ...[
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              if (!goal.finished) ...[
                FilledButton(
                  onPressed: () => openForm<void>(context, GoalEntryForm(goal)),
                  child: Text(texts.putAside),
                ),
                OutlinedButton(
                  onPressed: () => openForm<void>(context, GoalForm(goal: goal)),
                  child: Text(texts.change),
                ),
              ],
              OutlinedButton(
                onPressed: isBusy
                    ? null
                    : () => _change((service) => service.finishGoal(goal.id, isFinished: !goal.finished)),
                child: Text(goal.finished ? texts.openAgain : texts.markFinished),
              ),
            ],
          ),
        ],
      ],
    ),
  );
}

class _Line extends StatelessWidget {
  const _Line({required this.child, required this.end, this.icon, this.button});

  final Widget? icon;
  final Widget child;
  final Widget end;
  final Widget? button;

  @override
  Widget build(BuildContext context) => Padding(
    padding: EdgeInsets.fromLTRB(Sizes.side, 8, button == null ? Sizes.side : 4, 8),
    child: Row(
      children: [
        if (icon != null) ...[icon!, const SizedBox(width: 12)],
        Expanded(
          child: WithEnd(end: end, child: child),
        ),
        ?button,
      ],
    ),
  );
}
