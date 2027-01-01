import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/import_provider.dart';
import 'package:richebutler/providers/phone_files_provider.dart';
import 'package:richebutler/services/phone_files.dart';
import 'package:richebutler/services/statement_opener.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/widgets/choice_tile.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';

/// Fills in an expense from a bill. The text recognition of the server reads it, so it never goes to another service.
/// Nothing where that does not run.
class ReceiptButtons extends ConsumerStatefulWidget {
  const ReceiptButtons({required this.receipt, required this.onRead, super.key});

  final Receipt? receipt;
  final void Function(Receipt receipt, PhoneFile file) onRead;

  @override
  ConsumerState<ReceiptButtons> createState() => _ReceiptButtonsState();
}

class _ReceiptButtonsState extends ConsumerState<ReceiptButtons> with Sending {
  Future<void> _read(Texts texts, Future<PhoneFile?> Function() choose) => send(() async {
    final file = await choose();
    if (file == null || !mounted) return;
    final receipt = await ref.read(statementOpenerProvider(texts.localeName)).receipt(file);
    if (mounted) widget.onRead(receipt, file);
  });

  Future<void> _upload(Texts texts) async {
    final phone = ref.read(phoneFilesProvider);
    final choose = await chooseFrom<Future<PhoneFile?> Function()>(
      context,
      title: texts.uploadBill,
      choices: [
        for (final (choose, icon, title) in [
          (phone.choosePhoto, LucideIcons.image, texts.choosePhoto),
          (phone.choosePdf, LucideIcons.fileText, texts.choosePdf),
        ])
          Choice(
            value: choose,
            icon: IconTile(icon: icon, tint: 0),
            title: title,
          ),
      ],
    );
    if (choose != null && mounted) await _read(texts, choose);
  }

  /// A day that was not found stays as it was, which would look like it was read. So it says what was not.
  static String _noteOn(Texts texts, Receipt receipt) {
    final missing = [
      if (receipt.shop == null) texts.theShop,
      if (receipt.date == null) texts.theDay,
    ].join(' ${texts.andWord} ');
    return missing.isEmpty ? texts.receiptRead : texts.receiptMissing(missing);
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    if (!(ref.watch(readersProvider).value?.canScan ?? false)) return const SizedBox.shrink();
    // Stays while this form is open.
    ref.watch(statementOpenerProvider(texts.localeName));
    final receipt = widget.receipt;
    return Column(
      children: [
        if (isBusy)
          Padding(
            padding: const EdgeInsets.all(12),
            child: Semantics(liveRegion: true, child: Text(texts.readingBill, style: context.styles.titleSmall)),
          )
        else
          Wrap(
            alignment: WrapAlignment.center,
            children: [
              TextButton.icon(
                onPressed: () => _read(texts, ref.read(phoneFilesProvider).takePhoto),
                icon: const Icon(LucideIcons.camera, size: 16),
                label: Text(texts.scanBill),
              ),
              TextButton.icon(
                onPressed: () => _upload(texts),
                icon: const Icon(LucideIcons.upload, size: 16),
                label: Text(receipt == null ? texts.uploadBill : texts.uploadAnotherBill),
              ),
            ],
          ),
        if (receipt != null && !isBusy && failure == null)
          Semantics(
            liveRegion: true,
            child: Text(_noteOn(texts, receipt), textAlign: TextAlign.center, style: context.styles.bodySmall),
          ),
        FailureLine(failure),
      ],
    );
  }
}
