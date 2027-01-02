import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/brokers_page.dart';
import 'package:richebutler/pages/file_recognising.dart';
import 'package:richebutler/pages/trades_import_page.dart';
import 'package:richebutler/providers/import_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/phone_files_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/holding_import_parts.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler_api/api.dart' show Account;

/// Brings in funds, demat accounts, passbooks and trades from files. The app finds out which of them a file is.
class InvestmentFilesPage extends ConsumerStatefulWidget {
  const InvestmentFilesPage({super.key});

  @override
  ConsumerState<InvestmentFilesPage> createState() => _InvestmentFilesPageState();
}

class _InvestmentFilesPageState extends ConsumerState<InvestmentFilesPage> with Sending, Recognising {
  Future<void> _choose() => send(() async {
    final texts = Texts.of(context);
    final file = await ref.read(phoneFilesProvider).chooseStatement();
    if (file == null || !mounted) return;
    if (file.isPicture) throw FormProblem(texts.importInvestmentsText);
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      final text = await opener.table(file);
      if (mounted) await openForm<void>(context, TradesImportPage(file: file, text: text));
      return;
    }
    final found = await recognise(file, accounts: const <Account>[]);
    if (found == null || !mounted) return;
    if (!await openInvestments(file, found)) throw FormProblem(texts.notInvestments);
  });

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    // Stays while this page is open, with the file in it.
    ref
      ..watch(statementOpenerProvider(texts.localeName))
      ..watch(accountsProvider);
    Widget how(IconData icon, int tint, String title, String text) => Padding(
      padding: const EdgeInsets.all(Sizes.side),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 12,
        children: [
          IconTile(icon: icon, tint: tint),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: context.styles.titleSmall),
                Text(text, style: context.styles.bodySmall),
              ],
            ),
          ),
        ],
      ),
    );
    return SectionPage(
      title: texts.importInvestments,
      subtitle: texts.importInvestmentsText,
      onRefresh: () =>
          Future.wait([ref.refresh(accountsProvider.future), ref.refresh(pastHoldingImportsProvider.future)]),
      children: [
        Panel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              FilledButton.icon(
                onPressed: isBusy ? null : _choose,
                icon: const Icon(LucideIcons.fileUp, size: 16),
                label: Text(isBusy ? texts.reading : texts.chooseFile),
              ),
              FailureLine(failure),
            ],
          ),
        ),
        if (ref.watch(signedInProvider).me.features['brokers'] ?? false)
          Panel(
            padding: EdgeInsets.zero,
            child: ListTile(
              leading: const IconTile(icon: LucideIcons.plug, tint: 1),
              title: Text(texts.connectBroker, style: context.styles.titleSmall),
              subtitle: Text(texts.fromTheBroker, style: context.styles.bodySmall),
              trailing: const Icon(LucideIcons.chevronRight, size: 18),
              onTap: () => openPage(context, const BrokersPage()),
            ),
          ),
        const PastHoldingImports(),
        Section(
          title: texts.whereFromFiles,
          children: [
            how(LucideIcons.trendingUp, 3, texts.casTitle, texts.casHow),
            how(LucideIcons.landmark, 0, texts.dematTitle, texts.dematHow),
            how(LucideIcons.chartCandlestick, 1, texts.tradesTitle, texts.tradesHow),
          ],
        ),
      ],
    );
  }
}
