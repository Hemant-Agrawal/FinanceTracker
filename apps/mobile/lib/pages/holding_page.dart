import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/history_page.dart';
import 'package:richebutler/pages/holding_tax.dart';
import 'package:richebutler/pages/stock_forms.dart';
import 'package:richebutler/pages/upcoming.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/look_provider.dart';
import 'package:richebutler/providers/wealth_provider.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/broker_look.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/utils/wealth_look.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/projection.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler/widgets/worth_chart.dart';
import 'package:richebutler_api/api.dart' show Holding, HoldingEntry, HoldingKind;

/// One fund or stock: what it is worth, what came of it, and everything that was bought and sold.
class HoldingPage extends ConsumerWidget {
  const HoldingPage(this.holdingId, {required this.name, required this.isStock, super.key});

  final String holdingId;
  final String name;
  final bool isStock;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final portfolio = ref.watch(portfolioProvider(null));
    final item = portfolio.value?.holdings.where((item) => item.id == holdingId).firstOrNull;
    return SectionPage(
      title: item?.name ?? name,
      action: item == null ? null : HistoryButton(id: holdingId, name: item.name),
      error: portfolio.hasValue ? portfolio.error : null,
      onRefresh: () {
        ref
          ..invalidate(worthHistoryProvider)
          ..invalidate(holdingEntriesProvider(holdingId));
        return ref.refresh(portfolioProvider(null).future);
      },
      children: [
        if (item == null)
          if (portfolio.hasError && !portfolio.hasValue)
            Problem(text: failureText(texts, portfolio.error!), onRetry: () => ref.invalidate(portfolioProvider(null)))
          else if (!portfolio.hasValue)
            const Skeleton(height: 200)
          else
            const SizedBox.shrink()
        else ...[
          _Head(item),
          WorthChart(holdingId: holdingId, title: texts.valueOverTime),
          _History(item),
          Upcoming(accountId: item.accountId, spaceId: item.spaceId, canAdd: item.canEdit),
          if (item.units > 0) ...[if (item.invested != null) HoldingTax(item), Projection(value: item.value)],
        ],
      ],
    );
  }
}

/// A number of shares or units. Hidden with the amounts, because with a price it says the same.
class _Units extends ConsumerWidget {
  const _Units(this.units, {required this.isStock, required this.style, this.isChange = false});

  final int units;
  final bool isStock;

  /// Bought or sold, so with a sign and a word.
  final bool isChange;
  final TextStyle? style;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final isHidden = ref.watch(lookProvider.select((look) => look.hidesAmounts));
    final text = isHidden ? '••••' : fineText(units, least: isStock ? 0 : 3);
    final sign = units < 0 ? minus : '+';
    return Text(
      isChange ? '$sign$text ${isStock ? texts.sharesWord : texts.unitsWord}' : text,
      style: style,
      semanticsLabel: isHidden ? texts.amountHidden : null,
    );
  }
}

class _Head extends StatelessWidget {
  const _Head(this.item);

  final Holding item;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final isStock = item.kind == HoldingKind.stock;
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            [holdingLook(texts, item.kind).label, ?item.holder, item.account].join(', '),
            style: context.styles.bodyMedium,
          ),
          const SizedBox(height: 4),
          HeroAmount(item.value),
          Gain(gain: item.gain, invested: item.invested),
          const SizedBox(height: 8),
          Facts([
            (
              texts.putIn,
              switch (item.invested) {
                null => Facts.words(context, texts.notKnown),
                final invested => Facts.amount(context, invested),
              },
            ),
            (texts.yearlyXirr, YearlyReturn(item.yearlyReturn)),
            (
              isStock ? texts.sharesHeld : texts.unitsHeld,
              _Units(item.units, isStock: isStock, style: context.styles.titleSmall),
            ),
            (texts.priceOn(dayText(texts, item.priceDate)), Facts.words(context, '₹${fineText(item.price, least: 2)}')),
            if (item.provider case final provider?) (texts.provider, Facts.words(context, provider)),
            if (item.broker case final broker?)
              if (brokerLook(texts, broker) case final look?) (texts.brokerName, Facts.words(context, look.name)),
            if (item.isin.isNotEmpty) ('ISIN', Facts.words(context, item.isin)),
            if (item.folio.isNotEmpty) (texts.folio, Facts.words(context, '•••• ${item.folio}')),
          ]),
        ],
      ),
    );
  }
}

