import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/services/handover_service.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart'
    show Contact, HandoverFieldsInput, HandoverItem, HandoverNoteInput, HandoverState, HandoverTrustee;

const _waits = [7, 14, 30, 60, 90];

/// Trusts someone, or changes how long they have to wait after asking.
class TrusteeForm extends ConsumerStatefulWidget {
  const TrusteeForm({this.trustee, this.people = const [], super.key}) : assert(trustee != null || people.length > 0);

  final HandoverTrustee? trustee;

  /// Whom to choose from when it is someone new.
  final List<Contact> people;

  @override
  ConsumerState<TrusteeForm> createState() => _TrusteeFormState();
}

class _TrusteeFormState extends ConsumerState<TrusteeForm> with Sending {
  late String _userId = widget.trustee?.userId ?? widget.people.first.id;
  late int _days = widget.trustee?.waitDays ?? 30;

  void _send(Future<void> Function(HandoverService service) change) =>
      sendAndClose(() => ref.read(changesProvider).handover(change));

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final trustee = widget.trustee;
    return FormPage(
      title: trustee?.name ?? texts.someoneYouTrust,
      action: texts.save,
      isBusy: isBusy,
      failure: failure,
      onSave: () => _send((service) => service.trust(_userId, _days)),
      children: [
        if (trustee == null)
          OptionTile<String>(
            icon: const IconTile(icon: LucideIcons.userRound, tint: 0),
            label: texts.person,
            chosen: _userId,
            options: [for (final person in widget.people) (person.id, person.name)],
            onChosen: (userId) => setState(() => _userId = userId),
          ),
        OptionTile<int>(
          icon: const IconTile(icon: LucideIcons.hourglass, tint: 0),
          label: texts.opensAfter,
          chosen: _days,
          // Someone may have set another time in another way.
          options: [
            for (final days in {..._waits, _days}.toList()..sort()) (days, texts.daysCount('$days')),
          ],
          onChosen: (days) => setState(() => _days = days),
        ),
        Text(texts.opensAfterHint, style: context.styles.bodySmall),
        if (trustee != null) ...[
          if (trustee.state != HandoverState.idle)
            OutlinedButton(
              onPressed: isBusy ? null : () => _send((service) => service.answer(trustee.userId, allow: false)),
              child: Text(trustee.state == HandoverState.open ? texts.closeAgain : texts.sayNo),
            ),
          OutlinedButton(
            style: OutlinedButton.styleFrom(foregroundColor: context.colors.loss),
            onPressed: isBusy ? null : () => _send((service) => service.trustNoMore(trustee.userId)),
            child: Text(texts.trustNoMore),
          ),
        ],
      ],
    );
  }
}

/// Where the papers of something are, and whom to call about it.
class HandoverNoteForm extends ConsumerStatefulWidget {
  const HandoverNoteForm({this.item, super.key});

  /// Empty for something that is not in the app.
  final HandoverItem? item;

  @override
  ConsumerState<HandoverNoteForm> createState() => _HandoverNoteFormState();
}

class _HandoverNoteFormState extends ConsumerState<HandoverNoteForm> with Sending {
  late final _title = TextEditingController(text: widget.item?.name);
  late final _nominee = TextEditingController(text: widget.item?.fields.nominee);
  late final _papers = TextEditingController(text: widget.item?.fields.papers);
  late final _contact = TextEditingController(text: widget.item?.fields.contact);
  late final _note = TextEditingController(text: widget.item?.fields.note);

  @override
  void dispose() {
    for (final controller in [_title, _nominee, _papers, _contact, _note]) {
      controller.dispose();
    }
    super.dispose();
  }

  void _save() => sendAndClose(
    () => ref
        .read(changesProvider)
        .handover(
          (service) => service.saveNote(
            HandoverNoteInput(
              id: widget.item?.noteId,
              accountId: widget.item?.accountId,
              // That of an account is its own name.
              title: widget.item?.accountId == null ? _title.text.trim() : '',
              fields: HandoverFieldsInput(
                nominee: _nominee.text,
                papers: _papers.text,
                contact: _contact.text,
                note: _note.text,
              ),
            ),
          ),
        ),
  );

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final item = widget.item;
    final isAccount = item?.accountId != null;
    return FormPage(
      title: item?.name ?? texts.addSomethingElse,
      action: texts.save,
      isBusy: isBusy,
      failure: failure,
      onSave: _save,
      children: [
        if (!isAccount)
          WordField(
            key: const Key('name'),
            label: texts.whatIsIt,
            controller: _title,
            maxLength: 120,
            example: texts.noteExample,
          ),
        if (!isAccount || (item?.needsNominee ?? false))
          WordField(
            key: const Key('nominee'),
            label: texts.nominee,
            controller: _nominee,
            maxLength: 120,
            // The one from the saved bank details.
            example: item?.nominee,
            hint: texts.nomineeHint,
          ),
        WordField(
          key: const Key('papers'),
          label: texts.wherePapers,
          controller: _papers,
          lines: 2,
          maxLength: 1000,
          example: texts.papersExample,
        ),
        WordField(key: const Key('contact'), label: texts.whomToCall, controller: _contact, lines: 2, maxLength: 1000),
        WordField(key: const Key('note'), label: texts.note, controller: _note, lines: 2, maxLength: 1000),
        if (item?.noteId case final noteId?)
          OutlinedButton(
            style: OutlinedButton.styleFrom(foregroundColor: context.colors.loss),
            onPressed: isBusy
                ? null
                : () => sendAndClose(() => ref.read(changesProvider).handover((service) => service.removeNote(noteId))),
            child: Text(texts.delete),
          ),
      ],
    );
  }
}
