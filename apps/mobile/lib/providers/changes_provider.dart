import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/planning_provider.dart';
import 'package:richebutler/providers/wealth_provider.dart';
import 'package:richebutler/services/money_service.dart';
import 'package:richebutler/services/planning_service.dart';

/// Changes something on the server, then has everything that could show it asked for again. One payment moves
/// balances, budgets, bills, goals and net worth, so there is one list for all of them. What no page shows is not
/// asked for.
class Changes {
  const Changes(this._ref);

  final Ref _ref;

  Future<void> money(Future<void> Function(MoneyService service) change) =>
      _run(change(_ref.read(moneyServiceProvider)));

  Future<void> planning(Future<void> Function(PlanningService service) change) =>
      _run(change(_ref.read(planningServiceProvider)));

  Future<void> _run(Future<void> change) async {
    await change;
    for (final provider in [
      todayProvider,
      accountsProvider,
      transactionsProvider,
      tagsProvider,
      budgetsProvider,
      usualSpendingProvider,
      billsProvider,
      billMatchesProvider,
      calendarProvider,
      milestonesProvider,
      goalsProvider,
      goalEntriesProvider,
      netWorthProvider,
      worthHistoryProvider,
    ]) {
      _ref.invalidate(provider);
    }
  }
}

final changesProvider = Provider(Changes.new);
