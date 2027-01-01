import 'dart:math';

import 'package:flutter/foundation.dart' show immutable;
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/money_service.dart';
import 'package:richebutler/services/transaction_filter.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler_api/api.dart';

final moneyServiceProvider = Provider.autoDispose((ref) => MoneyService(ref.watch(signedInProvider).api));

final todayProvider = FutureProvider.autoDispose((ref) => ref.watch(moneyServiceProvider).today(Day.today()));

final accountsProvider = FutureProvider.autoDispose((ref) => ref.watch(moneyServiceProvider).accounts());

final currenciesProvider = FutureProvider.autoDispose((ref) => ref.watch(moneyServiceProvider).currencies());

/// What an account held at the end of a day.
final balanceOnProvider = FutureProvider.autoDispose.family(
  (ref, ({String accountId, Day day}) asked) => ref.watch(moneyServiceProvider).balanceOn(asked.accountId, asked.day),
);

/// What a new transaction in a space can be put under.
final categoriesProvider = FutureProvider.autoDispose.family(
  (ref, String spaceId) => ref.watch(moneyServiceProvider).categories(spaceId),
);

/// Every category of each space, also hidden ones.
final allCategoriesProvider = FutureProvider.autoDispose((ref) async {
  final session = ref.watch(signedInProvider);
  final service = ref.watch(moneyServiceProvider);
  // Groups for splitting have no categories.
  final spaces = session.me.spaces.where((space) => space.kind != SpaceKind.group);
  final lists = await Future.wait([for (final space in spaces) service.categoryDetails(space.id)]);
  return {for (final (index, space) in spaces.indexed) space.id: lists[index]};
});

/// The picture of each category that has one of its own, by space and name. A list also works without them.
final categoryPicturesProvider = Provider.autoDispose(
  (ref) => {
    for (final MapEntry(key: spaceId, value: categories)
        in (ref.watch(allCategoriesProvider).value ?? const <String, List<Category>>{}).entries)
      for (final category in categories) (spaceId, category.name): (category.icon, category.standardName),
  },
);

/// Who is in a space.
final membersProvider = FutureProvider.autoDispose.family(
  (ref, String spaceId) => ref.watch(moneyServiceProvider).members(spaceId),
);

final tagsProvider = FutureProvider.autoDispose((ref) => ref.watch(moneyServiceProvider).tags());

/// What the page of transactions is narrowed down to. Starts empty for everyone who signs in.
class FilterNotifier extends Notifier<TransactionFilter> {
  @override
  TransactionFilter build() {
    ref.watch(signedInProvider);
    return const TransactionFilter();
  }

  void set(TransactionFilter filter) => state = filter;
}

final filterProvider = NotifierProvider.autoDispose(FilterNotifier.new);

/// The part of the list that was loaded so far.
@immutable
class LoadedTransactions {
  const LoadedTransactions({
    required this.rows,
    required this.page,
    required this.pageCount,
    required this.total,
    required this.filter,
    this.isLoadingMore = false,
    this.moreFailure,
  });

  final List<Transaction> rows;
  final int page;
  final int pageCount;

  /// How many there are on all pages.
  final int total;

  /// What was asked for. It can have changed since, while the new answer is on its way.
  final TransactionFilter filter;
  final bool isLoadingMore;

  /// Why the next page did not come. The rows that are there stay.
  final Object? moreFailure;

  bool get hasMore => page < pageCount;
}

class TransactionsNotifier extends AsyncNotifier<LoadedTransactions> {
  TransactionsNotifier(this.accountId);

  /// Only this account, or everything when empty.
  final String? accountId;

  /// Asked for again at once after a change, so the list does not jump back to its start. The server answers up to
  /// 500 rows at a time.
  int _pages = 1;
  TransactionFilter? _filter;
  static const _mostPages = 500 ~/ MoneyService.pageSize;

  @override
  Future<LoadedTransactions> build() async {
    const size = MoneyService.pageSize;
    final service = ref.watch(moneyServiceProvider);
    final filter = switch (accountId) {
      final id? => _filter ?? TransactionFilter(accounts: {id}),
      _ => ref.watch(filterProvider),
    };
    // Another search starts at its first page.
    final pages = identical(filter, _filter) ? min(_pages, _mostPages) : 1;
    _filter = filter;
    _pages = pages;
    final first = await service.transactions(page: 1, filter: filter, pageSize: pages * size);
    return LoadedTransactions(
      rows: first.rows,
      page: pages,
      pageCount: (first.total + size - 1) ~/ size,
      total: first.total,
      filter: filter,
    );
  }

  Future<void> loadMore() async {
    final now = state.value;
    if (now == null || state.isLoading || now.isLoadingMore || !now.hasMore) return;
    LoadedTransactions stay({required bool isLoading, Object? failure}) => LoadedTransactions(
      rows: now.rows,
      page: now.page,
      pageCount: now.pageCount,
      total: now.total,
      filter: now.filter,
      isLoadingMore: isLoading,
      moreFailure: failure,
    );
    final waiting = stay(isLoading: true);
    state = AsyncData(waiting);
    // The list can start again from the first page in the meantime. Then this answer belongs to the old one.
    bool isCurrent() => ref.mounted && identical(state.value, waiting) && !state.isLoading;
    try {
      final next = await ref.read(moneyServiceProvider).transactions(page: now.page + 1, filter: now.filter);
      if (!isCurrent()) return;
      _pages = next.page;
      // Something added elsewhere moves rows to the next page, so one can come twice.
      final known = {for (final row in now.rows) row.id};
      state = AsyncData(
        LoadedTransactions(
          rows: [...now.rows, ...next.rows.where((row) => known.add(row.id))],
          page: next.page,
          pageCount: next.pageCount,
          total: next.total,
          filter: now.filter,
        ),
      );
    } on Exception catch (failure) {
      if (isCurrent()) state = AsyncData(stay(isLoading: false, failure: failure));
    }
  }
}

final transactionsProvider = AsyncNotifierProvider.autoDispose
    .family<TransactionsNotifier, LoadedTransactions, String?>(TransactionsNotifier.new);

/// The page of the bar at the bottom that is open.
enum HomeTab { today, transactions, accounts }

class HomeTabNotifier extends Notifier<HomeTab> {
  @override
  HomeTab build() {
    ref.watch(signedInProvider);
    return HomeTab.today;
  }

  void open(HomeTab tab) => state = tab;

  /// The list of transactions, narrowed down to what someone wants to see.
  void openTransactions(TransactionFilter filter) {
    ref.read(filterProvider.notifier).set(filter);
    state = HomeTab.transactions;
  }
}

final homeTabProvider = NotifierProvider.autoDispose(HomeTabNotifier.new);
