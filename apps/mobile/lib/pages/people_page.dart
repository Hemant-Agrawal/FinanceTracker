import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/people_forms.dart';
import 'package:richebutler/pages/split_friend_page.dart';
import 'package:richebutler/pages/split_group_page.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/people_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/providers/splitting_provider.dart';
import 'package:richebutler/providers/vault_provider.dart';
import 'package:richebutler/services/people_service.dart';
import 'package:richebutler/services/transaction_filter.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/avatar.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/person_row.dart';
import 'package:richebutler/widgets/role_choice.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler/widgets/split_parts.dart';
import 'package:richebutler/widgets/waiting_cards.dart';
import 'package:richebutler_api/api.dart'
    show ConnectionRequest, Contact, Friend, GroupKind, Member, Space, SpaceKind, SpaceRole, SplitGroup;

/// Family spaces and who is in them, and everyone else someone is connected with.
class PeoplePage extends ConsumerWidget {
  const PeoplePage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final me = ref.watch(signedInProvider).me;
    final families = [
      for (final space in me.spaces)
        if (space.kind == SpaceKind.family) space,
    ];
    final hasSplitting = ref.watch(hasSplittingProvider);
    final lists = [
      invitationsProvider,
      requestsProvider,
      contactsProvider,
      if (hasSplitting) ...[groupsProvider, friendsProvider],
    ];
    final error = lists.map((provider) => ref.watch(provider).error).nonNulls.firstOrNull;
    return SectionPage(
      title: texts.familyAndFriends,
      subtitle: texts.familyAndFriendsText,
      error: error,
      onRefresh: () async {
        await ref.read(sessionProvider.notifier).refresh();
        ref.invalidate(membersProvider);
        await Future.wait([
          ref.refresh(invitationsProvider.future),
          ref.refresh(requestsProvider.future),
          ref.refresh(contactsProvider.future),
          if (hasSplitting) ...[ref.refresh(groupsProvider.future), ref.refresh(friendsProvider.future)],
        ]);
      },
      children: [
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            if (me.features['family_spaces'] ?? false)
              FilledButton.icon(
                onPressed: () => openForm<void>(context, const FamilyForm()),
                icon: const Icon(LucideIcons.housePlus, size: 16),
                label: Text(texts.newFamilySpace),
              ),
            OutlinedButton.icon(
              onPressed: () => openForm<void>(context, const ConnectForm()),
              icon: const Icon(LucideIcons.userPlus, size: 16),
              label: Text(texts.connect),
            ),
            OutlinedButton.icon(
              onPressed: () => openForm<void>(context, const JoinForm()),
              icon: const Icon(LucideIcons.link2, size: 16),
              label: Text(texts.joinWithLink),
            ),
          ],
        ),
        ...invitationCards(ref),
        if (ref.watch(requestsProvider).value case final requests? when requests.isNotEmpty) _Requests(requests),
        for (final space in families) _Family(space, key: ValueKey(space.id)),
        if (families.isEmpty)
          Panel(
            child: Message(icon: LucideIcons.users, title: texts.noFamily, text: texts.noFamilyText),
          ),
        if (hasSplitting) ...[
          if (ref.watch(groupsProvider).value?.where((group) => group.kind == GroupKind.group) case final groups?
              when groups.isNotEmpty)
            Section(title: texts.groups, children: [for (final group in groups) _Group(group)]),
          if (ref.watch(friendsProvider).value case final friends? when friends.isNotEmpty)
            Section(title: texts.friends, children: [for (final friend in friends) _FriendRow(friend)]),
        ],
        if (ref.watch(contactsProvider).value?.where((contact) => contact.connected).toList() case final contacts?
            when contacts.isNotEmpty)
          _Connected(contacts),
      ],
    );
  }
}

/// People who want to connect, and whom this person asked.
class _Requests extends ConsumerStatefulWidget {
  const _Requests(this.requests);

  final List<ConnectionRequest> requests;

  @override
  ConsumerState<_Requests> createState() => _RequestsState();
}

class _RequestsState extends ConsumerState<_Requests> with Sending {
  void _send(Future<void> Function(PeopleService service) change) =>
      send(() => ref.read(changesProvider).people(change));

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return Section(
      title: texts.requests,
      children: [
        if (failure != null) _FailureRow(failure),
        for (final ConnectionRequest(:id, :isMine, :name, :email) in widget.requests)
          PersonRow(
            name: name ?? email,
            about: isMine ? texts.youAsked : texts.wantsToConnect(email),
            actions: [
              if (isMine)
                OutlinedButton(
                  onPressed: isBusy ? null : () => _send((service) => service.takeBack(id)),
                  child: Text(texts.takeBack),
                )
              else ...[
                OutlinedButton(
                  onPressed: isBusy ? null : () => _send((service) => service.answerRequest(id, accept: false)),
                  child: Text(texts.noAnswer),
                ),
                FilledButton(
                  onPressed: isBusy ? null : () => _send((service) => service.answerRequest(id, accept: true)),
                  child: Text(texts.connect),
                ),
              ],
            ],
          ),
      ],
    );
  }
}

class _Connected extends ConsumerStatefulWidget {
  const _Connected(this.contacts);

  final List<Contact> contacts;

  @override
  ConsumerState<_Connected> createState() => _ConnectedState();
}

