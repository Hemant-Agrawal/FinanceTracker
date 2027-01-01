import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/budget_form.dart';
import 'package:richebutler/providers/planning_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/category_icon.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler_api/api.dart' show Budget, SpaceRole;

/// The most to spend this month, for categories or for everything.
class BudgetsPage extends ConsumerWidget {
  const BudgetsPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final budgets = ref.watch(budgetsProvider);
    final canAdd = ref.watch(signedInProvider).me.spaces.any((space) => space.role != SpaceRole.viewer);
    final today = Day.today();
    // Today counts too, because it can still be spent on.
    final daysLeft = today.daysUntil(today.endOfMonth) + 1;
    final groups = <String, List<Budget>>{};
    for (final budget in budgets.value ?? const <Budget>[]) {
      (groups[budget.spaceId] ??= []).add(budget);
    }
    return SectionPage(
      title: texts.budgets,
      subtitle: texts.monthToGo(
        today.month(texts.localeName),
        '$daysLeft',
        daysLeft == 1 ? texts.dayWord : texts.daysWord,
      ),
      error: budgets.hasValue ? budgets.error : null,
      onRefresh: () => ref.refresh(budgetsProvider.future),
      action: canAdd
          ? IconButton(
              tooltip: texts.addBudget,
              icon: const Icon(LucideIcons.plus, size: 22),
              onPressed: () => showBudgetForm(context),
            )
          : null,
      children: switch (budgets) {
        AsyncValue(value: []) => [
          Panel(
            child: Message(
              icon: LucideIcons.gauge,
              title: texts.budgetsEmpty,
              text: canAdd ? texts.budgetsEmptyText : texts.budgetsViewer,
              action: canAdd
                  ? FilledButton(onPressed: () => showBudgetForm(context), child: Text(texts.addBudget))
                  : null,
            ),
          ),
        ],
        AsyncValue(value: _?) => [
          for (final items in groups.values) ...[
            Heading(
              items.first.isShared ? texts.together(spaceTitle(texts, items.first.spaceName)) : texts.justYou,
              style: context.styles.titleSmall!.copyWith(color: context.colors.muted),
            ),
            for (final budget in items) _BudgetCard(budget, daysLeft: daysLeft),
          ],
        ],
        AsyncError(:final error) => [
          Problem(text: failureText(texts, error), onRetry: () => ref.invalidate(budgetsProvider)),
        ],
        _ => const [Skeleton(height: 130), Skeleton(height: 130)],
      },
    );
  }
}

class _BudgetCard extends StatelessWidget {
  const _BudgetCard(this.budget, {required this.daysLeft});

  final Budget budget;
  final int daysLeft;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final colors = context.colors;
    // What came over from last month can be spent too, or is missing now.
    final room = budget.amount + budget.carried;
    final left = room - budget.spent;
    final used = room > 0 ? budget.spent / room : 1.0;
    final color = left < 0 ? colors.loss : (used >= 0.8 ? colors.due : colors.accent);
    final end = context.hasLargeText ? CrossAxisAlignment.start : CrossAxisAlignment.end;
    final leftColor = left < 0 ? colors.loss : null;
    return Panel(
      padding: EdgeInsets.zero,
      child: InkWell(
        onTap: budget.canEdit ? () => showBudgetForm(context, budget: budget) : null,
        child: Padding(
          padding: const EdgeInsets.all(Sizes.side),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  if (budget.category case final category?)
                    CategoryIcon(name: category, spaceId: budget.spaceId)
                  else
                    const IconTile(icon: LucideIcons.gauge, tint: 0),
                  const SizedBox(width: 12),
                  Expanded(
                    child: WithEnd(
                      end: Column(
                        crossAxisAlignment: end,
                        children: [
                          Amount(left.abs(), style: context.styles.titleSmall!.copyWith(color: leftColor)),
                          Text(
                            left < 0 ? texts.overWord : texts.leftWord,
                            style: context.styles.bodySmall!.copyWith(color: leftColor),
                          ),
                        ],
                      ),
                      child: Text(budgetTitle(texts, budget), style: context.styles.titleMedium),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              ExcludeSemantics(
                child: LinearProgressIndicator(
                  value: used.clamp(0, 1).toDouble(),
                  minHeight: 8,
                  borderRadius: BorderRadius.circular(4),
                  color: color,
                  backgroundColor: colors.hover,
                ),
              ),
              const SizedBox(height: 12),
              AmountText((show) => texts.amountOf(show(budget.spent), show(room)), style: context.styles.bodyMedium),
              if (left > 0)
                AmountText((show) => texts.aDay(show(left ~/ daysLeft ~/ 100 * 100)), style: context.styles.bodySmall)
              else
                Text(texts.nothingLeft, style: context.styles.bodySmall),
              if (budget.carried != 0)
                AmountText(
                  (show) => '${show(budget.carried.abs())} ${budget.carried > 0 ? texts.cameOver : texts.cameOverLess}',
                  style: context.styles.bodySmall,
                ),
            ],
          ),
        ),
      ),
    );
  }
}
