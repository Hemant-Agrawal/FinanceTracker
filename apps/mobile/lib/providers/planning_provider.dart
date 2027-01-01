import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/planning_service.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler_api/api.dart';

final planningServiceProvider = Provider.autoDispose((ref) => PlanningService(ref.watch(signedInProvider).api));

final budgetsProvider = FutureProvider.autoDispose((ref) => ref.watch(planningServiceProvider).budgets(Day.today()));

/// What usually goes into each category of a space in a month.
final usualSpendingProvider = FutureProvider.autoDispose.family(
  (ref, String spaceId) => ref.watch(planningServiceProvider).usualSpending(spaceId, Day.today()),
);

/// Changes budgets, then has them asked for again.
class BudgetChanges {
  const BudgetChanges(this._ref);

  final Ref _ref;

  Future<void> set(BudgetInput budget) => _change((service) => service.setBudget(budget));

  Future<void> remove(String id) => _change((service) => service.removeBudget(id));

  Future<void> _change(Future<void> Function(PlanningService service) change) async {
    await change(_ref.read(planningServiceProvider));
    _ref.invalidate(budgetsProvider);
  }
}

final budgetChangesProvider = Provider(BudgetChanges.new);
