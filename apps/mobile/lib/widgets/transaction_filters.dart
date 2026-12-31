import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/filter_sheet.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/transaction_filter.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler_api/api.dart' show EntryTypeFilter, Me, SpaceKind, TransactionMark;

/// What can be special about a transaction. Splitting and families are left out for someone without any.
List<(TransactionMark, String, IconData)> marksOf(Texts texts, Me me) => [
  if (me.features['splitting'] ?? false) (TransactionMark.split, texts.split, LucideIcons.split),
  if (me.spaces.any((space) => space.kind == SpaceKind.family))
    (TransactionMark.family, texts.paidForFamily, LucideIcons.house),
  (TransactionMark.refund, texts.refunds, LucideIcons.undo2),
  (TransactionMark.files, texts.withFiles, LucideIcons.paperclip),
  (TransactionMark.review, texts.toCheck, LucideIcons.circleQuestionMark),
];

List<(EntryTypeFilter, String)> typesOf(Texts texts) => [
  (EntryTypeFilter.all, texts.all),
  (EntryTypeFilter.expense, texts.typeSpent),
  (EntryTypeFilter.income, texts.typeReceived),
  (EntryTypeFilter.transfer, texts.typeMoved),
];

String periodTitle(Texts texts, Period period) {
  final known = periodsOf(Day.today());
  if (period == known.thisMonth) return texts.thisMonth;
  if (period == known.lastMonth) return texts.lastMonth;
  if (period == known.lastMonths) return texts.lastMonths;
  if (period == known.financialYear) return texts.financialYear;
  return switch ((period.from?.full(texts.localeName), period.to?.full(texts.localeName))) {
    (final from?, final to?) => texts.fromTo(from, to),
    (final from?, _) => texts.fromDay(from),
    (_, final to?) => texts.untilDay(to),
    _ => texts.anyTime,
  };
}

String amountTitle(Texts texts, AmountRange range) => switch (range) {
  (min: final min?, max: final max?) => texts.fromTo(formatMoney(min), formatMoney(max)),
  (min: final min?, max: _) => texts.orMore(formatMoney(min)),
  (min: _, max: final max?) => texts.upTo(formatMoney(max)),
  _ => texts.anyAmount,
};

/// Stays above the list while it scrolls: the search, the button for all filters, and the ones people use most.
class SearchBarAndFilters extends ConsumerStatefulWidget {
  const SearchBarAndFilters({required this.hasPills, super.key});

  /// A phone held sideways with its keyboard open has no room for them.
  final bool hasPills;

  @override
  ConsumerState<SearchBarAndFilters> createState() => _SearchBarAndFiltersState();
}

class _SearchBarAndFiltersState extends ConsumerState<SearchBarAndFilters> {
  late final _search = TextEditingController(text: ref.read(filterProvider).search);
  Timer? _wait;

  @override
  void dispose() {
    _wait?.cancel();
    _search.dispose();
    super.dispose();
  }

  void _ask() {
    _wait?.cancel();
    final search = _search.text.trim();
    final filter = ref.read(filterProvider);
    if (search == filter.search) return;
    ref
        .read(filterProvider.notifier)
        .set(filter.copyWith(search: search, searchCategories: categoriesWith(Texts.of(context), search)));
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final filter = ref.watch(filterProvider);
    ref.listen(filterProvider, (_, next) {
      // Emptied from outside, such as with the button below an empty list.
      if (next.search.isEmpty && !(_wait?.isActive ?? false) && _search.text.trim().isNotEmpty) _search.clear();
    });
    return MediaQuery.withClampedTextScaling(
      // It takes its room from the list all the time.
      maxScaleFactor: 1.4,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(Sizes.side, 0, Sizes.side, 10),
            child: Row(
              spacing: 8,
              children: [
                Expanded(child: _field(texts)),
                Badge(
                  isLabelVisible: filter.count > 0,
                  label: Text('${filter.count}'),
                  backgroundColor: context.colors.accent,
                  textColor: context.colors.onAccent,
                  child: IconButton.outlined(
                    tooltip: texts.filters,
                    style: IconButton.styleFrom(
                      minimumSize: const Size(46, 46),
                      backgroundColor: context.colors.surface,
                      side: BorderSide(color: context.colors.fieldLine),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(Sizes.control)),
                    ),
                    icon: Icon(LucideIcons.slidersHorizontal, size: 18, color: context.colors.ink),
                    onPressed: () {
                      _ask();
                      FocusManager.instance.primaryFocus?.unfocus();
                      unawaited(showFilterSheet(context));
                    },
                  ),
                ),
              ],
            ),
          ),
          if (widget.hasPills) _Pills(filter: filter),
        ],
      ),
    );
  }

  Widget _field(Texts texts) => ListenableBuilder(
    listenable: _search,
    builder: (context, _) => TextField(
      controller: _search,
      textInputAction: TextInputAction.search,
      autocorrect: false,
      maxLength: 100,
      buildCounter: (_, {required currentLength, required isFocused, required maxLength}) => null,
      onChanged: (_) {
        _wait?.cancel();
        // Not one request for each letter.
        _wait = Timer(const Duration(milliseconds: 350), _ask);
      },
      onSubmitted: (_) => _ask(),
      onTapOutside: (_) => FocusManager.instance.primaryFocus?.unfocus(),
      decoration: InputDecoration(
        filled: true,
        fillColor: context.colors.surface,
        hintText: texts.searchHint,
        hintMaxLines: 1,
        prefixIcon: Icon(LucideIcons.search, size: 18, color: context.colors.muted),
        suffixIcon: _search.text.isEmpty
            ? null
            : IconButton(
                tooltip: texts.clearSearchText,
                icon: Icon(LucideIcons.x, size: 18, color: context.colors.muted),
                onPressed: () {
                  _search.clear();
                  _ask();
                },
              ),
      ),
    ),
  );
}

