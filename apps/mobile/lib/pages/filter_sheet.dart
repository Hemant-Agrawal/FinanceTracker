import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/transaction_filter.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/account_look.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/money_input.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/transaction_filters.dart';
import 'package:richebutler_api/api.dart' show Category, CategoryKind, EntryTypeFilter, SpaceKind, Tag;

Future<void> showFilterSheet(BuildContext context) => showModalBottomSheet<void>(
  context: context,
  isScrollControlled: true,
  useSafeArea: true,
  constraints: const BoxConstraints(maxWidth: 560),
  builder: (_) => const FilterSheet(),
);

/// Every filter. Each works at once, and the button at the bottom says how many transactions are left.
class FilterSheet extends ConsumerStatefulWidget {
  const FilterSheet({super.key});

  @override
  ConsumerState<FilterSheet> createState() => _FilterSheetState();
}

class _FilterSheetState extends ConsumerState<FilterSheet> {
  final _amounts = GlobalKey<_AmountsState>();

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final filter = ref.watch(filterProvider);
    final me = ref.watch(signedInProvider).me;
    final spaces = me.spaces.where((space) => space.kind != SpaceKind.group).toList();
    final loaded = ref.watch(transactionsProvider(null)).value;
    final total = loaded != null && identical(loaded.filter, filter) ? loaded.total : null;
    void set(TransactionFilter filter) => ref.read(filterProvider.notifier).set(filter);

    bool isShown(String spaceId) => filter.spaceId == null || filter.spaceId == spaceId;
    final accounts = (ref.watch(accountsProvider).value ?? const [])
        .where((account) => isShown(account.spaceId))
        .toList();
    final kinds = switch (filter.type) {
      EntryTypeFilter.expense => {CategoryKind.expense},
      EntryTypeFilter.income => {CategoryKind.income},
      EntryTypeFilter.transfer => const <CategoryKind>{},
      _ => {CategoryKind.expense, CategoryKind.income},
    };
    final categories = {
      for (final MapEntry(key: spaceId, value: all)
          in (ref.watch(allCategoriesProvider).value ?? const <String, List<Category>>{}).entries)
        if (isShown(spaceId))
          for (final category in all)
            if (kinds.contains(category.kind) && (!category.hidden || filter.categories.contains(category.name)))
              category.name,
    }.toList();
    final tags = {
      for (final tag in ref.watch(tagsProvider).value ?? const <Tag>[])
        if (isShown(tag.spaceId)) tag.name,
    }.toList();
    final months = periodsOf(Day.today());

