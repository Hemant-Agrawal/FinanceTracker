import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:richebutler/providers/planning_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/services/rewards_service.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler_api/api.dart';

final rewardsServiceProvider = Provider.autoDispose((ref) => RewardsService(ref.watch(signedInProvider).api));

final hasRewardsProvider = Provider.autoDispose((ref) => ref.watch(signedInProvider).me.features['rewards'] ?? false);

/// Every credit card in rupees, with its rates when there are any. Nothing where rewards are turned off.
final rewardsProvider = FutureProvider.autoDispose<List<RewardCard>>(
  (ref) async => ref.watch(hasRewardsProvider) ? ref.watch(rewardsServiceProvider).cards() : const [],
);

final bestCardsProvider = FutureProvider.autoDispose.family(
  (ref, BestCardQuery query) => ref.watch(rewardsServiceProvider).best(query),
);

final cardOverviewProvider = FutureProvider.autoDispose.family(
  (ref, String accountId) => ref.watch(rewardsServiceProvider).overview(accountId),
);

final rewardCyclesProvider = FutureProvider.autoDispose.family(
  (ref, String accountId) => ref.watch(rewardsServiceProvider).cycles(accountId),
);

final rewardEntriesProvider = FutureProvider.autoDispose.family(
  (ref, String accountId) => ref.watch(rewardsServiceProvider).entries(accountId),
);

/// The next payment of each credit card, from the bills that pay them off.
final cardDuesProvider = Provider.autoDispose<Map<String, Day>>((ref) {
  if (!(ref.watch(signedInProvider).me.features['bills'] ?? false)) return const {};
  final dues = <String, Day>{};
  for (final bill in ref.watch(billsProvider).value ?? const <Bill>[]) {
    final next = bill.nextDue;
    if (bill.kind != BillKind.card || next == null) continue;
    final known = dues[bill.targetId];
    if (known == null || next.compareTo(known) < 0) dues[bill.targetId] = Day(next);
  }
  return dues;
});
