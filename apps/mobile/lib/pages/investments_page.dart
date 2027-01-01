import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/add_worth_page.dart';
import 'package:richebutler/pages/asset_page.dart';
import 'package:richebutler/pages/holding_page.dart';
import 'package:richebutler/pages/investment_files_page.dart';
import 'package:richebutler/pages/stock_forms.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/providers/wealth_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/wealth_look.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler/widgets/space_pills.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler/widgets/worth_chart.dart';
import 'package:richebutler_api/api.dart' show Asset, Holding, HoldingKind, Portfolio, SpaceRole;

/// One thing in the list, whether it is a fund, a stock or something typed in by hand.
typedef _Entry = ({String kind, int tint, int value, bool isOver, Widget row});

/// Everything that is invested in one list: what it is worth, what was gained, and what it is made of.
class InvestmentsPage extends ConsumerStatefulWidget {
  const InvestmentsPage({super.key});

  @override
  ConsumerState<InvestmentsPage> createState() => _InvestmentsPageState();
}

class _InvestmentsPageState extends ConsumerState<InvestmentsPage> {
  String? _spaceId;
  bool _showsOver = false;

  _Entry _holding(Texts texts, Holding item) {
    final look = holdingLook(texts, item.kind);
    final isStock = item.kind == HoldingKind.stock;
    final isHeld = item.units > 0;
    return (
      kind: look.label,
      tint: look.tint,
      value: item.value,
      isOver: !isHeld,
      row: WealthRow(
        icon: look.icon,
        tint: look.tint,
        name: item.name,
        about: [item.account, ?item.holder, if (item.folio.isNotEmpty) texts.folioEnding(item.folio)],
        value: item.value,
        note: isHeld && item.gain != null ? _gain(item.gain, item.invested) : null,
        onTap: () => openPage(context, HoldingPage(item.id, name: item.name, isStock: isStock)),
      ),
    );
  }

  _Entry _asset(Texts texts, Asset item) {
    final look = assetLook(texts, item.kind);
    return (
      kind: look.label,
      tint: look.tint,
      value: item.value,
      isOver: item.closedOn != null,
      row: WealthRow(
        icon: look.icon,
        tint: look.tint,
        name: item.name,
        about: [
          ?item.provider,
          ?item.holder,
          if (item.closedOn case final day?)
            texts.closedOnText(dayText(texts, day))
          else if (item.maturesOn case final day?)
            texts.maturesOnText(dayText(texts, day))
          else
            texts.valuedOn(dayText(texts, item.valueDate)),
        ],
        value: item.value,
        note: item.gain != null && item.closedOn == null ? _gain(item.gain, item.invested) : null,
        onTap: () => openPage(context, AssetPage(item.accountId, name: item.name)),
      ),
    );
  }

