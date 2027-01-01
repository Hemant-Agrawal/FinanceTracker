import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/people_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/providers/vault_provider.dart';
import 'package:richebutler/services/people_service.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/person_row.dart';
import 'package:richebutler/widgets/role_choice.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler/widgets/shared_link.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show Contact, CreatedLink, LinkKind, ServerRole, Space, SpaceRole;

/// Asks someone by their email. They answer in their own app.
class ConnectForm extends ConsumerStatefulWidget {
  const ConnectForm({super.key});

  @override
  ConsumerState<ConnectForm> createState() => _ConnectFormState();
}

class _ConnectFormState extends ConsumerState<ConnectForm> with Sending {
  final _email = TextEditingController();

  @override
  void dispose() {
    _email.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return FormPage(
      title: texts.connectWithSomeone,
      action: texts.askToConnect,
      isBusy: isBusy,
      failure: failure,
      onSave: () =>
          sendAndClose(() => ref.read(changesProvider).people((service) => service.connect(_email.text.trim()))),
      children: [
        Text(texts.connectAbout, style: context.styles.bodyMedium),
        WordField(
          key: const Key('email'),
          label: texts.theirEmail,
          controller: _email,
          keyboard: TextInputType.emailAddress,
          maxLength: 200,
          isPrivate: true,
          hint: texts.connectHint,
        ),
      ],
    );
  }
}

/// Joins with a link someone sent. It says what the link is for before anything is joined.
class JoinForm extends ConsumerStatefulWidget {
  const JoinForm({super.key});

  @override
  ConsumerState<JoinForm> createState() => _JoinFormState();
}

class _JoinFormState extends ConsumerState<JoinForm> with Sending {
  final _link = TextEditingController();

  /// What was looked at, and can be joined with one more tap.
  ({String token, String spaceName})? _found;

  @override
  void dispose() {
    _link.dispose();
    super.dispose();
  }

  Future<void> _look(Texts texts) => send(() async {
    final token = tokenIn(_link.text) ?? (throw FormProblem(texts.notWholeLink));
    final info = await ref.read(peopleServiceProvider).look(token);
    if (info.kind != LinkKind.invite) throw FormProblem(texts.notWholeLink);
    final spaceName = info.spaceName ?? (throw FormProblem('${texts.alreadyHaveLogin}. ${texts.inviteForNew}'));
    if (mounted) setState(() => _found = (token: token, spaceName: spaceName));
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    if (_found case (:final token, :final spaceName)) {
      return FormPage(
        title: texts.joinSpace(spaceName),
        action: texts.join,
        isBusy: isBusy,
        failure: failure,
        onSave: () => sendAndClose(() => ref.read(changesProvider).people((service) => service.join(token))),
        children: [Text(texts.signedInAs(ref.watch(signedInProvider).me.name), style: context.styles.bodyMedium)],
      );
    }
    return FormPage(
      title: texts.joinWithLink,
      action: texts.continueAction,
      isBusy: isBusy,
      failure: failure,
      onSave: () => _look(texts),
      children: [
        Text(texts.joinText, style: context.styles.bodyMedium),
        WordField(
          key: const Key('link'),
          label: texts.inviteLink,
          controller: _link,
          keyboard: TextInputType.url,
          maxLength: 500,
          isPrivate: true,
          example: texts.inviteLinkExample,
        ),
      ],
    );
  }
}

/// A new family space, with the people to invite to it.
class FamilyForm extends ConsumerStatefulWidget {
  const FamilyForm({super.key});

