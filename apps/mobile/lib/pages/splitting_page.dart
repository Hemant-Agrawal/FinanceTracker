import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/split_form.dart';
import 'package:richebutler/pages/split_friend_page.dart';
import 'package:richebutler/pages/split_group_page.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/splitting_provider.dart';
import 'package:richebutler/services/splitting_service.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/avatar.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler/widgets/split_parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show Friend, GroupKind, SplitGroup;

/// What is open with others, in groups and by friend.
class SplittingPage extends ConsumerStatefulWidget {
  const SplittingPage({super.key});

  @override
  ConsumerState<SplittingPage> createState() => _SplittingPageState();
}

class _SplittingPageState extends ConsumerState<SplittingPage> {
  bool _showsFriends = false;

  void _split() => openForm<void>(context, const SplitForm());

  Future<void> _addGroup() async {
    final group = await openForm<({String id, String name})>(context, const GroupForm());
    if (group != null && mounted) await openPage(context, SplitGroupPage(group.id, name: group.name));
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final groups = ref.watch(groupsProvider);
    final friends = ref.watch(friendsProvider);
    final error = groups.error ?? friends.error;
    final (allGroups, allFriends) = (groups.value, friends.value);
    return SectionPage(
      title: texts.splitting,
      error: allGroups != null && allFriends != null ? error : null,
      onRefresh: () => Future.wait([ref.refresh(groupsProvider.future), ref.refresh(friendsProvider.future)]),
      action: IconButton(tooltip: texts.splitExpense, icon: const Icon(LucideIcons.plus, size: 22), onPressed: _split),
      children: [
        if (allGroups != null && allFriends != null) ...[
          _Overall(friends: allFriends, onSplit: _split, onAddGroup: _addGroup),
          if (allFriends.any((friend) => friend.balance != 0))
            Section(
              title: texts.whoOwesWhat,
              children: [
                BalanceBars(
                  gets: texts.owesYou,
                  pays: texts.youOwe,
                  items: [
                    for (final friend in allFriends)
                      if (friend.balance != 0) (name: friend.name, face: friend.name, value: friend.balance),
                  ],
                ),
              ],
            ),
          ChoicePills<bool>(
            options: [(false, texts.groups), (true, texts.friends)],
            chosen: _showsFriends,
            onChosen: (showsFriends) => setState(() => _showsFriends = showsFriends),
          ),
          if (_showsFriends)
            _list([for (final friend in allFriends) _FriendRow(friend)]) ??
                Panel(
                  child: Message(icon: LucideIcons.users, title: texts.noFriends, text: texts.noFriendsText),
                )
          else
            _list([for (final group in allGroups) _GroupRow(group, friends: allFriends)]) ??
                Panel(
                  child: Message(icon: LucideIcons.split, title: texts.nothingToSplit, text: texts.nothingToSplitText),
                ),
        ] else if (error != null)
          Problem(
            text: failureText(texts, error),
            onRetry: () => ref
              ..invalidate(groupsProvider)
              ..invalidate(friendsProvider),
          )
        else
          const Skeleton(height: 320),
      ],
    );
  }

  Widget? _list(List<Widget> rows) => rows.isEmpty
      ? null
      : Panel(
          padding: EdgeInsets.zero,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              for (final (index, row) in rows.indexed) ...[if (index > 0) const Divider(), row],
            ],
          ),
        );
}

class _Overall extends StatelessWidget {
  const _Overall({required this.friends, required this.onSplit, required this.onAddGroup});