/// One tap each: what was chosen in the sheet first, then what people look for most.
class _Pills extends ConsumerWidget {
  const _Pills({required this.filter});

  final TransactionFilter filter;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final me = ref.watch(signedInProvider).me;
    final accounts = ref.watch(accountsProvider).value ?? const [];
    final months = periodsOf(Day.today());
    final quickPeriods = [months.thisMonth, months.lastMonth];
    void set(TransactionFilter filter) => ref.read(filterProvider.notifier).set(filter);
    Widget chosen(String label, TransactionFilter without) =>
        FilterPill(label: label, isOn: true, hasCross: true, onTap: () => set(without));

    final pills = [
      if (filter.spaceId case final id?)
        chosen(
          spaceTitle(texts, me.spaces.where((space) => space.id == id).firstOrNull?.name ?? texts.space),
          filter.withSpace(null),
        ),
      for (final (type, label) in typesOf(texts))
        if (type == filter.type && type != EntryTypeFilter.all)
          chosen(label, filter.copyWith(type: EntryTypeFilter.all)),
      if (filter.period != anyTime && !quickPeriods.contains(filter.period))
        chosen(periodTitle(texts, filter.period), filter.copyWith(period: anyTime)),
      if (filter.amount != anyAmount && filter.amount != largeAmounts)
        chosen(amountTitle(texts, filter.amount), filter.copyWith(amount: anyAmount)),
      for (final name in filter.categories)
        chosen(categoryTitle(texts, name), filter.copyWith(categories: toggled(filter.categories, name))),
      for (final id in filter.accounts)
        chosen(
          accounts.where((account) => account.id == id).firstOrNull?.name ?? texts.account,
          filter.copyWith(accounts: toggled(filter.accounts, id)),
        ),
      for (final name in filter.tags) chosen('#$name', filter.copyWith(tags: toggled(filter.tags, name))),
      for (final period in quickPeriods)
        FilterPill(
          label: periodTitle(texts, period),
          icon: LucideIcons.calendar,
          isOn: filter.period == period,
          onTap: () => set(filter.copyWith(period: filter.period == period ? anyTime : period)),
        ),
      FilterPill(
        label: amountTitle(texts, largeAmounts),
        icon: LucideIcons.banknote,
        isOn: filter.amount == largeAmounts,
        onTap: () => set(filter.copyWith(amount: filter.amount == largeAmounts ? anyAmount : largeAmounts)),
      ),
      for (final (mark, label, icon) in marksOf(texts, me))
        FilterPill(
          label: label,
          icon: icon,
          isOn: filter.only.contains(mark),
          onTap: () => set(filter.copyWith(only: toggled(filter.only, mark))),
        ),
      if (filter.count > 0)
        TextButton(
          style: TextButton.styleFrom(minimumSize: const Size(0, 36), tapTargetSize: MaterialTapTargetSize.shrinkWrap),
          onPressed: () => set(filter.withoutFilters),
          child: Text(texts.clearAll),
        ),
    ];
    return Semantics(
      container: true,
      label: texts.quickFilters,
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.fromLTRB(Sizes.side, 0, Sizes.side, 10),
        child: Row(spacing: 8, children: pills),
      ),
    );
  }
}
