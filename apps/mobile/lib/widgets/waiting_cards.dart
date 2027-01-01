import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/handover_provider.dart';
import 'package:richebutler/providers/people_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/widgets/avatar.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart' show GroupKind, HandoverState, HandoverTrustee, Invitation, SpaceRole;

/// One card for each space or group someone is invited to.
List<Widget> invitationCards(WidgetRef ref) => [
  for (final invitation in ref.watch(invitationsProvider).value ?? const <Invitation>[])
    _InvitationCard(invitation, key: ValueKey(invitation.id)),
];

/// One card for each person who asks to read what was written down for the family. Silence would open it.
List<Widget> handoverRequests(WidgetRef ref) => [
  for (final trustee in ref.watch(handoverProvider).value?.trustees ?? const <HandoverTrustee>[])
    if (trustee.state == HandoverState.waiting) _HandoverRequest(trustee, key: ValueKey(trustee.userId)),
];

/// Something that waits for an answer, with the answers below it.
class _WaitingCard extends StatelessWidget {
  const _WaitingCard({
    required this.picture,
    required this.title,
    required this.text,
    required this.actions,
    required this.failure,
    this.color,
  });

  final Widget picture;
  final String title;
  final String text;
  final List<Widget> actions;
  final Object? failure;
  final Color? color;

  @override
  Widget build(BuildContext context) => Panel(
    color: color,
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 12,
          children: [
            picture,
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: 4,
                children: [
                  Text(title, style: context.styles.titleSmall),
                  Text(text, style: context.styles.bodyMedium),
                ],
              ),
            ),
          ],
        ),
        FailureLine(failure),
        const SizedBox(height: 12),
        Wrap(alignment: WrapAlignment.end, spacing: 8, runSpacing: 8, children: actions),
      ],
    ),
  );
}

class _InvitationCard extends ConsumerStatefulWidget {
  const _InvitationCard(this.invitation, {super.key});

  final Invitation invitation;

  @override
  ConsumerState<_InvitationCard> createState() => _InvitationCardState();
}

class _InvitationCardState extends ConsumerState<_InvitationCard> with Sending {
  void _answer({required bool accept}) => send(
    () => ref.read(changesProvider).people((service) => service.answerInvitation(widget.invitation.id, accept: accept)),
  );

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final Invitation(:invitedBy, :spaceName, :kind, :role) = widget.invitation;
    return _WaitingCard(
      color: context.colors.tones.moved,
      picture: Avatar(invitedBy),
      title: texts.invitedYou(invitedBy, spaceName),
      text: kind == GroupKind.family
          ? texts.familyInvite(role == SpaceRole.viewer ? texts.canLookAt : texts.canSeeAndChange)
          : texts.groupInvite,
      failure: failure,
      actions: [
        OutlinedButton(onPressed: isBusy ? null : () => _answer(accept: false), child: Text(texts.notNow)),
        FilledButton(onPressed: isBusy ? null : () => _answer(accept: true), child: Text(texts.join)),
      ],
    );
  }
}

class _HandoverRequest extends ConsumerStatefulWidget {
  const _HandoverRequest(this.trustee, {super.key});

  final HandoverTrustee trustee;

  @override
  ConsumerState<_HandoverRequest> createState() => _HandoverRequestState();
}

class _HandoverRequestState extends ConsumerState<_HandoverRequest> with Sending {
  void _answer({required bool allow}) =>
      send(() => ref.read(changesProvider).handover((service) => service.answer(widget.trustee.userId, allow: allow)));

  Future<void> _allow(Texts texts) async {
    final isSure = await confirm(context, title: texts.letReadAsk(widget.trustee.name), action: texts.letThemRead);
    if (isSure && mounted) _answer(allow: true);
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final opensAt = widget.trustee.opensAt;
    return _WaitingCard(
      picture: Icon(LucideIcons.heartHandshake, size: 20, color: context.colors.due),
      title: texts.asksToRead(widget.trustee.name),
      text: opensAt == null ? '' : texts.withoutAnswer(momentDay(opensAt, texts.localeName)),
      failure: failure,
      actions: [
        OutlinedButton(onPressed: isBusy ? null : () => _allow(texts), child: Text(texts.letThemRead)),
        FilledButton(onPressed: isBusy ? null : () => _answer(allow: false), child: Text(texts.iAmFine)),
      ],
    );
  }
}
