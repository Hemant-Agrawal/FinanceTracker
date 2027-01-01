import 'package:richebutler/api/api.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler_api/api.dart';

/// Reads and changes budgets.
class PlanningService {
  const PlanningService(this._api);

  final Api _api;

  Future<List<Budget>> budgets(Day today) => _api.read(() => _api.planning.listBudgets(today));

  Future<List<UsualSpending>> usualSpending(String spaceId, Day today) =>
      _api.read(() => _api.planning.listUsualSpending(spaceId, today));

  Future<void> setBudget(BudgetInput budget) => _api.call(() => _api.planning.setBudget(budget));

  Future<void> removeBudget(String id) => _api.call(() => _api.planning.removeBudget(id));
}
