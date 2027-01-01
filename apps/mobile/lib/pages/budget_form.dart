import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/planning_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/category_icon.dart';
import 'package:richebutler/widgets/choice_tile.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart' show Budget, BudgetInput;

String budgetTitle(Texts texts, Budget budget) => switch (budget.category) {
  final category? => categoryTitle(texts, category),
  _ => texts.everything,
};

Future<void> showBudgetForm(BuildContext context, {Budget? budget}) =>
    Navigator.of(context)
        .push(MaterialPageRoute<void>(fullscreenDialog: true, builder: (_) => BudgetForm(budget: budget)));

/// Sets a budget, or changes and removes one.
class BudgetForm extends ConsumerStatefulWidget {
  const BudgetForm({this.budget, super.key});

  final Budget? budget;

  @override
  ConsumerState<BudgetForm> createState() => _BudgetFormState();
}

class _BudgetFormState extends ConsumerState<BudgetForm> with Sending {
  late final _spaces = editableSpaces(ref);
  late String _spaceId = widget.budget?.spaceId ?? _spaces.first.id;

  /// Empty for everything.
  late String? _category = widget.budget?.category;
  late String _amount = switch (widget.budget) {
    final budget? => typedMoney(budget.amount),
    _ => '',
  };
  late bool _carry = widget.budget?.carry ?? false;

  /// Another one makes the field start again with a text that was not typed.
  int _field = 0;

  Future<void> _save(Texts texts) => sendAndClose(() {
    final amount = parseMoney(_amount) ?? 0;
    if (amount <= 0) throw FormProblem(texts.budgetInvalid);
    final budget = BudgetInput(spaceId: _spaceId, category: _category, amount: amount, carry: _carry);
    return ref.read(changesProvider).planning((service) => service.setBudget(budget));
  });

  Future<void> _chooseCategory(Texts texts, List<String> names) async {
    // An empty name stands for everything, because closing the sheet answers nothing.
    final chosen = await chooseFrom<String>(
      context,
      title: texts.forWhat,
      chosen: _category ?? '',
      choices: [
        Choice(
          value: '',
          icon: const IconTile(icon: LucideIcons.gauge, tint: 0),
          title: texts.everything,
        ),
        for (final name in names)
          Choice(
            value: name,
            icon: CategoryIcon(name: name, spaceId: _spaceId),
            title: categoryTitle(texts, name),
          ),
      ],
    );
    if (chosen != null && mounted) setState(() => _category = chosen.isEmpty ? null : chosen);
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final budget = widget.budget;
    final categories = ref.watch(categoriesProvider(_spaceId));
    final usual = ref.watch(usualSpendingProvider(_spaceId)).value ?? const [];
    final known = usual
        .where((item) => _category == null || item.category == _category)
        .fold(0, (sum, item) => sum + item.amount);
    return FormPage(
      title: budget == null ? texts.addBudget : texts.budgetFor(budgetTitle(texts, budget)),
      action: budget == null ? texts.setBudget : texts.saveChanges,
      isBusy: isBusy,
      failure: failure ?? (categories.hasValue ? null : categories.error),
      onSave: () => _save(texts),
      children: [
        if (budget == null) ...[
          if (_spaces.length > 1)
            SpaceTile(
              label: texts.whoseBudget,
              spaces: _spaces,
              chosen: _spaceId,
              onChosen: (id) => setState(() {
                _spaceId = id;
                _category = null;
              }),
            ),
          ChoiceTile(
            icon: _category == null
                ? const IconTile(icon: LucideIcons.gauge, tint: 0)
                : CategoryIcon(name: _category!, spaceId: _spaceId),
            label: texts.forWhat,
            value: _category == null ? texts.everything : categoryTitle(texts, _category!),
            onTap: switch (categories.value?.expense) {
              final names? => () => _chooseCategory(texts, names),
              _ => null,
            },
          ),
        ],
        const SizedBox.shrink(),
        BigAmount(
          key: ValueKey(_field),
          label: texts.atMost,
          text: _amount,
          onChanged: (text) {
            _amount = text;
            clearFailure();
          },
        ),
        if (known > 0)
          WithEnd(
            end: TextButton(
              onPressed: () => setState(() {
                _amount = typedMoney(known);
                _field++;
                failure = null;
              }),
              child: Text(texts.useThis),
            ),
            child: AmountText((show) => texts.usually(show(known), '').trim(), style: context.styles.bodySmall),
          ),
        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          title: Text(texts.carryOver, style: context.styles.titleSmall),
          subtitle: Text(texts.carryOverText, style: context.styles.bodySmall),
          value: _carry,
          onChanged: (isOn) => setState(() => _carry = isOn),
        ),
        if (budget != null)
          TextButton(
            style: TextButton.styleFrom(foregroundColor: context.colors.loss),
            onPressed: isBusy
                ? null
                : () => sendAndClose(
                    () => ref.read(changesProvider).planning((service) => service.removeBudget(budget.id)),
                  ),
            child: Text(texts.removeBudget),
          ),
      ],
    );
  }
}
