import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/add_worth_page.dart';
import 'package:richebutler/pages/asset_page.dart';
import 'package:richebutler/pages/holding_page.dart';
import 'package:richebutler/pages/investment_files_page.dart';
import 'package:richebutler/pages/stock_forms.dart';
import 'package:richebutler/providers/look_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/providers/wealth_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/account_look.dart';
import 'package:richebutler/utils/broker_look.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/wealth_look.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler/widgets/space_pills.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler/widgets/worth_chart.dart';
import 'package:richebutler_api/api.dart'
    show AccountHolds, AccountKind, Asset, Holding, HoldingKind, InvestmentCategory, Portfolio, SpaceRole;

/// One thing in the list, whether it is a fund, a stock or something typed in by hand.
typedef _Entry = ({AccountHolds kind, int value, bool isOver, Widget row});

/// Everything that is invested, by category: what it is worth, what was gained, and every single one inside.
class InvestmentsPage extends ConsumerStatefulWidget {
  const InvestmentsPage({this.startWith, super.key});

  /// The category that is open at first.
  final AccountHolds? startWith;

  @override
  ConsumerState<InvestmentsPage> createState() => _InvestmentsPageState();
}

class _InvestmentsPageState extends ConsumerState<InvestmentsPage> {
  String? _spaceId;
  late final _open = {?widget.startWith};
  final _withOver = <AccountHolds>{};

  _Entry _holding(Texts texts, Holding item) {
    final look = holdingLook(texts, item.kind);
    final isStock = item.kind == HoldingKind.stock;
    final isHeld = item.units > 0;
    final broker = item.broker == null ? null : brokerLook(texts, item.broker!);
    final isHidden = ref.watch(lookProvider.select((look) => look.hidesAmounts));
    final units = isHidden ? '••••' : fineText(item.units, least: isStock ? 0 : 3);
    return (
      kind: isStock ? AccountHolds.stock : AccountHolds.fund,
      value: item.value,
      isOver: !isHeld,
      row: WealthRow(
        icon: look.icon,
        tint: look.tint,
        name: item.name,
        about: [
          ?item.provider,
          broker?.name ?? item.account,
          ?item.holder,
          if (isHeld) '$units ${isStock ? texts.sharesWord : texts.unitsWord}',
          if (item.folio.isNotEmpty) texts.folioEnding(item.folio),
        ],
        value: item.value,
        note: isHeld && item.gain != null ? _gain(item.gain, item.invested) : null,
        onTap: () => openPage(context, HoldingPage(item.id, name: item.name, isStock: isStock)),
      ),
    );
  }

  _Entry _asset(Texts texts, Asset item) {
    final look = assetLook(texts, item.kind);
    return (
      kind: AccountHolds.fromJson(item.kind.toJson())!,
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
          if (_parts(texts, value) case final parts when parts.length > 1)
            ShareSection(title: texts.madeOf, parts: parts),
          Section(
            title: texts.investments,
            action: stocks.isEmpty
                ? null
                : TextButton(
                    onPressed: () => openForm<void>(context, PricesForm(stocks)),
                    child: Text(texts.updatePrices),
                  ),
            children: [for (final category in value.categories) _category(texts, category, entries)],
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

  List<({String label, int value, int tint})> _parts(Texts texts, Portfolio portfolio) => [
    for (final InvestmentCategory(:kind, :count, :value) in portfolio.categories)
      if (count > 0)
        if (lookOfKind(texts, AccountKind.investment, kind) case final look)
          (label: look.label, value: value, tint: look.tint),
  ];

  /// One category, which opens to show what is in it. What was sold or closed comes last, once someone asks for it.
  Widget _category(Texts texts, InvestmentCategory category, List<_Entry> entries) {
    final kind = category.kind;
    final all = entries.where((entry) => entry.kind == kind);
    final over = all.where((entry) => entry.isOver).length;
    final showsOver = category.count == 0 || _withOver.contains(kind);
    final isOpen = _open.contains(kind);
    void toggle(Set<AccountHolds> set) => setState(() => set.contains(kind) ? set.remove(kind) : set.add(kind));
    final items = [
      for (final entry in all)
        if (showsOver || !entry.isOver) entry.row,
      if (over > 0 && category.count > 0)
        TextButton(
          onPressed: () => toggle(_withOver),
          child: Text(showsOver ? texts.showLess : '${texts.soldOrClosed} ($over)'),
        ),
    ];
    // Open, the row and its list share one background, and the list stands in from the left.
    return Material(
      color: isOpen ? context.colors.hover : Colors.transparent,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _CategoryRow(category, isOpen: isOpen, onTap: () => toggle(_open)),
          if (isOpen)
            Padding(
              padding: const EdgeInsets.fromLTRB(24, 0, 12, 12),
              child: Material(
                color: context.colors.surface,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                  side: BorderSide(color: context.colors.line),
                ),
                clipBehavior: Clip.antiAlias,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    for (final (index, item) in items.indexed) ...[if (index > 0) const Divider(), item],
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
}

/// A category with its value, what was put in, its yearly return and its gain.
class _CategoryRow extends StatelessWidget {
  const _CategoryRow(this.category, {required this.isOpen, required this.onTap});

  final InvestmentCategory category;
  final bool isOpen;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final InvestmentCategory(:kind, :count, :value, :invested, :gain, :yearlyReturn) = category;
    final look = lookOfKind(texts, AccountKind.investment, kind);
    final small = context.styles.bodySmall!;
    return Semantics(
      button: true,
      expanded: isOpen,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 10),
          child: Row(
            spacing: 12,
            children: [
              IconTile(icon: look.icon, tint: look.tint),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    WithEnd(
                      end: Amount(value, format: AmountFormat.total, style: context.styles.titleSmall),
                      child: Text(look.label, style: context.styles.titleSmall),
                    ),
                    // One after the other, so that they also fit with large text.
                    Wrap(
                      spacing: 10,
                      children: [
                        Text(count == 0 ? texts.soldOrClosed : texts.heldCount('$count'), style: small),
                        if (invested != null && count > 0)
                          Wrap(
                            spacing: 4,
                            children: [
                              Text(texts.putIn, style: small),
                              Amount(invested, format: AmountFormat.total, style: small),
                            ],
                          ),
                        if (gain != null && count > 0) Gain(gain: gain, invested: invested, style: small),
                        if (yearlyReturn != null) Text('XIRR ${returnText(yearlyReturn)}', style: small),
                      ],
                    ),
                  ],
                ),
              ),
              Icon(isOpen ? LucideIcons.chevronDown : LucideIcons.chevronRight, size: 16, color: context.colors.muted),
            ],
          ),
        ),
      ),
    );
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
