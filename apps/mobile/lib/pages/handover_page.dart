import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/handover_forms.dart';
import 'package:richebutler/pages/handover_reader.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/handover_provider.dart';
import 'package:richebutler/providers/vault_provider.dart';
import 'package:richebutler/services/handover_service.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/wealth_look.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/avatar.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/person_row.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler/widgets/waiting_cards.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart'
    show Contact, Handover, HandoverContent, HandoverFrom, HandoverItem, HandoverState, HandoverTrustee;

/// What the family needs to know when something happens, and who may read it then.
class HandoverPage extends ConsumerStatefulWidget {
  const HandoverPage({super.key});

  @override
  ConsumerState<HandoverPage> createState() => _HandoverPageState();
}

class _HandoverPageState extends ConsumerState<HandoverPage> with Sending {
  /// Opened only when asked, and kept nowhere, because the server writes down every look.
  Future<void> _open(Future<HandoverContent> Function(HandoverService service) read, {String? note}) async {
    HandoverContent? content;
    final isDone = await send(() async => content = await read(ref.read(handoverServiceProvider)));
    if (isDone && mounted) await openPage(context, HandoverReader(content!, note: note));
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final loaded = ref.watch(handoverProvider);
    final handover = loaded.value;
    return SectionPage(
      title: texts.handover,
      subtitle: texts.handoverText,
      error: handover == null ? null : loaded.error,
      onRefresh: () => Future.wait([ref.refresh(handoverProvider.future), ref.refresh(contactsProvider.future)]),
      children: [
        if (failure != null) FailureLine(failure),
        ...handoverRequests(ref),
        if (handover != null) ...[
          Align(
            alignment: AlignmentDirectional.centerStart,
            child: OutlinedButton.icon(
              onPressed: isBusy ? null : () => _open((service) => service.preview(), note: texts.previewNote),
              icon: const Icon(LucideIcons.eye, size: 16),
              label: Text(texts.whatTheyWouldSee),
            ),
          ),
          if (handover.from.isNotEmpty)
            _Others(handover.from, isBusy: isBusy, onRead: (ownerId) => _open((service) => service.read(ownerId))),
          _Trustees(handover.trustees),
          _Letter(handover, key: ValueKey((handover.letter, handover.showAmounts))),
          _Things(handover.items),
        ] else if (loaded.hasError)
          Problem(text: failureText(texts, loaded.error!), onRetry: () => ref.invalidate(handoverProvider))
        else
          const Skeleton(height: 320),
      ],
    );
  }
}

/// Who trusts this person with theirs.
class _Others extends ConsumerStatefulWidget {
  const _Others(this.items, {required this.isBusy, required this.onRead});

  final List<HandoverFrom> items;
  final bool isBusy;
  final ValueChanged<String> onRead;

  @override
  ConsumerState<_Others> createState() => _OthersState();
}

class _OthersState extends ConsumerState<_Others> with Sending {
  String _about(Texts texts, HandoverFrom item) {
    String day(String moment) => momentDay(moment, texts.localeName);
    return switch (item) {
      HandoverFrom(state: HandoverState.open) => texts.openForYou,
      HandoverFrom(state: HandoverState.waiting, :final opensAt?) => texts.youAskedOpens(day(opensAt)),
      HandoverFrom(:final askAgainAt?) => texts.saidNo(day(askAgainAt)),
      _ => texts.onlyAskWhen(texts.daysCount('${item.waitDays}')),
    };
  }

