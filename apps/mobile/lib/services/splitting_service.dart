import 'package:richebutler/api/api.dart';
import 'package:richebutler/api/request_failure.dart';
import 'package:richebutler/services/shares.dart';
import 'package:richebutler_api/api.dart';

/// Someone who can be tapped to split with. Without a login they are only a name.
class SplitFriend {
  const SplitFriend({required this.key, required this.name, this.userId});

  final String key;
  final String name;
  final String? userId;

  bool isSame(SplitPerson person) =>
      userId == null ? person.name.trim().toLowerCase() == name.trim().toLowerCase() : person.userId == userId;
}

/// Who shares an expense: a group that is there, or any friends.
class Company {
  const Company({this.groupId, this.friends = const []});

  final String? groupId;
  final List<SplitFriend> friends;
}

/// An expense to split. Its people are named as in [Company], and "me" is whoever is signed in.
class NewSplit {
  const NewSplit({
    required this.company,
    required this.day,
    required this.description,
    required this.amount,
    required this.category,
    required this.paidBy,
    required this.split,
    this.accountId,
    this.transactionId,
  });

  final Company company;
  final String day;
  final String description;
  final int amount;
  final String category;
  final String paidBy;
  final SplitInput split;
  final String? accountId;

  /// The expense that is there already, and only becomes a shared one.
  final String? transactionId;
}

const sharedPerPage = 25;

/// Reads and changes what is split with others.
class SplittingService {
  const SplittingService(this._api);

  final Api _api;

  Future<List<SplitGroup>> groups() => _api.read(_api.splitting.listGroups);

  Future<List<Friend>> friends() => _api.read(_api.splitting.listFriends);

  Future<SplitGroupDetail> group(String id) => _api.read(() => _api.splitting.getGroup(id));

  Future<SharedEntryPage> entries(String groupId, int page) =>
      _api.read(() => _api.splitting.listSharedEntries(groupId, page: page, pageSize: sharedPerPage));

  /// What one of the two paid for the other, over all groups.
  Future<FriendEntryPage> between(String friend, int page) =>
      _api.read(() => _api.splitting.listBetween(friend, page: page, pageSize: sharedPerPage));

  Future<String> addGroup(String name, List<SplitFriend> friends) async {
    final added = await _api.read(
      () => _api.splitting.addGroup(GroupInput(name: name, people: _names(friends), contactIds: _contacts(friends))),
    );
    return added.id;
  }

  Future<void> deleteGroup(String id) => _api.call(() => _api.splitting.deleteGroup(id));

  Future<void> addPerson(String groupId, String name) =>
      _api.read(() => _api.splitting.addGroupPerson(groupId, NameInput(name: name)));

  Future<void> removePerson(String groupId, String personId) =>
      _api.call(() => _api.splitting.removeGroupPerson(groupId, personId));

  /// Takes someone with a login out. Also how someone leaves.
  Future<void> removeMember(String groupId, String userId) =>
      _api.call(() => _api.spaces.removeMember(groupId, userId));

  /// Someone who is known here gets it in the app.
  Future<void> ask(String groupId, {required SpaceRole role, required String personId, required String userId}) =>
      _api.call(
        () => _api.spaces.inviteContact(
          ContactInviteInput(spaceId: groupId, role: role, personId: personId, userId: userId),
        ),
      );

  /// For anyone else there is a link to send.
  Future<CreatedLink> link(String groupId, {required SpaceRole role, required String personId}) => _api.read(
    () => _api.spaces.addInvite(
      InviteInput(
        target: InviteTarget(spaceId: groupId, role: role, personId: personId),
      ),
    ),
  );

  /// Adds an expense. Friends who share nothing yet get a group of their own.
  Future<void> splitNow(NewSplit split) async {
    final friends = split.company.friends;
    final groupId =
        split.company.groupId ??
        (await _api.read(
          () => _api.splitting.findGroupWith(CompanyInput(people: _names(friends), contactIds: _contacts(friends))),
        )).id;
    final detail = await group(groupId);
    String idOf(String key) {
      if (key == me) return detail.me ?? (throw const RequestFailure(FailureKind.notUnderstood));
      if (split.company.groupId != null) return key;
      final friend = friends.firstWhere((friend) => friend.key == key);
      return detail.people.where(friend.isSame).firstOrNull?.id ??
          (throw const RequestFailure(FailureKind.notUnderstood));
    }

    await addEntry(
      groupId,
      SharedEntryInput(
        date: split.day,
        description: split.description,
        amount: split.amount,
        category: split.category,
        paidById: idOf(split.paidBy),
        split: SplitInput(
          type: split.split.type,
          personIds: [for (final key in split.split.personIds) idOf(key)],
          parts: [
            for (final part in split.split.parts) SplitPartInput(personId: idOf(part.personId), value: part.value),
          ],
        ),
        accountId: split.accountId,
        transactionId: split.transactionId,
      ),
    );
  }

  Future<void> addEntry(String groupId, SharedEntryInput entry) =>
      _api.read(() => _api.splitting.addSharedEntry(groupId, entry));

  Future<void> updateEntry(String id, SharedEntryInput entry) =>
      _api.call(() => _api.splitting.updateSharedEntry(id, entry));

  Future<void> deleteEntry(String id) => _api.call(() => _api.splitting.deleteSharedEntry(id));

  Future<void> restoreEntry(String id) => _api.call(() => _api.splitting.restoreSharedEntry(id));

  /// Payments of the own accounts that could be the one of a shared entry.
  Future<List<MoneyMatch>> matches(String entryId) => _api.read(() => _api.splitting.listMoneyMatches(entryId));

  /// Says where the own money of an entry was: a payment that is there, an account, or neither.
  Future<void> recordMoney(String entryId, {String? transactionId, String? accountId}) => _api.call(
    () => _api.splitting.recordOwnMoney(entryId, OwnMoneyInput(transactionId: transactionId, accountId: accountId)),
  );

  Future<void> forgetMoney(String entryId) => _api.call(() => _api.splitting.forgetOwnMoney(entryId));

  /// Makes an own expense one of the family, and back.
  Future<void> shareWithFamily(String transactionId, String familyId) =>
      _api.call(() => _api.transactions.shareWithFamily(transactionId, FamilyInput(familyId: familyId)));

  Future<void> takeBack(String transactionId) => _api.call(() => _api.transactions.takeBackFromFamily(transactionId));

  static List<String> _names(List<SplitFriend> friends) => [
    for (final friend in friends)
      if (friend.userId == null) friend.name,
  ];

  static List<String> _contacts(List<SplitFriend> friends) => [for (final friend in friends) ?friend.userId];
}
