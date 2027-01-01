import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/link_provider.dart';
import 'package:richebutler/theme/theme.dart';

/// Opens a page in the browser of the phone.
class LinkButton extends ConsumerWidget {
  const LinkButton(this.address, {this.label, this.isMain = false, super.key});

  final Uri address;

  /// Empty for the name of the site.
  final String? label;
  final bool isMain;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    Future<void> open() async {
      final messenger = ScaffoldMessenger.of(context);
      if (await ref.read(openLinkProvider)(address)) return;
      messenger
        ..removeCurrentSnackBar()
        ..showSnackBar(SnackBar(content: Text(texts.noSuchPage)));
    }

    const icon = Icon(LucideIcons.externalLink, size: 16);
    final text = Text(label ?? texts.openSite(address.host));
    return Align(
      alignment: AlignmentDirectional.centerStart,
      child: isMain
          ? FilledButton.icon(onPressed: open, icon: icon, label: text)
          : OutlinedButton.icon(onPressed: open, icon: icon, label: text),
    );
  }
}

/// Something that has to be entered elsewhere exactly like this.
class CopyLine extends StatelessWidget {
  const CopyLine({required this.label, required this.value, this.hint, super.key});

  final String label;
  final String value;
  final String? hint;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: context.styles.bodySmall),
        Row(
          children: [
            Expanded(child: SelectableText(value, style: context.styles.titleSmall)),
            IconButton(
              tooltip: texts.copyOf(label),
              icon: const Icon(LucideIcons.copy, size: 18),
              onPressed: () async {
                final messenger = ScaffoldMessenger.of(context);
                await Clipboard.setData(ClipboardData(text: value));
                messenger
                  ..removeCurrentSnackBar()
                  ..showSnackBar(SnackBar(content: Text(texts.copiedOf(label))));
              },
            ),
          ],
        ),
        if (hint != null) Text(hint!, style: context.styles.bodySmall),
      ],
    );
  }
}