  Future<void> _ask(Texts texts, HandoverFrom item) async {
    final isSure = await confirm(context, title: texts.askToReadConfirm(item.ownerName), action: texts.askToRead);
    if (isSure && mounted) await send(() => ref.read(changesProvider).handover((service) => service.ask(item.ownerId)));
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final isBusy = this.isBusy || widget.isBusy;
    return Section(
      title: texts.theyTrustYou,
      children: [
        if (failure != null)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: Sizes.side),
            child: FailureLine(failure),
          ),
        for (final item in widget.items)
          PersonRow(
            name: item.ownerName,
            about: _about(texts, item),
            actions: [
              switch (item.state) {
                HandoverState.open => FilledButton(
                  onPressed: isBusy ? null : () => widget.onRead(item.ownerId),
                  child: Text(texts.readIt),
                ),
                HandoverState.waiting => OutlinedButton(
                  onPressed: isBusy
                      ? null
                      : () =>
                            send(() => ref.read(changesProvider).handover((service) => service.takeBack(item.ownerId))),
                  child: Text(texts.takeBack),
                ),
                _ => OutlinedButton(
                  onPressed: isBusy || item.askAgainAt != null ? null : () => _ask(texts, item),
                  child: Text(texts.askToRead),
                ),
              },
            ],
          ),
      ],
    );
  }
}

/// Who may ask for it.
class _Trustees extends ConsumerWidget {
  const _Trustees(this.trustees);

  final List<HandoverTrustee> trustees;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final contacts = ref.watch(contactsProvider).value;
    final free = [
      for (final person in contacts ?? const <Contact>[])
        if (!trustees.any((trustee) => trustee.userId == person.id)) person,
    ];
    void choose() => openForm<void>(context, TrusteeForm(people: free));
    return Section(
      title: texts.peopleYouTrust,
      action: trustees.isNotEmpty && free.isNotEmpty
          ? TextButton.icon(
              onPressed: choose,
              icon: const Icon(LucideIcons.plus, size: 16),
              label: Text(texts.add, semanticsLabel: texts.chooseSomeone),
            )
          : null,
      children: [
        if (trustees.isEmpty)
          Message(
            icon: LucideIcons.heartHandshake,
            title: texts.chooseTrusted,
            text: [texts.trustText, if (contacts?.isEmpty ?? false) texts.connectFirst].join(' '),
            action: free.isEmpty ? null : FilledButton(onPressed: choose, child: Text(texts.chooseSomeone)),
          ),
        for (final trustee in trustees)
          _Tappable(
            picture: Avatar(trustee.name),
            name: trustee.name,
            about: switch (trustee) {
              HandoverTrustee(state: HandoverState.open) => texts.canReadNow,
              HandoverTrustee(state: HandoverState.waiting, :final opensAt?) => texts.hasAsked(
                momentDay(opensAt, texts.localeName),
              ),
              _ => texts.hasToWait(texts.daysCount('${trustee.waitDays}')),
            },
            aboutColor: trustee.state == HandoverState.idle ? null : context.colors.due,
            onTap: () => openForm<void>(context, TrusteeForm(trustee: trustee)),
          ),
      ],
    );
  }
}

/// The own words to the family, and whether they see amounts.
class _Letter extends ConsumerStatefulWidget {
  const _Letter(this.handover, {super.key});

  final Handover handover;

  @override
  ConsumerState<_Letter> createState() => _LetterState();
}

class _LetterState extends ConsumerState<_Letter> with Sending, AutomaticKeepAliveClientMixin {
  late final _letter = TextEditingController(text: widget.handover.letter);
  late bool _showsAmounts = widget.handover.showAmounts;

  /// What was typed stays when the page is scrolled.
  @override
  bool get wantKeepAlive => true;

  @override
  void dispose() {
    _letter.dispose();
    super.dispose();
  }

  void _save() => send(
    () => ref.read(changesProvider).handover((service) => service.savePlan(_letter.text, showAmounts: _showsAmounts)),
  );

