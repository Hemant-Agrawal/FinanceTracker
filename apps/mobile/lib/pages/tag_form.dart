import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/services/transaction_filter.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show Tag;

/// Renames a tag, or takes it off everything that has it.
class TagForm extends ConsumerStatefulWidget {
  const TagForm(this.tag, {super.key});

  final Tag tag;

  @override
  ConsumerState<TagForm> createState() => _TagFormState();
}

class _TagFormState extends ConsumerState<TagForm> with Sending {
  late final _name = TextEditingController(text: widget.tag.name);

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  void _open() {
    ref.read(homeTabProvider.notifier).openTransactions(TransactionFilter(tags: {widget.tag.name}));
    Navigator.of(context).popUntil((route) => route.isFirst);
  }

  Future<void> _delete() =>
      sendAndClose(() => ref.read(changesProvider).sorting((service) => service.removeTag(widget.tag.id)));

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return FormPage(
      title: widget.tag.name,
      action: texts.saveName,
      isBusy: isBusy,
      failure: failure,
      onSave: () => sendAndClose(() {
        final name = _name.text.trim();
        if (name.isEmpty) throw FormProblem(texts.nameMissing);
        return ref.read(changesProvider).sorting((service) => service.renameTag(widget.tag.id, name));
      }),
      children: [
        WordField(
          key: const Key('name'),
          label: texts.nameWord,
          controller: _name,
          maxLength: 40,
          hint: texts.tagMerge,
        ),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            OutlinedButton.icon(
              onPressed: _open,
              icon: const Icon(LucideIcons.arrowLeftRight, size: 16),
              label: Text(texts.seeTagged),
            ),
            TextButton(
              style: TextButton.styleFrom(foregroundColor: context.colors.loss),
              onPressed: isBusy ? null : _delete,
              child: Text(texts.deleteTag),
            ),
          ],
        ),
      ],
    );
  }
}