    return Padding(
      // The fields for an amount stay above the keyboard.
      padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 0, 12, 4),
            child: Row(
              children: [
                Expanded(
                  child: Semantics(header: true, child: Text(texts.filters, style: context.styles.titleMedium)),
                ),
                if (filter.count > 0)
                  TextButton(onPressed: () => set(filter.withoutFilters), child: Text(texts.clearAll)),
              ],
            ),
          ),
          Flexible(
            // Not a list that forgets what is out of sight, such as a typed amount.
            child: SingleChildScrollView(
              keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
              padding: const EdgeInsets.fromLTRB(20, 4, 20, 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (spaces.length > 1)
                    _Group(
                      title: texts.space,
                      children: [
                        for (final (id, name) in [
                          (null, texts.allMoney),
                          for (final space in spaces) (space.id, spaceTitle(texts, space.name)),
                        ])
                          FilterPill(label: name, isOn: filter.spaceId == id, onTap: () => set(filter.withSpace(id))),
                      ],
                    ),
                  _Group(
                    title: texts.type,
                    children: [
                      for (final (type, label) in typesOf(texts))
                        FilterPill(
                          label: label,
                          isOn: filter.type == type,
                          // Moved money has no category, and the two kinds have different ones.
                          onTap: () => set(filter.copyWith(type: type, categories: const {})),
                        ),
                    ],
                  ),
                  _Group(
                    title: texts.date,
                    below: _Days(
                      period: filter.period,
                      onChanged: (period) => set(filter.copyWith(period: period)),
                    ),
                    children: [
                      for (final period in [
                        anyTime,
                        months.thisMonth,
                        months.lastMonth,
                        months.lastMonths,
                        months.financialYear,
                      ])
                        FilterPill(
                          label: periodTitle(texts, period),
                          isOn: filter.period == period,
                          onTap: () => set(filter.copyWith(period: period)),
                        ),
                    ],
                  ),
                  _Group(
                    title: texts.amount,
                    below: _Amounts(
                      key: _amounts,
                      range: filter.amount,
                      // From the filter of that moment, because this can come a little later.
                      onChanged: (range) => set(ref.read(filterProvider).copyWith(amount: range)),
                    ),
                    children: [
                      for (final range in [anyAmount, ...amountRanges])
                        FilterPill(
                          label: amountTitle(texts, range),
                          isOn: filter.amount == range,
                          onTap: () => set(filter.copyWith(amount: range)),
                        ),
                    ],
                  ),
                  if (categories.isNotEmpty)
                    _LongGroup(
                      title: texts.category,
                      items: categories,
                      chosen: filter.categories,
                      labelOf: (name) => categoryTitle(texts, name),
                      onTap: (name) => set(filter.copyWith(categories: toggled(filter.categories, name))),
                    ),
                  if (accounts.length > 1)
                    _LongGroup(
                      title: texts.accounts,
                      items: accounts.map((account) => account.id).toList(),
                      chosen: filter.accounts,
                      labelOf: (id) => accounts.firstWhere((account) => account.id == id).name,
                      iconOf: (id) => lookOf(texts, accounts.firstWhere((account) => account.id == id)).icon,
                      onTap: (id) => set(filter.copyWith(accounts: toggled(filter.accounts, id))),
                    ),
                  _Group(
                    title: texts.onlyWith,
                    children: [
                      for (final (mark, label, icon) in marksOf(texts, me))
                        FilterPill(
                          label: label,
                          icon: icon,
                          isOn: filter.only.contains(mark),
                          onTap: () => set(filter.copyWith(only: toggled(filter.only, mark))),
                        ),
                    ],
                  ),
                  if (tags.isNotEmpty)
                    _LongGroup(
                      title: texts.tags,
                      items: tags,
                      chosen: filter.tags,
                      labelOf: (name) => name,
                      onTap: (name) => set(filter.copyWith(tags: toggled(filter.tags, name))),
                    ),
                ],
              ),
            ),
          ),
          const Divider(),
          SafeArea(
            top: false,
            minimum: const EdgeInsets.all(Sizes.gap),
            child: FilledButton(
              // What was typed last counts too. A wrong amount keeps the sheet open.
              onPressed: () {
                if (_amounts.currentState?.apply() ?? true) Navigator.pop(context);
              },
              child: Text(total == 1 ? texts.showOne : texts.showCount('${total ?? '…'}')),
            ),
          ),
        ],
      ),
    );
  }
}

class _Group extends StatelessWidget {
  const _Group({required this.title, required this.children, this.below});

  final String title;
  final List<Widget> children;
  final Widget? below;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 20),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: 8,
      children: [
        Semantics(header: true, child: Text(title, style: context.styles.titleSmall)),
        Wrap(spacing: 8, runSpacing: 8, children: children),
        ?below,
      ],
    ),
  );
}

/// Starts with a few. What is chosen always shows, so it can be taken back.
class _LongGroup extends StatefulWidget {
  const _LongGroup({
    required this.title,
    required this.items,
    required this.chosen,
    required this.labelOf,
    required this.onTap,
    this.iconOf,
  });

  final String title;
  final List<String> items;
  final Set<String> chosen;
  final String Function(String item) labelOf;
  final IconData Function(String item)? iconOf;
  final ValueChanged<String> onTap;

  @override
  State<_LongGroup> createState() => _LongGroupState();
}

class _LongGroupState extends State<_LongGroup> {
  static const _few = 8;
  bool _isOpen = false;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final items = widget.items;
    return _Group(
      title: widget.title,
      below: items.length <= _few
          ? null
          : TextButton(
              style: TextButton.styleFrom(padding: EdgeInsets.zero),
              onPressed: () => setState(() => _isOpen = !_isOpen),
              child: Text(_isOpen ? texts.showLess : texts.showAll('${items.length}')),
            ),
      children: [
        for (final (index, item) in items.indexed)
          if (_isOpen || index < _few || widget.chosen.contains(item))
            FilterPill(
              label: widget.labelOf(item),
              icon: widget.iconOf?.call(item),
              isOn: widget.chosen.contains(item),
              onTap: () => widget.onTap(item),
            ),
      ],
    );
  }
}

/// The first and the last day, each on its own.
class _Days extends StatelessWidget {
  const _Days({required this.period, required this.onChanged});

  final Period period;
  final ValueChanged<Period> onChanged;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    Future<Day?> choose(Day? now, {Day? first, Day? last}) async {
      final start = first?.forCalendar ?? DateTime(1970);
      final end = last?.forCalendar ?? DateTime(2100, 12, 31);
      var initial = (now ?? Day.today()).forCalendar;
      if (initial.isBefore(start)) initial = start;
      if (initial.isAfter(end)) initial = end;
      final date = await showDatePicker(context: context, initialDate: initial, firstDate: start, lastDate: end);
      return date == null ? null : Day.of(date);
    }

