import 'package:flutter/foundation.dart' show immutable;
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler_api/api.dart' show EntryTypeFilter, TransactionMark;

typedef Period = ({Day? from, Day? to});
typedef AmountRange = ({Minor? min, Minor? max});

/// Any day, and any amount.
const Period anyTime = (from: null, to: null);
const AmountRange anyAmount = (min: null, max: null);

/// What the list of transactions is narrowed down to. Several of one kind widen it, another kind narrows it.
/// The server does the searching.
@immutable
class TransactionFilter {
  const TransactionFilter({
    this.search = '',
    this.searchCategories = const [],
    this.spaceId,
    this.type = EntryTypeFilter.all,
    this.period = anyTime,
    this.amount = anyAmount,
    this.categories = const {},
    this.accounts = const {},
    this.tags = const {},
    this.only = const {},
  });

  final String search;

  /// Categories whose translated name fits the search. The server only knows the English ones.
  final List<String> searchCategories;

  /// Only this space, or all of them when empty.
  final String? spaceId;
  final EntryTypeFilter type;
  final Period period;
  final AmountRange amount;
  final Set<String> categories;
  final Set<String> accounts;
  final Set<String> tags;
  final Set<TransactionMark> only;

  /// How many filters are on, without the search.
  int get count =>
      (spaceId == null ? 0 : 1) +
      (type == EntryTypeFilter.all ? 0 : 1) +
      (period == anyTime ? 0 : 1) +
      (amount == anyAmount ? 0 : 1) +
      categories.length +
      accounts.length +
      tags.length +
      only.length;

  bool get isEmpty => count == 0 && search.isEmpty;

  TransactionFilter withSpace(String? id) => _copy(spaceId: () => id, accounts: const {});

  TransactionFilter copyWith({
    String? search,
    List<String>? searchCategories,
    EntryTypeFilter? type,
    Period? period,
    AmountRange? amount,
    Set<String>? categories,
    Set<String>? accounts,
    Set<String>? tags,
    Set<TransactionMark>? only,
  }) => _copy(
    search: search,
    searchCategories: searchCategories,
    type: type,
    period: period,
    amount: amount,
    categories: categories,
    accounts: accounts,
    tags: tags,
    only: only,
  );

  TransactionFilter _copy({
    String? search,
    List<String>? searchCategories,
    String? Function()? spaceId,
    EntryTypeFilter? type,
    Period? period,
    AmountRange? amount,
    Set<String>? categories,
    Set<String>? accounts,
    Set<String>? tags,
    Set<TransactionMark>? only,
  }) => TransactionFilter(
    search: search ?? this.search,
    searchCategories: searchCategories ?? this.searchCategories,
    spaceId: spaceId == null ? this.spaceId : spaceId(),
    type: type ?? this.type,
    period: period ?? this.period,
    amount: amount ?? this.amount,
    categories: categories ?? this.categories,
    accounts: accounts ?? this.accounts,
    tags: tags ?? this.tags,
    only: only ?? this.only,
  );

  /// Keeps what was searched for.
  TransactionFilter get withoutFilters => TransactionFilter(search: search, searchCategories: searchCategories);
}

/// The set with this in it, or without it when it was there.
Set<T> toggled<T>(Set<T> all, T item) => all.contains(item) ? all.difference({item}) : {...all, item};

/// The times people ask about most, as in the browser. The financial year goes from April to March.
({Period thisMonth, Period lastMonth, Period lastMonths, Period financialYear}) periodsOf(Day today) {
  final [year, month, _] = today.split('-').map(int.parse).toList();
  Period months(int year, int month, int count) =>
      (from: Day.of(DateTime(year, month, 1, 12)), to: Day.of(DateTime(year, month + count, 0, 12)));
  return (
    thisMonth: months(year, month, 1),
    lastMonth: months(year, month - 1, 1),
    lastMonths: months(year, month - 2, 3),
    financialYear: months(month < 4 ? year - 1 : year, 4, 12),
  );
}

/// The same steps as in the browser, in paise.
const amountRanges = <AmountRange>[
  (min: null, max: 50000),
  (min: 50000, max: 200000),
  (min: 200000, max: 1000000),
  largeAmounts,
];
const AmountRange largeAmounts = (min: 1000000, max: null);
