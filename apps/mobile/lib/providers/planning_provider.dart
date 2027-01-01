import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/planning_service.dart';
import 'package:richebutler/utils/day.dart';

final planningServiceProvider = Provider.autoDispose((ref) => PlanningService(ref.watch(signedInProvider).api));

final budgetsProvider = FutureProvider.autoDispose((ref) => ref.watch(planningServiceProvider).budgets(Day.today()));

/// What usually goes into each category of a space in a month.
final usualSpendingProvider = FutureProvider.autoDispose.family(
  (ref, String spaceId) => ref.watch(planningServiceProvider).usualSpending(spaceId, Day.today()),
);

final billsProvider = FutureProvider.autoDispose((ref) => ref.watch(planningServiceProvider).bills());

/// Transactions that look like the next payment of a bill.
final billMatchesProvider = FutureProvider.autoDispose.family(
  (ref, String billId) => ref.watch(planningServiceProvider).billMatches(billId),
);

/// The days that are asked for: the month or the week a day is in.
typedef CalendarQuery = ({Day day, bool isWeek, bool countsEveryday});

final calendarProvider = FutureProvider.autoDispose.family(
  (ref, CalendarQuery asked) => ref
      .watch(planningServiceProvider)
      .calendar(asked.day, isWeek: asked.isWeek, countsEveryday: asked.countsEveryday),
);

final milestonesProvider = FutureProvider.autoDispose.family(
  (ref, (Day, Day) days) => ref.watch(planningServiceProvider).milestones(days.$1, days.$2),
);

final goalsProvider = FutureProvider.autoDispose((ref) => ref.watch(planningServiceProvider).goals());

/// What was put aside by hand.
final goalEntriesProvider = FutureProvider.autoDispose.family(
  (ref, String goalId) => ref.watch(planningServiceProvider).goalEntries(goalId),
);
