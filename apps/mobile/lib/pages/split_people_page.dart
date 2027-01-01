import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/providers/splitting_provider.dart';
import 'package:richebutler/services/splitting_service.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/avatar.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler/widgets/shared_link.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart'
    show CreatedLink, GroupKind, SpaceRole, SplitGroupDetail, SplitPerson, ServerRole;

/// Who is in a group: add them, invite them, take them out.
class SplitPeoplePage extends ConsumerStatefulWidget {
  const SplitPeoplePage(this.groupId, {required this.name, super.key});

  final String groupId;
  final String name;

  @override
  ConsumerState<SplitPeoplePage> createState() => _SplitPeoplePageState();
}

class _SplitPeoplePageState extends ConsumerState<SplitPeoplePage> with Sending {
  final _name = TextEditingController();
  CreatedLink? _link;

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  Future<bool> _send(Future<void> Function(SplittingService service) change) =>
      send(() => ref.read(changesProvider).splitting(change));

  /// The group is gone, or no longer theirs: back to the list.
  Future<void> _sendAndLeave(Future<void> Function(SplittingService service) change) async {
    final navigator = Navigator.of(context);
    if (await _send(change) && mounted) {
      navigator
        ..pop()
        ..pop();
    }
  }

  Future<void> _add(Texts texts) async {
    final isDone = await _send((service) {
      final name = _name.text.trim();
      if (name.isEmpty) throw FormProblem(texts.nameMissing);
      return service.addPerson(widget.groupId, name);
    });
    if (isDone && mounted) _name.clear();
  }

  /// Someone known gets it in the app. For anyone else there is a link to send.
  Future<void> _invite(SplitGroupDetail group, SplitPerson person) async {
    final role = group.kind == GroupKind.group ? SpaceRole.editor : SpaceRole.viewer;
    final name = person.name.toLowerCase();
    final userId = ref
        .read(knownPeopleProvider)
        .where((known) => known.userId != null && known.name.toLowerCase() == name)
        .firstOrNull
        ?.userId;
    final isHere = group.people.any((item) => item.isMember && item.userId == userId);
    setState(() => _link = null);
    CreatedLink? link;
    await _send((service) async {
      if (userId != null && !isHere) {
        await service.ask(group.id, role: role, personId: person.id, userId: userId);
      } else {
        link = await service.link(group.id, role: role, personId: person.id);
      }
    });
    if (mounted) setState(() => _link = link);
  }

  Future<void> _drop(Texts texts, SplitGroupDetail group, SplitPerson person) async {
    final userId = person.userId;
    if (userId == null) {
      await _send((service) => service.removePerson(group.id, person.id));
      return;
    }
    final isMe = person.id == group.me;
    final isSure = await confirm(
      context,
      title: isMe ? texts.leaveAsk(group.name) : texts.removeFromAsk(person.name, group.name),
      action: isMe ? texts.leave : texts.remove,
    );
    if (!isSure || !mounted) return;
    Future<void> change(SplittingService service) => service.removeMember(group.id, userId);
    await (isMe ? _sendAndLeave(change) : _send(change));
  }

  Future<void> _deleteGroup(Texts texts, SplitGroupDetail group) async {
    final isSure = await confirm(
      context,
      title: texts.deleteForEveryone(group.name),
      text: texts.deleteGroupHint,
      action: texts.deleteGroup,
    );
    if (isSure && mounted) await _sendAndLeave((service) => service.deleteGroup(group.id));
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final provider = groupProvider(widget.groupId);
    final loaded = ref.watch(provider);
    // Known before someone taps Invite.
    ref.watch(knownPeopleProvider);
    final group = loaded.value;
    final isGroup = group?.kind == GroupKind.group;
    final isOwner = group?.role == SpaceRole.owner;
    final isAdmin = ref.watch(signedInProvider).me.role == ServerRole.admin;
    return SectionPage(
      title: texts.peopleIn(group?.name ?? widget.name),
      error: group == null ? null : loaded.error,
      onRefresh: () => ref.refresh(provider.future),
      children: [
        if (group != null) ...[
          Panel(
            padding: EdgeInsets.zero,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                for (final (index, person) in group.people.indexed) ...[
                  if (index > 0) const Divider(),
                  _person(texts, group, person, isOwner: isOwner, isGroup: isGroup),
                ],
              ],
            ),
          ),
          if (failure != null) FailureLine(failure),
          if (_link case final link?)
            SharedLink(
              link,
              about: [
                texts.takesOverName,
                if (!isGroup) texts.alsoSeeFamily,
                if (!isAdmin) texts.worksWithLogin,
              ].join(),
            ),
          if (group.canEdit)
            Panel(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                spacing: 10,
                children: [
                  WordField(key: const Key('name'), label: texts.addFriendByName, controller: _name),
                  OutlinedButton(onPressed: isBusy ? null : () => _add(texts), child: Text(texts.add)),
                ],
              ),
            ),
          if (isOwner && isGroup) ...[
            OutlinedButton(
              style: OutlinedButton.styleFrom(foregroundColor: context.colors.loss),
              onPressed: isBusy ? null : () => _deleteGroup(texts, group),
              child: Text(texts.deleteGroup),
            ),
            Text(texts.deleteGroupHint, style: context.styles.bodySmall),
          ],
        ] else if (loaded.hasError)
          Problem(text: failureText(texts, loaded.error!), onRetry: () => ref.invalidate(provider))
        else
          const Skeleton(height: 240),
      ],
    );
  }

  Widget _person(
    Texts texts,
    SplitGroupDetail group,
    SplitPerson person, {
    required bool isOwner,
    required bool isGroup,
  }) {
    final isMe = person.id == group.me;
    final hasLogin = person.userId != null;
    final state = person.isMember
        ? texts.joined
        : hasLogin
        ? texts.leftGroup
        : person.invited
        ? texts.invitedWaiting
        : texts.noLoginNeeded;
    // Members of a family are managed on the page for people, where their access to money is explained.
    final canDrop = !hasLogin ? group.canEdit : isGroup && person.isMember && (isOwner || isMe);
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 10),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 6,
        children: [
          Row(
            spacing: 12,
            children: [
              Avatar(person.name),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('${person.name}${isMe ? texts.youMark : ''}', style: context.styles.titleSmall),
                    Text(state, style: context.styles.bodySmall),
                  ],
                ),
              ),
            ],
          ),
          if (canDrop || (isOwner && !hasLogin))
            Padding(
              padding: const EdgeInsetsDirectional.only(start: 48),
              child: Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  if (isOwner && !hasLogin)
                    OutlinedButton(
                      onPressed: isBusy ? null : () => _invite(group, person),
                      child: Text(texts.invite, semanticsLabel: texts.inviteName(person.name)),
                    ),
                  if (canDrop)
                    OutlinedButton(
                      onPressed: isBusy ? null : () => _drop(texts, group, person),
                      child: isMe
                          ? Text(texts.leave)
                          : Text(texts.remove, semanticsLabel: texts.removeName(person.name)),
                    ),
                ],
              ),
            ),
        ],
      ),
    );
  }
}