  Widget _gain(int? gain, int? invested) => Gain(gain: gain, invested: invested, style: context.styles.bodySmall);

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final spaces = ref.watch(signedInProvider).me.spaces;
    final canAdd = spaces.any((space) => space.role != SpaceRole.viewer);
    final portfolio = ref.watch(portfolioProvider(_spaceId));
    final assets = ref.watch(assetsProvider);
    final error = portfolio.error ?? assets.error;
    final entries = [
      for (final item in portfolio.value?.holdings ?? const <Holding>[]) _holding(texts, item),
      for (final item in assets.value ?? const <Asset>[])
        if (!item.kind.isLoan && (_spaceId == null || item.spaceId == _spaceId)) _asset(texts, item),
    ]..sort((a, b) => b.value.compareTo(a.value));
    final (now, over) = (
      entries.where((entry) => !entry.isOver).toList(),
      entries.where((entry) => entry.isOver).toList(),
    );
    final stocks = [
      for (final item in portfolio.value?.holdings ?? const <Holding>[])
        if (item.kind == HoldingKind.stock && item.units > 0 && item.canEdit) item,
    ];
    // Shown together, so the total never appears without its parts.
    final value = assets.hasValue ? portfolio.value : null;
    return SectionPage(
      title: texts.investments,
      error: value == null ? null : error,
      onRefresh: () {
        ref
          ..invalidate(worthHistoryProvider)
          ..invalidate(assetsProvider);
        return ref.refresh(portfolioProvider(_spaceId).future);
      },
      children: [
        if (canAdd)
          Row(
            spacing: 12,
            children: [
              Expanded(
                child: Tooltip(
                  message: texts.importInvestments,
                  child: OutlinedButton.icon(
                    onPressed: () => openForm<void>(context, const InvestmentFilesPage()),
                    icon: const Icon(LucideIcons.fileUp, size: 16),
                    label: Text(texts.importWord),
                  ),
                ),
              ),
              Expanded(
                child: Tooltip(
                  message: texts.addInvestment,
                  child: FilledButton.icon(
                    onPressed: () => openForm<void>(context, const AddWorthPage()),
                    icon: const Icon(LucideIcons.plus, size: 16),
                    label: Text(texts.add),
                  ),
                ),
              ),
            ],
          ),
        if (spaces.length > 1) SpacePills(chosen: _spaceId, onChosen: (id) => setState(() => _spaceId = id)),
        if (value == null && error != null)
          Problem(
            text: failureText(texts, error),
            onRetry: () => ref
              ..invalidate(assetsProvider)
              ..invalidate(portfolioProvider(_spaceId)),
          )
        else if (value == null) ...const [Skeleton(height: 160), Skeleton(height: 240)] else if (entries.isEmpty)
          Panel(
            child: Message(
              icon: LucideIcons.trendingUp,
              title: texts.investmentsEmpty,
              text: canAdd ? texts.investmentsEmptyText : texts.investmentsViewer,
            ),
          )
        else ...[
          _Overall(value),
          WorthChart(spaceId: _spaceId, isInvested: true),
          if (_parts(now) case final parts when parts.length > 1) ShareSection(title: texts.madeOf, parts: parts),
          if (now.isNotEmpty)
            Section(
              title: texts.investments,
              action: stocks.isEmpty
                  ? null
                  : TextButton(
                      onPressed: () => openForm<void>(context, PricesForm(stocks)),
                      child: Text(texts.updatePrices),
                    ),
              children: [for (final entry in now) entry.row],
            ),
          if (over.isNotEmpty)
            Section(
              title: texts.soldOrClosed,
              action: TextButton(
                onPressed: () => setState(() => _showsOver = !_showsOver),
                child: Text(_showsOver ? texts.showLess : texts.showAll('${over.length}')),
              ),
              children: [
                if (_showsOver)
                  for (final entry in over) entry.row,
              ],
            ),
          Text(
            [
              if (value.holdings.any((item) => item.kind == HoldingKind.fund))
                value.dailyPrices ? texts.fundsDaily : texts.fundsStatement,
              if (stocks.isNotEmpty) texts.stocksTyped,
              texts.gainNote,
            ].map((text) => text.trim()).join(' '),
            style: context.styles.bodySmall,
          ),
        ],
      ],
    );
  }

  List<({String label, int value, int tint})> _parts(List<_Entry> entries) {
    final sums = <String, ({String label, int value, int tint})>{};
    for (final entry in entries) {
      final before = sums[entry.kind]?.value ?? 0;
      sums[entry.kind] = (label: entry.kind, value: before + entry.value, tint: entry.tint);
    }
    return sums.values.toList();
  }
}

class _Overall extends StatelessWidget {
  const _Overall(this.portfolio);

  final Portfolio portfolio;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final Portfolio(:value, :gain, :invested, :yearlyReturn) = portfolio;
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(texts.investedWorth, style: context.styles.bodyMedium!.copyWith(color: context.colors.muted)),
          const SizedBox(height: 4),
          HeroAmount(value),
          Gain(gain: gain, invested: invested),
          const SizedBox(height: 8),
          Facts([
            (texts.putIn, invested == null ? Facts.words(context, texts.notKnown) : Facts.amount(context, invested)),
            if (portfolio.holdings.isNotEmpty) (texts.fundsYear, YearlyReturn(yearlyReturn)),
          ]),
        ],
      ),
    );
  }
}
