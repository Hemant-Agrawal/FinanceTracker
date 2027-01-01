import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/widgets/form_page.dart';

/// Something that has access, with the button that takes it away after a question.
class RemovableRow extends ConsumerStatefulWidget {
  const RemovableRow({
    required this.name,
    required this.about,
    required this.question,
    required this.onRemove,
    this.action,
    this.actionLabel,
    super.key,
  });

  final String name;
  final String about;
  final String question;
  final Future<void> Function() onRemove;

  /// Empty for removing.
  final String? action;

  /// The same with the name, for someone who cannot see where the button stands.
  final String? actionLabel;

  @override
  ConsumerState<RemovableRow> createState() => _RemovableRowState();
}

class _RemovableRowState extends ConsumerState<RemovableRow> with Sending {
  Future<void> _remove(String action) async {
    if (await confirm(context, title: widget.question, action: action) && mounted) await send(widget.onRemove);
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final action = widget.action ?? texts.remove;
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
                    Text(widget.name, style: context.styles.titleSmall),
                    Text(widget.about, style: context.styles.bodySmall),
                  ],
                ),
              ),
              OutlinedButton(
                onPressed: isBusy ? null : () => _remove(action),
                child: Text(action, semanticsLabel: widget.actionLabel ?? texts.removeNamed(widget.name)),
              ),
            ],
          ),
          FailureLine(failure),
        ],
      ),
    );
  }
}
