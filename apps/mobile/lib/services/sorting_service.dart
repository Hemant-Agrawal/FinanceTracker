import 'package:richebutler/api/api.dart';
import 'package:richebutler_api/api.dart';

/// How money is put in order: categories, tags and rules, and the phones that pass on bank messages.
class SortingService {
  const SortingService(this._api);

  final Api _api;

  Future<void> addCategory(String spaceId, CategoryInput input) =>
      _api.read(() => _api.spaces.addCategory(spaceId, input));

  /// Only what is given changes.
  Future<void> changeCategory(String spaceId, String id, CategoryChangeInput change) =>
      _api.call(() => _api.spaces.changeCategory(spaceId, id, change));

  Future<void> removeCategory(String spaceId, String id) => _api.call(() => _api.spaces.removeCategory(spaceId, id));

  /// With the name of another tag, the two become one.
  Future<void> renameTag(String id, String name) =>
      _api.call(() => _api.transactions.renameTag(id, TagInput(name: name)));

  Future<void> removeTag(String id) => _api.call(() => _api.transactions.removeTag(id));

  Future<List<Rule>> rules() => _api.read(_api.review.listRules);

  Future<void> addRule(RuleInput input) => _api.read(() => _api.review.addRule(input));

  Future<void> removeRule(String id) => _api.call(() => _api.review.removeRule(id));

  /// How many older transactions a rule would change. Changes none.
  Future<int> tryRule(String id) => _apply(id, isTrial: true);

  Future<int> applyRule(String id) => _apply(id, isTrial: false);

  Future<int> _apply(String id, {required bool isTrial}) async =>
      (await _api.read(() => _api.review.applyRule(id, TrialInput(trial: isTrial)))).count;

  Future<List<MessageKey>> phones() => _api.read(_api.review.listMessageKeys);

  /// The key is answered only this once.
  Future<NewMessageKey> addPhone(String name) =>
      _api.read(() => _api.review.addMessageKey(MessageKeyInput(name: name)));

  Future<void> removePhone(String id) => _api.call(() => _api.review.removeMessageKey(id));
}
