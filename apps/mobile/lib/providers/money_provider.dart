import 'dart:math';

import 'package:flutter/foundation.dart' show immutable;
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/money_service.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler_api/api.dart';

final moneyServiceProvider = Provider.autoDispose((ref) => MoneyService(ref.watch(signedInProvider).api));

final todayProvider = FutureProvider.autoDispose((ref) => ref.watch(moneyServiceProvider).today(Day.today()));

final accountsProvider = FutureProvider.autoDispose((ref) => ref.watch(moneyServiceProvider).accounts());

/// What a new transaction in a space can be put under.
final categoriesProvider = FutureProvider.autoDispose.family(
  (ref, String spaceId) => ref.watch(moneyServiceProvider).categories(spaceId),
);

/// The picture of each category that has one of its own, by space and name. A list also works without them.
final categoryPicturesProvider = FutureProvider.autoDispose((ref) async {
  final session = ref.watch(signedInProvider);
  final service = ref.watch(moneyServiceProvider);
  // Groups for splitting have no categories.
  final spaces = session.me.spaces.where((space) => space.kind != SpaceKind.group);
  final lists = await Future.wait([for (final space in spaces) service.categoryDetails(space.id)]);
  return {
    for (final (index, space) in spaces.indexed)
      for (final category in lists[index]) (space.id, category.name): (category.icon, category.standardName),
  };
});

/// The part of the list that was loaded so far.
@immutable
class LoadedTransactions {
  const LoadedTransactions({
    required this.rows,
    required this.page,
    required this.pageCount,
    this.isLoadingMore = false,
    this.moreFailure,
  });

  final List<Transaction> rows;
  final int page;
  final int pageCount;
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
  static const _mostPages = 500 ~/ MoneyService.pageSize;

  @override
  Future<LoadedTransactions> build() async {
    const size = MoneyService.pageSize;
    final service = ref.watch(moneyServiceProvider);
    final pages = min(_pages, _mostPages);
    final first = await service.transactions(page: 1, accountId: accountId, pageSize: pages * size);
    _pages = pages;
    return LoadedTransactions(rows: first.rows, page: pages, pageCount: (first.total + size - 1) ~/ size);
  }

  Future<void> loadMore() async {
    final now = state.value;
    if (now == null || state.isLoading || now.isLoadingMore || !now.hasMore) return;
    LoadedTransactions stay({required bool isLoading, Object? failure}) => LoadedTransactions(
      rows: now.rows,
      page: now.page,
      pageCount: now.pageCount,
      isLoadingMore: isLoading,
      moreFailure: failure,
    );
    final waiting = stay(isLoading: true);
    state = AsyncData(waiting);
    // The list can start again from the first page in the meantime. Then this answer belongs to the old one.
    bool isCurrent() => ref.mounted && identical(state.value, waiting) && !state.isLoading;
    try {
      final next = await ref.read(moneyServiceProvider).transactions(page: now.page + 1, accountId: accountId);
      if (!isCurrent()) return;
      _pages = next.page;
      // Something added elsewhere moves rows to the next page, so one can come twice.
      final known = {for (final row in now.rows) row.id};
      state = AsyncData(
        LoadedTransactions(
          rows: [...now.rows, ...next.rows.where((row) => known.add(row.id))],
          page: next.page,
          pageCount: next.pageCount,
        ),
      );
    } on Exception catch (failure) {
      if (isCurrent()) state = AsyncData(stay(isLoading: false, failure: failure));
    }
  }
}

final transactionsProvider = AsyncNotifierProvider.autoDispose
    .family<TransactionsNotifier, LoadedTransactions, String?>(TransactionsNotifier.new);

/// Changes money, then has everything that shows it asked for again.
class MoneyChanges {
  const MoneyChanges(this._ref);

  final Ref _ref;

  Future<void> add(NewTransactionInput entry) => _change((service) => service.add(entry));

  Future<void> update(String id, TransactionInput entry) => _change((service) => service.update(id, entry));

  Future<void> delete(String id) => _change((service) => service.delete(id));

  Future<void> _change(Future<void> Function(MoneyService service) change) async {
    await change(_ref.read(moneyServiceProvider));
    _ref
      ..invalidate(todayProvider)
      ..invalidate(accountsProvider)
      ..invalidate(transactionsProvider);
  }
}

final moneyChangesProvider = Provider(MoneyChanges.new);
