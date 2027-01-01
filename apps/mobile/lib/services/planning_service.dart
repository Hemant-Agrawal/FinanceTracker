import 'package:richebutler/api/api.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler_api/api.dart';

/// Reads and changes what is ahead: budgets, bills, the calendar and goals.
class PlanningService {
  const PlanningService(this._api);

  final Api _api;

  Future<List<Budget>> budgets(Day today) => _api.read(() => _api.planning.listBudgets(today));

  Future<List<UsualSpending>> usualSpending(String spaceId, Day today) =>
      _api.read(() => _api.planning.listUsualSpending(spaceId, today));

  Future<void> setBudget(BudgetInput budget) => _api.call(() => _api.planning.setBudget(budget));

  Future<void> removeBudget(String id) => _api.call(() => _api.planning.removeBudget(id));

  Future<List<Bill>> bills() => _api.read(_api.planning.listBills);

  Future<void> addBill(BillInput bill) => _api.call(() => _api.planning.addBill(bill));

  Future<void> updateBill(String id, BillInput bill) => _api.call(() => _api.planning.updateBill(id, bill));

  Future<void> removeBill(String id) => _api.call(() => _api.planning.removeBill(id));

  Future<void> restoreBill(String id) => _api.call(() => _api.planning.restoreBill(id));

  Future<List<BillMatch>> billMatches(String id) => _api.read(() => _api.planning.listBillMatches(id));

  Future<void> payBill(String id, PaymentInput payment) => _api.call(() => _api.planning.payBill(id, payment));

  Future<void> skipPayment(String id, Day dueDate) =>
      _api.call(() => _api.planning.skipPayment(id, DueDateInput(dueDate: dueDate)));

  Future<void> undoPayment(String id, Day dueDate) =>
      _api.call(() => _api.planning.undoPayment(id, DueDateInput(dueDate: dueDate)));

  /// The month of a day, or only its week.
  Future<CalendarMonth> calendar(Day day, {required bool isWeek, required bool countsEveryday}) => _api.read(
    () => _api.planning.getCalendar(
      day.substring(0, 7),
      Day.today(),
      everyday: countsEveryday,
      week: isWeek ? day : null,
    ),
  );

  Future<List<Milestone>> milestones(Day from, Day to) =>
      _api.read(() => _api.planning.listMilestones(from, to, Day.today()));

  Future<PurchaseCheck> checkPurchase(PurchaseInput purchase) => _api.read(() => _api.planning.checkPurchase(purchase));

  Future<List<Goal>> goals() => _api.read(() => _api.planning.listGoals(Day.today()));

  Future<void> addGoal(NewGoalInput goal) => _api.call(() => _api.planning.addGoal(goal));

  Future<void> updateGoal(String id, GoalInput goal) => _api.call(() => _api.planning.updateGoal(id, goal));

  Future<void> finishGoal(String id, {required bool isFinished}) =>
      _api.call(() => _api.planning.finishGoal(id, FinishedInput(finished: isFinished)));

  Future<void> removeGoal(String id) => _api.call(() => _api.planning.removeGoal(id));

  Future<List<GoalEntry>> goalEntries(String id) => _api.read(() => _api.planning.listGoalEntries(id));

  Future<void> addGoalEntry(String id, GoalEntryInput entry) => _api.call(() => _api.planning.addGoalEntry(id, entry));

  Future<void> removeGoalEntry(String id, String entryId) =>
      _api.call(() => _api.planning.removeGoalEntry(id, entryId));
}
