import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/providers/vault_provider.dart';
import 'package:richebutler/services/shares.dart';
import 'package:richebutler/services/splitting_service.dart';
import 'package:richebutler_api/api.dart';

final splittingServiceProvider = Provider.autoDispose((ref) => SplittingService(ref.watch(signedInProvider).api));

final hasSplittingProvider = Provider.autoDispose(
  (ref) => ref.watch(signedInProvider).me.features['splitting'] ?? false,
);

final groupsProvider = FutureProvider.autoDispose((ref) => ref.watch(splittingServiceProvider).groups());

final friendsProvider = FutureProvider.autoDispose((ref) => ref.watch(splittingServiceProvider).friends());

final groupProvider = FutureProvider.autoDispose.family(
  (ref, String id) => ref.watch(splittingServiceProvider).group(id),
);

/// One page of what a group shared, the newest first. Pages start at 1.
final sharedEntriesProvider = FutureProvider.autoDispose.family(
  (ref, (String, int) page) => ref.watch(splittingServiceProvider).entries(page.$1, page.$2),
);

/// One page of what two people paid for each other, by the key of the friend.
final betweenProvider = FutureProvider.autoDispose.family(
  (ref, (String, int) page) => ref.watch(splittingServiceProvider).between(page.$1, page.$2),
);

final moneyMatchesProvider = FutureProvider.autoDispose.family(
  (ref, String entryId) => ref.watch(splittingServiceProvider).matches(entryId),
);

/// Everyone who can be tapped: people known from families and groups, once each.
final knownPeopleProvider = Provider.autoDispose<List<SplitFriend>>((ref) {
  final known = [
    for (final contact in ref.watch(contactsProvider).value ?? const <Contact>[])
      SplitFriend(key: contact.id, name: contact.name, userId: contact.id),
  ];
  // Friends without a login are only a name. Someone with a login who left everything cannot be asked any more.
  for (final friend in ref.watch(friendsProvider).value ?? const <Friend>[]) {
    // Someone who was invited by name but has not joined yet is there already as a contact.
    final isKnown = known.any((person) => person.name.toLowerCase() == friend.name.toLowerCase());
    if (friend.userId == null && !isKnown) known.add(SplitFriend(key: friend.key, name: friend.name));
  }
  return known;
});

/// The people who share, whoever is signed in first. Empty while nobody is chosen or a group is still loading.
List<Sharer> sharersOf(WidgetRef ref, Company company) {
  final groupId = company.groupId;
  if (groupId == null) {
    return [
      if (company.friends.isNotEmpty) (key: me, name: ref.watch(signedInProvider).me.name),
      for (final friend in company.friends) (key: friend.key, name: friend.name),
    ];
  }
  final group = ref.watch(groupProvider(groupId)).value;
  if (group == null) return const [];
  final sharers = [
    for (final person in group.people)
      // Someone who left is not part of new expenses.
      if (person.isMember || person.userId == null) (key: person.id == group.me ? me : person.id, name: person.name),
  ];
  return [...sharers.where((person) => person.key == me), ...sharers.where((person) => person.key != me)];
}
