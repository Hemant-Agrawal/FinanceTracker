import 'package:richebutler/api/api.dart';
import 'package:richebutler_api/api.dart';

/// What came in by itself and waits for a look.
class ReviewService {
  const ReviewService(this._api);

  final Api _api;

  /// How many are shown at once. The next ones come when these are done.
  static const shown = 50;

  Future<int> count() async => (await _api.read(_api.review.countReview)).count;

  Future<TransactionPage> transactions() =>
      _api.read(() => _api.transactions.listTransactions(review: true, pageSize: shown));

  /// With [always], later ones with this text go into the same category by themselves.
  Future<void> confirm(String id, {String? category, String? always}) =>
      _api.call(() => _api.review.confirmReview(id, ReviewInput(category: category, always: always)));

  Future<void> confirmAll() => _api.call(() => _api.review.confirmAll(SpaceQuery(space: 'all')));

  Future<List<WaitingMessage>> messages() => _api.read(_api.review.listWaitingMessages);

  Future<void> place(String id, String accountId) =>
      _api.call(() => _api.review.placeMessage(id, PlaceInput(accountId: accountId)));

  Future<void> ignore(String id) => _api.call(() => _api.review.ignoreMessage(id));
}