/// Every purchase, sale and payout, the newest first. What was added by hand can go again.
class _History extends ConsumerStatefulWidget {
  const _History(this.item);

  final Holding item;

  @override
  ConsumerState<_History> createState() => _HistoryState();
}

class _HistoryState extends ConsumerState<_History> with Sending {
  static const _few = 8;
  bool _showsAll = false;

  Future<void> _remove(Texts texts, HoldingEntry entry) async {
    if (!await confirm(context, title: texts.removeEntry, action: texts.remove) || !mounted) return;
    await send(() => ref.read(changesProvider).wealth((service) => service.removeTrade(widget.item.id, entry.id)));
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final item = widget.item;
    final isStock = item.kind == HoldingKind.stock;
    final provider = holdingEntriesProvider(item.id);
    final entries = ref.watch(provider);
    final rows = entries.value ?? const <HoldingEntry>[];
    return Section(
      title: texts.transactions,
      action: rows.length <= _few
          ? null
          : TextButton(
              onPressed: () => setState(() => _showsAll = !_showsAll),
              child: Text(_showsAll ? texts.showLess : texts.showAll('${rows.length}')),
            ),
      children: [
        if (isStock && item.canEdit)
          Padding(
            padding: const EdgeInsets.all(Sizes.gap),
            child: OutlinedButton.icon(
              onPressed: () => openForm<void>(context, TradeForm(item)),
              icon: const Icon(LucideIcons.plus, size: 16),
              label: Text(texts.addTrade),
            ),
          ),
        if (failure != null)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: Sizes.side),
            child: FailureLine(failure),
          ),
        if (!entries.hasValue)
          entries.hasError
              ? Problem(text: failureText(texts, entries.error!), onRetry: () => ref.invalidate(provider))
              : const Skeleton(height: 120),
        for (final entry in rows.take(_showsAll ? rows.length : _few))
          _EntryRow(
            entry,
            isStock: isStock,
            onRemove: entry.byHand && item.canEdit && !isBusy ? () => _remove(texts, entry) : null,
          ),
      ],
    );
  }
}

class _EntryRow extends StatelessWidget {
  const _EntryRow(this.entry, {required this.isStock, required this.onRemove});

  final HoldingEntry entry;
  final bool isStock;
  final VoidCallback? onRemove;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final label = tradeLabel(texts, entry.type);
    return Padding(
      padding: EdgeInsets.fromLTRB(Sizes.side, 8, onRemove == null ? Sizes.side : 4, 8),
      child: Row(
        children: [
          Expanded(
            child: WithEnd(
              end: Column(
                crossAxisAlignment: context.hasLargeText ? CrossAxisAlignment.start : CrossAxisAlignment.end,
                children: [
                  if (entry.amount case final amount?) Amount(amount.abs(), style: context.styles.titleSmall),
                  if (entry.units case final units?)
                    _Units(units, isStock: isStock, isChange: true, style: context.styles.bodySmall),
                ],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(label, style: context.styles.titleSmall),
                  Text(
                    [
                      dayText(texts, entry.date),
                      if (entry.text != label && entry.text.isNotEmpty) entry.text,
                    ].join(', '),
                    style: context.styles.bodySmall,
                  ),
                ],
              ),
            ),
          ),
          if (onRemove != null)
            IconButton(tooltip: texts.remove, icon: const Icon(LucideIcons.trash2, size: 18), onPressed: onRemove),
        ],
      ),
    );
  }
}
