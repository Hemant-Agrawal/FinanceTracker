import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/planning_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/category_icon.dart';
import 'package:richebutler/widgets/choice_tile.dart';
import 'package:richebutler/widgets/money_input.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart' show Budget, BudgetInput, SpaceKind, SpaceRole;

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

class _BudgetFormState extends ConsumerState<BudgetForm> {
  // A group for splitting cannot have a budget.
  late final _spaces = [
    for (final space in ref.read(signedInProvider).me.spaces)
      if (space.role != SpaceRole.viewer && space.kind != SpaceKind.group) space,
  ];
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
  bool _isBusy = false;
  bool _isInvalid = false;
  Object? _failure;

  Future<void> _run(Future<void> Function(BudgetChanges changes) change) async {
    final navigator = Navigator.of(context);
    setState(() {
      _isBusy = true;
      _failure = null;
    });
    try {
      await change(ref.read(budgetChangesProvider));
      if (mounted) navigator.pop();
    } on Exception catch (failure) {
      if (mounted) setState(() => _failure = failure);
    } finally {
      if (mounted) setState(() => _isBusy = false);
    }
  }

  void _save() {
    final amount = parseMoney(_amount);
    setState(() => _isInvalid = amount == null || amount <= 0);
    if (_isInvalid) return;
    _run((changes) => changes.set(BudgetInput(spaceId: _spaceId, category: _category, amount: amount!, carry: _carry)));
  }

  Future<void> _chooseSpace(Texts texts) async {
    final chosen = await chooseFrom<String>(
      context,
      title: texts.whoseBudget,
      chosen: _spaceId,
      choices: [
        for (final space in _spaces)
          Choice(
            value: space.id,
            icon: IconTile(icon: space.kind == SpaceKind.private ? LucideIcons.userRound : LucideIcons.house, tint: 0),
            title: space.kind == SpaceKind.private ? texts.justMe : space.name,
          ),
      ],
    );
    if (chosen == null || chosen == _spaceId || !mounted) return;
    setState(() {
      _spaceId = chosen;
      _category = null;
    });
  }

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
    final space = _spaces.where((space) => space.id == _spaceId).firstOrNull;
    final error = _isInvalid
        ? texts.budgetInvalid
        : switch (_failure ?? (categories.hasValue ? null : categories.error)) {
            final failure? => failureText(texts, failure),
            _ => null,
          };
    return Scaffold(
      appBar: AppBar(
        leading: const CloseButton(),
        title: Text(budget == null ? texts.addBudget : texts.budgetFor(budgetTitle(texts, budget))),
      ),
      body: SafeArea(
        top: false,
        child: Align(
          alignment: Alignment.topCenter,
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 560),
            child: ListView(
              keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
              padding: const EdgeInsets.all(Sizes.side),
              children: [
                if (budget == null) ...[
                  if (_spaces.length > 1) ...[
                    ChoiceTile(
                      icon: IconTile(
                        icon: space?.kind == SpaceKind.private ? LucideIcons.userRound : LucideIcons.house,
                        tint: 0,
                      ),
                      label: texts.whoseBudget,
                      value: space?.kind == SpaceKind.private ? texts.justMe : space?.name ?? '',
                      onTap: () => _chooseSpace(texts),
                    ),
                    const SizedBox(height: Sizes.gap),
                  ],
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
                  const SizedBox(height: 20),
                ],
                MoneyInput(
                  key: ValueKey(_field),
                  text: _amount,
                  style: context.styles.headlineMedium,
                  decoration: InputDecoration(
                    labelText: texts.atMost,
                    prefixText: '₹',
                    floatingLabelBehavior: FloatingLabelBehavior.always,
                  ),
                  onChanged: (text) => _amount = text,
                ),
                if (known > 0)
                  WithEnd(
                    end: TextButton(
                      onPressed: () => setState(() {
                        _amount = typedMoney(known);
                        _isInvalid = false;
                        _field++;
                      }),
                      child: Text(texts.useThis),
                    ),
                    child: AmountText((show) => texts.usually(show(known), '').trim(), style: context.styles.bodySmall),
                  ),
                const SizedBox(height: 8),
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: Text(texts.carryOver, style: context.styles.titleSmall),
                  subtitle: Text(texts.carryOverText, style: context.styles.bodySmall),
                  value: _carry,
                  onChanged: (isOn) => setState(() => _carry = isOn),
                ),
                const SizedBox(height: Sizes.side),
                if (error != null)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: Semantics(
                      liveRegion: true,
                      child: Text(error, style: context.styles.bodyMedium!.copyWith(color: context.colors.loss)),
                    ),
                  ),
                FilledButton(
                  onPressed: _isBusy ? null : _save,
                  child: Text(_isBusy ? texts.saving : (budget == null ? texts.setBudget : texts.saveChanges)),
                ),
                if (budget != null)
                  Padding(
                    padding: const EdgeInsets.only(top: 8),
                    child: TextButton(
                      style: TextButton.styleFrom(foregroundColor: context.colors.loss),
                      onPressed: _isBusy ? null : () => _run((changes) => changes.remove(budget.id)),
                      child: Text(texts.removeBudget),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