  @override
  Widget build(BuildContext context) {
    super.build(context);
    final texts = Texts.of(context);
    final Handover(:letter, :showAmounts, :checkedAt) = widget.handover;
    return Section(
      title: texts.whatToDoFirst,
      children: [
        Padding(
          padding: const EdgeInsets.all(Sizes.side),
          child: WordField(
            key: const Key('letter'),
            label: texts.yourWords,
            controller: _letter,
            lines: 4,
            maxLength: 10000,
            example: texts.yourWordsExample,
            hint: texts.yourWordsHint,
          ),
        ),
        SwitchListTile(
          contentPadding: const EdgeInsets.symmetric(horizontal: Sizes.side),
          title: Text(texts.showWorth, style: context.styles.titleSmall),
          subtitle: Text(texts.showWorthText, style: context.styles.bodySmall),
          value: _showsAmounts,
          onChanged: (isOn) => setState(() => _showsAmounts = isOn),
        ),
        Padding(
          padding: const EdgeInsets.all(Sizes.side),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 8,
            children: [
              if (checkedAt != null)
                Text(texts.lastChecked(momentDay(checkedAt, texts.localeName)), style: context.styles.bodySmall),
              FailureLine(failure),
              ListenableBuilder(
                listenable: _letter,
                builder: (context, _) {
                  final isChanged = _letter.text.trim() != letter || _showsAmounts != showAmounts;
                  return FilledButton(
                    onPressed: isBusy ? null : _save,
                    child: Text(isChanged || checkedAt == null ? texts.save : texts.stillRight),
                  );
                },
              ),
            ],
          ),
        ),
      ],
    );
  }
}

/// Every account, and what else there is. Each with what is known about its papers and nominee.
class _Things extends StatelessWidget {
  const _Things(this.items);

  final List<HandoverItem> items;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final need = items.where((item) => item.needsNominee);
    final missing = need.where((item) => item.nominee == null).length;
    return Section(
      title: texts.whatThereIs,
      children: [
        Padding(
          padding: const EdgeInsets.all(Sizes.side),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 8,
            children: [
              if (need.isNotEmpty)
                Text(
                  missing == 0 ? texts.allHaveNominee : texts.missingNominee('$missing', '${need.length}'),
                  style: context.styles.titleSmall,
                ),
              Text(texts.whatThereIsText, style: context.styles.bodyMedium),
              OutlinedButton.icon(
                onPressed: () => openForm<void>(context, const HandoverNoteForm()),
                icon: const Icon(LucideIcons.plus, size: 16),
                label: Text(texts.addSomethingElse),
              ),
            ],
          ),
        ),
        for (final item in items)
          _Tappable(
            picture: _Status(item),
            name: item.name,
            about: [
              if (item.assetKind case final kind?) assetLook(texts, kind).label,
              if (item.nominee case final nominee?)
                texts.nomineeIs(nominee)
              else if (item.needsNominee)
                texts.noNominee,
              ?item.fields.papers,
            ].join(', '),
            end: item.amount == null ? null : Amount(item.amount!, format: AmountFormat.total),
            onTap: () => openForm<void>(context, HandoverNoteForm(item: item)),
          ),
      ],
    );
  }
}

/// Whether something is missing. The words next to it say the same.
class _Status extends StatelessWidget {
  const _Status(this.item);

  final HandoverItem item;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final (icon, color) = item.needsNominee && item.nominee == null
        ? (LucideIcons.triangleAlert, colors.due)
        : item.noteId != null || item.nominee != null
        ? (LucideIcons.circleCheck, colors.gain)
        : (LucideIcons.fileHeart, colors.muted);
    return Icon(icon, size: 20, color: color);
  }
}

class _Tappable extends StatelessWidget {
  const _Tappable({
    required this.picture,
    required this.name,
    required this.about,
    required this.onTap,
    this.aboutColor,
    this.end,
  });

  final Widget picture;
  final String name;
  final String about;
  final Color? aboutColor;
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
                  if (about.isNotEmpty) Text(about, style: context.styles.bodySmall!.copyWith(color: aboutColor)),
                ],
              ),
            ),
          ),
          Icon(LucideIcons.chevronRight, size: 16, color: context.colors.muted),
        ],
      ),
    ),
  );
}