    Widget field(String label, Day? day, Future<void> Function() onTap) => Expanded(
      child: OutlinedButton(
        style: OutlinedButton.styleFrom(padding: const EdgeInsets.symmetric(horizontal: 10)),
        onPressed: onTap,
        child: Row(
          spacing: 8,
          children: [
            Icon(LucideIcons.calendar, size: 16, color: context.colors.muted),
            Expanded(
              child: Align(
                alignment: AlignmentDirectional.centerStart,
                child: ShrinkingText(
                  day == null ? label : '$label: ${day.full(texts.localeName)}',
                  style: context.styles.bodyMedium,
                ),
              ),
            ),
          ],
        ),
      ),
    );
    return Row(
      spacing: 8,
      children: [
        field(texts.fromTitle, period.from, () async {
          final day = await choose(period.from, last: period.to);
          if (day != null) onChanged((from: day, to: period.to));
        }),
        field(texts.toTitle, period.to, () async {
          final day = await choose(period.to, first: period.from);
          if (day != null) onChanged((from: period.from, to: day));
        }),
      ],
    );
  }
}

class _Amounts extends StatefulWidget {
  const _Amounts({required this.range, required this.onChanged, super.key});

  final AmountRange range;
  final ValueChanged<AmountRange> onChanged;

  @override
  State<_Amounts> createState() => _AmountsState();
}

class _AmountsState extends State<_Amounts> {
  static String _typedOf(Minor? amount) => amount == null ? '' : typedMoney(amount);

  late String _min = _typedOf(widget.range.min);
  late String _max = _typedOf(widget.range.max);

  /// What these fields asked for last. Any other range was chosen above them, and they start again with it.
  late AmountRange _asked = widget.range;
  int _round = 0;
  bool _isWrong = false;
  Timer? _wait;
  final _problem = GlobalKey();

  @override
  void didUpdateWidget(_Amounts old) {
    super.didUpdateWidget(old);
    if (widget.range == _asked) return;
    _wait?.cancel();
    _asked = widget.range;
    _min = _typedOf(widget.range.min);
    _max = _typedOf(widget.range.max);
    _isWrong = false;
    _round++;
  }

  @override
  void dispose() {
    _wait?.cancel();
    super.dispose();
  }

  /// Empty when it is no range.
  AmountRange? get _typed {
    final [min, max] = [_min, _max].map((text) => text.trim().isEmpty ? null : parseMoney(text)).toList();
    final isBad =
        (min == null && _min.trim().isNotEmpty) ||
        (max == null && _max.trim().isNotEmpty) ||
        (min != null && max != null && max < min);
    return isBad ? null : (min: min, max: max);
  }

  void _onTyped() {
    _wait?.cancel();
    // Half of an amount can look wrong, so nothing is said about it yet.
    _wait = Timer(const Duration(milliseconds: 500), () {
      final range = _typed;
      if (range == null) return;
      if (_isWrong) setState(() => _isWrong = false);
      _ask(range);
    });
  }

  void _ask(AmountRange range) {
    if (range == _asked) return;
    _asked = range;
    widget.onChanged(range);
  }

  /// Uses what is typed now. False when it is no range, and then it says so.
  bool apply() {
    _wait?.cancel();
    final range = _typed;
    setState(() => _isWrong = range == null);
    if (range != null) {
      _ask(range);
      return true;
    }
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final place = _problem.currentContext;
      // It could stand behind the button or far above.
      if (place != null) unawaited(Scrollable.ensureVisible(place, alignment: 0.5));
    });
    return false;
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    Widget field(String name, String text, ValueChanged<String> onChanged) => Expanded(
      child: MoneyInput(
        key: ValueKey((name, _round)),
        text: text,
        decoration: InputDecoration(hintText: name),
        onChanged: (text) {
          onChanged(text);
          _onTyped();
        },
      ),
    );
    return Focus(
      canRequestFocus: false,
      skipTraversal: true,
      onFocusChange: (hasFocus) {
        if (!hasFocus && mounted) apply();
      },
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 4,
        children: [
          Row(
            spacing: 8,
            children: [
              field(texts.lowest, _min, (text) => _min = text),
              field(texts.highest, _max, (text) => _max = text),
            ],
          ),
          if (_isWrong)
            Semantics(
              key: _problem,
              liveRegion: true,
              child: Text(texts.twoAmounts, style: context.styles.bodyMedium!.copyWith(color: context.colors.loss)),
            ),
        ],
      ),
    );
  }
}