  final List<Friend> friends;
  final VoidCallback onSplit;
  final VoidCallback onAddGroup;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final colors = context.colors;
    var (owed, owe) = (0, 0);
    for (final friend in friends) {
      friend.balance > 0 ? owed += friend.balance : owe += friend.balance;
    }
    final net = owed + owe;
    Widget side(String label, int value, Color color) => Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: context.styles.bodySmall),
        Amount(value, style: context.styles.titleSmall!.copyWith(color: color)),
      ],
    );
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            net == 0
                ? texts.overall
                : net > 0
                ? texts.overallOwed
                : texts.overallOwe,
            style: context.styles.bodyMedium!.copyWith(color: colors.muted),
          ),
          if (net == 0)
            Text(owed > 0 ? texts.even : texts.allSettled, style: context.styles.headlineMedium)
          else
            HeroAmount(net.abs(), color: net > 0 ? colors.gain : colors.loss),
          const SizedBox(height: 12),
          // Below each other when they have no room side by side.
          Wrap(
            spacing: 32,
            runSpacing: 8,
            children: [side(texts.owedToYou, owed, colors.gain), side(texts.youOwe, -owe, colors.loss)],
          ),
          const SizedBox(height: 14),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              FilledButton.icon(
                onPressed: onSplit,
                icon: const Icon(LucideIcons.plus, size: 16),
                label: Text(texts.splitExpense),
              ),
              OutlinedButton.icon(
                onPressed: onAddGroup,
                icon: const Icon(LucideIcons.users, size: 16),
                label: Text(texts.newGroup),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

/// A group or friend in the list, with what is open at the end.
class _Row extends StatelessWidget {
  const _Row({required this.picture, required this.name, required this.about, required this.end, required this.onTap});

  final Widget picture;
  final String name;
  final List<Widget> about;
  final Widget end;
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
              end: end,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(name, style: context.styles.titleSmall),
                  ...about,
                ],
              ),
            ),
          ),
        ],
      ),
    ),
  );
}

class _GroupRow extends StatelessWidget {
  const _GroupRow(this.group, {required this.friends});

  final SplitGroup group;
  final List<Friend> friends;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final small = context.styles.bodySmall;
    final people = '${group.people} ${group.people == 1 ? texts.personWord : texts.peopleWord}';
    return _Row(
      picture: GroupTile(group.name),
      name: group.name,
      about: [
        Text('${group.kind == GroupKind.family ? texts.familyStart : ''}$people', style: small),
        for (final friend in friends)
          for (final open in friend.groups)
            if (open.id == group.id && open.balance != 0)
              AmountText(
                (show) => open.balance > 0
                    ? texts.owesYouAmount(friend.name, show(open.balance))
                    : texts.youOweAmount(friend.name, show(-open.balance)),
                style: small,
              ),
      ],
      end: Standing(balance: group.balance, owed: texts.youAreOwed),
      onTap: () => openPage(context, SplitGroupPage(group.id, name: group.name)),
    );
  }
}

class _FriendRow extends StatelessWidget {
  const _FriendRow(this.friend);

  final Friend friend;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final small = context.styles.bodySmall;
    final open = [
      for (final group in friend.groups)
        if (group.balance != 0) group,
    ];
    return _Row(
      picture: Avatar(friend.name),
      name: friend.name,
      about: [
        Text(friend.groups.map((group) => group.name).join(', '), style: small),
        if (open.length > 1)
          for (final group in open)
            AmountText(
              (show) =>
                  texts.openIn(group.balance > 0 ? texts.owesYou : texts.youOwe, show(group.balance.abs()), group.name),
              style: small,
            ),
      ],
      end: Standing(balance: friend.balance, owed: texts.owesYou, nothing: open.isEmpty ? null : texts.even),
      onTap: () => openPage(context, SplitFriendPage(friend.key, name: friend.name)),
    );
  }
}

/// A new group. Answers with the group when it is there.
class GroupForm extends ConsumerStatefulWidget {
  const GroupForm({super.key});

  @override
  ConsumerState<GroupForm> createState() => _GroupFormState();
}

class _GroupFormState extends ConsumerState<GroupForm> with Sending {
  final _name = TextEditingController();
  List<SplitFriend> _friends = const [];

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  Future<void> _save(Texts texts) async {
    final navigator = Navigator.of(context);
    final name = _name.text.trim();
    var id = '';
    final isDone = await send(() async {
      if (name.isEmpty) throw FormProblem(texts.nameMissing);
      await ref.read(changesProvider).splitting((service) async => id = await service.addGroup(name, _friends));
    });
    if (isDone && mounted) navigator.pop((id: id, name: name));
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return FormPage(
      title: texts.newGroup,
      action: texts.createGroup,
      isBusy: isBusy,
      failure: failure,
      onSave: () => _save(texts),
      children: [
        WordField(key: const Key('name'), label: texts.groupFor, controller: _name, example: texts.goaTrip),
        Text(texts.whoIsIn, style: context.styles.titleSmall),
        FriendPills(chosen: _friends, onChanged: (friends) => setState(() => _friends = friends)),
        Text(texts.whoIsInHint, style: context.styles.bodySmall),
      ],
    );
  }
}
