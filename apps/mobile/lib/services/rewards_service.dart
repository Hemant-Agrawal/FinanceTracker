import 'package:richebutler/api/api.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler_api/api.dart';

/// What someone wants to pay for, to find the card that gives most.
typedef BestCardQuery = ({String category, String text, int amount});

/// Reads and changes what cards give back, and what they cost.
class RewardsService {
  const RewardsService(this._api);

  final Api _api;

  /// Every credit card in rupees, also without rates.
  Future<List<RewardCard>> cards() => _api.read(() => _api.rewards.listRewards(Day.today()));

  /// The best first.
  Future<List<RewardOffer>> best(BestCardQuery query) => _api.read(
    () => _api.rewards.listBestCards(
      Day.today(),
      query.amount,
      category: query.category.isEmpty ? null : query.category,
      text: query.text.isEmpty ? null : query.text,
    ),
  );

  Future<void> savePlan(String id, RewardPlanInput plan) => _api.call(() => _api.rewards.saveRewardPlan(id, plan));

  Future<void> removePlan(String id) => _api.call(() => _api.rewards.removeRewardPlan(id));

  Future<CardOverview> overview(String id) => _api.read(() => _api.rewards.getCardOverview(id, Day.today()));

  Future<void> saveTerms(String id, CardTermsInput terms) => _api.call(() => _api.rewards.saveCardTerms(id, terms));

  Future<List<RewardCycle>> cycles(String id) => _api.read(() => _api.rewards.listRewardCycles(id, Day.today()));

  Future<List<RewardEntry>> entries(String id) => _api.read(() => _api.rewards.listRewardEntries(id));

  Future<void> addEntry(String id, RewardEntryInput entry) => _api.read(() => _api.rewards.addRewardEntry(id, entry));

  Future<void> removeEntry(String entryId) => _api.call(() => _api.rewards.removeRewardEntry(entryId));
}