class _ConnectedState extends ConsumerState<_Connected> with Sending {
  Future<void> _disconnect(Texts texts, Contact contact) async {
    final isSure = await confirm(context, title: texts.disconnectAsk(contact.name), action: texts.disconnect);
    if (!isSure || !mounted) return;
    await send(() => ref.read(changesProvider).people((service) => service.disconnect(contact.id)));
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return Section(
      title: texts.connected,
      children: [
        if (failure != null) _FailureRow(failure),
        for (final contact in widget.contacts)
          PersonRow(
            name: contact.name,
            about: contact.email,
            actions: [
              OutlinedButton(
                onPressed: isBusy ? null : () => _disconnect(texts, contact),
                child: Text(texts.disconnect, semanticsLabel: texts.disconnectFrom(contact.name)),
              ),
            ],
          ),
      ],
    );
  }
}

/// A family space with everyone in it, and what each of them may do.
class _Family extends ConsumerStatefulWidget {
  const _Family(this.space, {super.key});

  final Space space;

  @override
  ConsumerState<_Family> createState() => _FamilyState();
}

class _FamilyState extends ConsumerState<_Family> with Sending {
  Space get _space => widget.space;

  Future<void> _setRole(Texts texts, Member member) async {
    final role = await chooseRole(context, title: texts.whatCanDo(member.name), chosen: member.role);
    if (role == null || role == member.role || !mounted) return;
    await send(() => ref.read(changesProvider).people((service) => service.setRole(_space.id, member.userId, role)));
  }

  Future<void> _remove(Texts texts, Member member, {required bool isMe}) async {
    final isSure = await confirm(
      context,
      title: isMe ? texts.leaveFamilyAsk(_space.name) : texts.removeFromAsk(member.name, _space.name),
      action: isMe ? texts.leave : texts.remove,
    );
    if (!isSure || !mounted) return;
    await send(() => ref.read(changesProvider).people((service) => service.removeMember(_space.id, member.userId)));
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final myId = ref.watch(signedInProvider).me.id;
    final provider = membersProvider(_space.id);
    final members = ref.watch(provider);
    final isOwner = _space.role == SpaceRole.owner;
    return Section(
      title: _space.name,
      action: isOwner
          ? TextButton.icon(
              onPressed: () => openPage(context, InvitePage(_space)),
              icon: const Icon(LucideIcons.userPlus, size: 16),
              label: Text(texts.invite),
            )
          : null,
      children: [
        if (failure != null) _FailureRow(failure),
        for (final member in members.value ?? const <Member>[])
          _member(texts, member, isOwner: isOwner, isMe: member.userId == myId),
        if (!members.hasValue)
          members.hasError
              ? Problem(text: failureText(texts, members.error!), onRetry: () => ref.invalidate(provider))
              : const Skeleton(height: 72),
        Align(
          alignment: AlignmentDirectional.centerStart,
          child: TextButton(
            onPressed: () {
              ref.read(homeTabProvider.notifier).openTransactions(TransactionFilter(spaceId: _space.id));
              Navigator.of(context).popUntil((route) => route.isFirst);
            },
            child: Text(texts.transactions),
          ),
        ),
      ],
    );
  }

  Widget _member(Texts texts, Member member, {required bool isOwner, required bool isMe}) {
    final role = roleLook(texts, member.role).label;
    return PersonRow(
      name: member.name,
      title: isMe ? '${member.name}${texts.youMark}' : null,
      about: isOwner ? member.email : '${member.email}\n$role',
      actions: [
        if (isOwner)
          OutlinedButton.icon(
            onPressed: isBusy ? null : () => _setRole(texts, member),
            iconAlignment: IconAlignment.end,
            icon: const Icon(LucideIcons.chevronDown, size: 14),
            label: Text(role, semanticsLabel: '${member.name}: $role'),
          ),
        if (isOwner || isMe)
          OutlinedButton(
            onPressed: isBusy ? null : () => _remove(texts, member, isMe: isMe),
            child: isMe ? Text(texts.leave) : Text(texts.remove, semanticsLabel: texts.removeName(member.name)),
          ),
      ],
    );
  }
}

class _Group extends StatelessWidget {
  const _Group(this.group);

  final SplitGroup group;

  @override
  Widget build(BuildContext context) => _Link(
    picture: GroupTile(group.name),
    name: group.name,
    end: Standing(balance: group.balance, owed: Texts.of(context).youAreOwed),
    onTap: () => openPage(context, SplitGroupPage(group.id, name: group.name)),
  );
}

class _FriendRow extends StatelessWidget {
  const _FriendRow(this.friend);

  final Friend friend;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return _Link(
      picture: Avatar(friend.name),
      name: friend.name,
      about: friend.userId == null ? texts.noLoginNeeded : texts.hasLogin,
      onTap: () => openPage(context, SplitFriendPage(friend.key, name: friend.name)),
    );
  }
}

class _Link extends StatelessWidget {
  const _Link({required this.picture, required this.name, required this.onTap, this.about, this.end});

  final Widget picture;
  final String name;
  final String? about;
  final Widget? end;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => InkWell(
    onTap: onTap,
    child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 10),
      child: Row(
        spacing: 12,
        children: [
          picture,
          Expanded(
            child: WithEnd(
              end: end ?? const SizedBox.shrink(),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(name, style: context.styles.titleSmall),
                  if (about != null) Text(about!, style: context.styles.bodySmall),
                ],
              ),
            ),
          ),
        ],
      ),
    ),
  );
}

class _FailureRow extends StatelessWidget {
  const _FailureRow(this.failure);

  final Object? failure;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(horizontal: Sizes.side),
    child: FailureLine(failure),
  );
}
