import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/person_provider.dart';
import 'package:richebutler/providers/phone_files_provider.dart';
import 'package:richebutler/services/person_service.dart';
import 'package:richebutler/services/phone_files.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';

/// Takes everything along, so nobody depends on this app.
class DataPage extends StatelessWidget {
  const DataPage({super.key});

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return Scaffold(
      appBar: AppBar(title: BarTitle(texts.yourData)),
      body: SafeArea(
        top: false,
        child: ListView(
          padding: const EdgeInsets.all(Sizes.side),
          children: [
            Panel(
              padding: EdgeInsets.zero,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  _FileRow(
                    label: texts.transactions,
                    about: texts.csvText,
                    read: (service) => service.transactionsFile(),
                  ),
                  const Divider(),
                  _FileRow(label: texts.everything, about: texts.jsonText, read: (service) => service.everythingFile()),
                ],
              ),
            ),
            const SizedBox(height: Sizes.gap),
            Text(texts.dataText, style: context.styles.bodySmall),
          ],
        ),
      ),
    );
  }
}

class _FileRow extends ConsumerStatefulWidget {
  const _FileRow({required this.label, required this.about, required this.read});

  final String label;
  final String about;
  final Future<PhoneFile> Function(PersonService service) read;

  @override
  ConsumerState<_FileRow> createState() => _FileRowState();
}

class _FileRowState extends ConsumerState<_FileRow> with Sending {
  Future<void> _get() => send(() async {
    final file = await widget.read(ref.read(personServiceProvider));
    if (!mounted) return;
    final place = context.findRenderObject()! as RenderBox;
    await ref.read(phoneFilesProvider).share(file, from: place.localToGlobal(Offset.zero) & place.size);
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 4,
        children: [
          Text(widget.label, style: context.styles.titleSmall),
          Text(widget.about, style: context.styles.bodySmall),
          OutlinedButton.icon(
            onPressed: isBusy ? null : _get,
            icon: const Icon(LucideIcons.download, size: 16),
            label: Text(
              isBusy ? texts.loading : texts.downloadWord,
              semanticsLabel: isBusy ? null : texts.downloadNamed(widget.label),
            ),
          ),
          FailureLine(failure),
        ],
      ),
    );
  }
}
