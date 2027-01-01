import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/file_recognising.dart';
import 'package:richebutler/pages/import_page.dart';
import 'package:richebutler/pages/wallet_choices_page.dart';
import 'package:richebutler/providers/import_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/phone_files_provider.dart';
import 'package:richebutler/services/phone_files.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler_api/api.dart' show ImportResult;

/// Brings in everything from Wallet by BudgetBakers.
class WalletImportPage extends ConsumerStatefulWidget {
  const WalletImportPage({super.key});

  @override
  ConsumerState<WalletImportPage> createState() => _WalletImportPageState();
}

class _WalletImportPageState extends ConsumerState<WalletImportPage> with Sending, Recognising {
  late final _spaces = editableSpaces(ref);
  late String _spaceId = _spaces.firstOrNull?.id ?? '';
  ({ImportResult result, PhoneFile file})? _done;

  Future<void> _choose() => send(() async {
    setState(() => _done = null);
    final file = await ref.read(phoneFilesProvider).chooseStatement();
    if (file == null || !mounted) return;
    final text = await opener.table(file);
    final found = await ref.read(importServiceProvider).readWallet(_spaceId, text);
    if (!mounted) return;
    final result = await openForm<ImportResult>(
      context,
      WalletChoicesPage(fileName: file.name, text: text, spaceId: _spaceId, found: found),
    );
    if (result != null && mounted) setState(() => _done = (result: result, file: file));
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    // Stays while this page is open, with the file in it.
    ref.watch(statementOpenerProvider(texts.localeName));
    return SectionPage(
      title: texts.walletName,
      subtitle: texts.walletText,
      onRefresh: () => ref.refresh(accountsProvider.future),
      children: [
        if (_done case (:final result, :final file))
          ImportDone(result, file, onUndone: () => setState(() => _done = null), key: ValueKey(result.batchId)),
        if (_spaces.length > 1) ...[
          SpaceTile(
            label: texts.space,
            spaces: _spaces,
            chosen: _spaceId,
            onChosen: (id) => setState(() => _spaceId = id),
          ),
          Text(texts.sharedSees, style: context.styles.bodySmall),
        ],
        Panel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              FilledButton.icon(
                onPressed: isBusy || _spaces.isEmpty ? null : _choose,
                icon: const Icon(LucideIcons.fileUp, size: 16),
                label: Text(isBusy ? texts.reading : texts.chooseFile),
              ),
              FailureLine(failure),
            ],
          ),
        ),
      ],
    );
  }
}
