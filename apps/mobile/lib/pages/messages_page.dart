import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/sorting_provider.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/link_parts.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show MessageKey, NewMessageKey;

/// Phones that pass on the text messages banks send for each payment.
class MessagesPage extends ConsumerWidget {
  const MessagesPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final phones = ref.watch(messagePhonesProvider);
    final list = phones.value;
    void add() => openForm<void>(context, const AddPhoneForm());
    return SectionPage(
      title: texts.bankMessages,
      subtitle: texts.bankMessagesText,
      error: phones.hasValue ? phones.error : null,
      onRefresh: () => ref.refresh(messagePhonesProvider.future),
      action: IconButton(tooltip: texts.addPhone, icon: const Icon(LucideIcons.plus, size: 20), onPressed: add),
      children: [
        if (phones.hasError && list == null)
          Problem(text: failureText(texts, phones.error!), onRetry: () => ref.invalidate(messagePhonesProvider))
        else if (list == null)
          const Skeleton(height: 120)
        else if (list.isEmpty)
          Panel(
            child: Message(
              icon: LucideIcons.messageSquareText,
              title: texts.noPhone,
              text: texts.noPhoneText,
              action: FilledButton(onPressed: add, child: Text(texts.addPhone)),
            ),
          )
        else
          Section(
            title: texts.phones,
            children: [for (final phone in list) _PhoneRow(phone, key: ValueKey(phone.id))],
          ),
        Text(texts.messagesWait, style: context.styles.bodySmall),
      ],
    );
  }
}

class _PhoneRow extends ConsumerStatefulWidget {
  const _PhoneRow(this.phone, {super.key});

  final MessageKey phone;

  @override
  ConsumerState<_PhoneRow> createState() => _PhoneRowState();
}

class _PhoneRowState extends ConsumerState<_PhoneRow> with Sending {
  Future<void> _remove(Texts texts) async {
    final MessageKey(:id, :name) = widget.phone;
    final isSure = await confirm(context, title: texts.removePhoneAsk(name), action: texts.remove);
    if (isSure && mounted) await send(() => ref.read(changesProvider).sorting((service) => service.removePhone(id)));
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final MessageKey(:name, :lastUsedAt) = widget.phone;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 10),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            spacing: 12,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(name, style: context.styles.titleSmall),
                    Text(
                      lastUsedAt == null
                          ? texts.noMessage
                          : texts.lastMessage(momentText(lastUsedAt, texts.localeName)),
                      style: context.styles.bodySmall,
                    ),
                  ],
                ),
              ),
              OutlinedButton(
                onPressed: isBusy ? null : () => _remove(texts),
                child: Text(texts.remove, semanticsLabel: texts.removeNamed(name)),
              ),
            ],
          ),
          FailureLine(failure),
        ],
      ),
    );
  }
}

/// Makes a key for a phone, then says how the phone uses it.
class AddPhoneForm extends ConsumerStatefulWidget {
  const AddPhoneForm({super.key});

  @override
  ConsumerState<AddPhoneForm> createState() => _AddPhoneFormState();
}

class _AddPhoneFormState extends ConsumerState<AddPhoneForm> with Sending {
  final _name = TextEditingController();
  NewMessageKey? _made;

  /// Most people set up the phone they hold.
  late bool _isIphone = Theme.of(context).platform == TargetPlatform.iOS;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_made == null && _name.text.isEmpty) _name.text = Texts.of(context).myPhone;
  }

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  Future<void> _make(Texts texts) => send(() async {
    final name = _name.text.trim();
    if (name.isEmpty) throw FormProblem(texts.nameMissing);
    NewMessageKey? made;
    await ref.read(changesProvider).sorting((service) async => made = await service.addPhone(name));
    if (mounted) setState(() => _made = made);
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final made = _made;
    if (made == null) {
      return FormPage(
        title: texts.addPhone,
        action: texts.continueAction,
        isBusy: isBusy,
        failure: failure,
        onSave: () => _make(texts),
        children: [
          WordField(key: const Key('name'), label: texts.nameWord, controller: _name),
          Text(texts.phoneKeyText, style: context.styles.bodySmall),
        ],
      );
    }
    final steps = _isIphone
        ? [texts.iphoneStep1, texts.iphoneStep2, texts.iphoneStep3, texts.iphoneStep4]
        : [texts.androidStep1, texts.androidStep2, texts.androidStep3, texts.androidStep4];
    return FormPage(
      title: texts.addPhone,
      action: texts.done,
      onSave: () => Navigator.of(context).pop(),
      children: [
        ChoicePills<bool>(
          title: texts.whichPhone,
          options: const [(true, 'iPhone'), (false, 'Android')],
          chosen: _isIphone,
          onChosen: (isIphone) => setState(() => _isIphone = isIphone),
        ),
        for (final (index, step) in steps.indexed)
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 8,
            children: [
              Text('${index + 1}.', style: context.styles.bodyMedium),
              Expanded(child: Text(step, style: context.styles.bodyMedium)),
            ],
          ),
        CopyLine(label: texts.addressWord, value: made.url, hint: texts.phoneReaches),
        CopyLine(label: texts.phoneKey, value: 'Bearer ${made.token}', hint: texts.shownOnce),
      ],
    );
  }
}