  @override
  ConsumerState<FamilyForm> createState() => _FamilyFormState();
}

class _FamilyFormState extends ConsumerState<FamilyForm> with Sending {
  final _name = TextEditingController();
  final Set<String> _chosen = {};
  SpaceRole _role = SpaceRole.editor;

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  Future<void> _save(Texts texts) => sendAndClose(() {
    final name = _name.text.trim();
    if (name.isEmpty) throw FormProblem(texts.nameMissing);
    return ref
        .read(changesProvider)
        .people((service) => service.addFamily(name, userIds: _chosen.toList(), role: _role));
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final contacts = ref.watch(contactsProvider);
    return FormPage(
      title: texts.newFamilySpace,
      action: texts.createSpace,
      isBusy: isBusy,
      failure: failure,
      onSave: () => _save(texts),
      children: [
        WordField(key: const Key('name'), label: texts.spaceNameAsk, controller: _name, example: texts.homeExample),
        if (contacts.value case final people? when people.isNotEmpty)
          Pills(
            title: texts.invitePeopleYouKnow,
            children: [
              for (final person in people)
                FilterPill(
                  label: person.name,
                  icon: _chosen.contains(person.id) ? LucideIcons.check : LucideIcons.userRound,
                  isOn: _chosen.contains(person.id),
                  onTap: () => setState(() {
                    if (!_chosen.remove(person.id)) _chosen.add(person.id);
                  }),
                ),
            ],
          ),
        if (contacts.hasError)
          Problem(text: failureText(texts, contacts.error!), onRetry: () => ref.invalidate(contactsProvider)),
        if (_chosen.isNotEmpty) RoleChoice(chosen: _role, onChosen: (role) => setState(() => _role = role)),
        Text(texts.familyFormHint, style: context.styles.bodySmall),
      ],
    );
  }
}

/// Invites more people to a family space. Someone known gets it in the app, and anyone else a link.
class InvitePage extends ConsumerStatefulWidget {
  const InvitePage(this.space, {super.key});

  final Space space;

  @override
  ConsumerState<InvitePage> createState() => _InvitePageState();
}

class _InvitePageState extends ConsumerState<InvitePage> with Sending {
  final _email = TextEditingController();
  final Set<String> _asked = {};
  SpaceRole _role = SpaceRole.viewer;
  CreatedLink? _link;

  @override
  void dispose() {
    _email.dispose();
    super.dispose();
  }

  Future<void> _ask(Contact person) async {
    final isDone = await send(
      () => ref.read(changesProvider).people((service) => service.invite(widget.space.id, person.id, _role)),
    );
    if (isDone && mounted) setState(() => _asked.add(person.id));
  }

  Future<void> _makeLink({String? email}) async {
    setState(() => _link = null);
    CreatedLink? link;
    final isDone = await send(
      () async => link = await ref.read(peopleServiceProvider).link(widget.space.id, _role, email: email),
    );
    if (!isDone || !mounted) return;
    if (email != null) _email.clear();
    setState(() => _link = link);
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final contacts = ref.watch(contactsProvider);
    final joined = {for (final member in ref.watch(membersProvider(widget.space.id)).value ?? const []) member.userId};
    final free = [
      for (final person in contacts.value ?? const <Contact>[])
        if (!joined.contains(person.id)) person,
    ];
    final isAdmin = ref.watch(signedInProvider).me.role == ServerRole.admin;
    return SectionPage(
      title: texts.inviteTo(widget.space.name),
      error: contacts.error,
      onRefresh: () => ref.refresh(contactsProvider.future),
      children: [
        RoleChoice(
          chosen: _role,
          // A link that was made before still has the other role.
          onChosen: (role) => setState(() {
            _role = role;
            _link = null;
          }),
        ),
        FailureLine(failure),
        if (free.isNotEmpty)
          Section(
            title: texts.peopleYouKnow,
            children: [
              for (final person in free)
                PersonRow(
                  name: person.name,
                  about: person.email,
                  actions: [
                    OutlinedButton(
                      onPressed: isBusy || _asked.contains(person.id) ? null : () => _ask(person),
                      child: _asked.contains(person.id)
                          ? Text(texts.invited)
                          : Text(texts.invite, semanticsLabel: texts.inviteName(person.name)),
                    ),
                  ],
                ),
            ],
          ),
        Panel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 10,
            children: [
              Text(texts.someoneElse, style: context.styles.titleSmall),
              Text('${texts.sendThemLink}${isAdmin ? '' : texts.needsAdmin}', style: context.styles.bodyMedium),
              OutlinedButton.icon(
                onPressed: isBusy ? null : _makeLink,
                icon: const Icon(LucideIcons.link2, size: 16),
                label: Text(texts.makeLink),
              ),
              if (ref.watch(canEmailProvider).value ?? false) ...[
                WordField(
                  key: const Key('email'),
                  label: texts.email,
                  controller: _email,
                  keyboard: TextInputType.emailAddress,
                  maxLength: 200,
                  isPrivate: true,
                ),
                OutlinedButton(
                  onPressed: isBusy ? null : () => _makeLink(email: _email.text.trim()),
                  child: Text(texts.emailInvite),
                ),
              ],
            ],
          ),
        ),
        if (_link case final link?) SharedLink(link),
      ],
    );
  }
}
