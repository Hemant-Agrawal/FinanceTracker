import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/asset_forms.dart';
import 'package:richebutler/pages/brokers_page.dart';
import 'package:richebutler/pages/investment_files_page.dart';
import 'package:richebutler/pages/stock_forms.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/wealth_look.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart' show AssetKind;

/// Asks what it is first, and then only what fits that.
class AddWorthPage extends ConsumerWidget {
  const AddWorthPage({this.isLoan = false, super.key});

  /// Loans come first then, and stocks are left out.
  final bool isLoan;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final features = ref.watch(signedInProvider).me.features;
    Widget row(IconData icon, int tint, String label, Widget form, [String? about]) => ListTile(
      leading: IconTile(icon: icon, tint: tint),
      title: Text(label, style: context.styles.titleSmall),
      subtitle: about == null ? null : Text(about, style: context.styles.bodySmall),
      onTap: () async {
        final navigator = Navigator.of(context);
        final isAdded = await openForm<bool>(context, form);
        if ((isAdded ?? false) && context.mounted) navigator.pop();
      },
    );
    Widget group(String title, List<AssetKind> kinds) => Section(
      title: title,
      children: [
        for (final kind in kinds)
          row(
            assetLook(texts, kind).icon,
            assetLook(texts, kind).tint,
            assetLook(texts, kind).label,
            AddAssetForm(kind),
          ),
      ],
    );
    final loans = group(texts.groupOwe, loanKinds);
    final groups = [
      if (isLoan)
        loans
      else
        Section(
          title: texts.worthStocks,
          children: [
            row(LucideIcons.chartCandlestick, 3, texts.addStockByHand, const NewStockForm(), texts.kindStocks),
            row(LucideIcons.fileUp, 0, texts.importInvestments, const InvestmentFilesPage(), texts.fromFiles),
            if (features['brokers'] ?? false)
              row(LucideIcons.plug, 1, texts.connectBroker, const BrokersPage(), texts.fromTheBroker),
          ],
        ),
      for (final (title, kinds) in ownedKinds(texts)) group(title, kinds),
      if (!isLoan) loans,
    ];
    return Scaffold(
      appBar: AppBar(leading: const CloseButton(), title: BarTitle(texts.whatToAdd)),
      body: SafeArea(
        top: false,
        child: ListView.separated(
          padding: const EdgeInsets.all(Sizes.side),
          itemCount: groups.length,
          separatorBuilder: (_, _) => const SizedBox(height: Sizes.gap),
          itemBuilder: (_, index) => groups[index],
        ),
      ),
    );
  }
}
