import 'dart:convert';
import 'dart:math';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/insights_provider.dart';
import 'package:richebutler/providers/look_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/services/dashboard_layout.dart';
import 'package:richebutler/services/transaction_filter.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/dashboard_look.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/plot.dart';
import 'package:richebutler_api/api.dart' hide Category;

/// What counts for every card of a page.
typedef DashboardScope = ({
  DashboardPeriod period,

  /// Empty for all of them.
  String? spaceId,

  /// Every category the page can show, whether a card has it or not. They decide about the colours.
  List<String> categories,
});

/// The question of a card, as it is sent.
String questionOf(DashboardCard card, DashboardScope scope) => jsonEncode(
  CardQuestionInput(
    card: CardQueryInput(
      source_: card.source_,
      measure: card.measure,
      group: card.group,
      split: card.split,
      categories: card.categories,
      tags: card.tags,
      accounts: card.accounts,
      search: card.search.trim(),
      limit: card.limit,
    ),
    period: card.period ?? scope.period,
    space: scope.spaceId ?? 'all',
    today: Day.today(),
    compare: card.compare,
  ),
);

/// One card, as wide as its place and as high as what is in it.
class DashboardCardView extends ConsumerStatefulWidget {
  const DashboardCardView({required this.card, required this.scope, this.action, this.isStill = false, super.key});

  final DashboardCard card;
  final DashboardScope scope;

  /// At the end of its title, while the page is changed.
  final Widget? action;

  /// Whether taps do nothing, because the page is being changed.
  final bool isStill;

  @override
  ConsumerState<DashboardCardView> createState() => _DashboardCardViewState();
}

class _DashboardCardViewState extends ConsumerState<DashboardCardView> {
  bool _asTable = false;

  /// The last answer with the card it belongs to. It stays while the next one is on its way.
  (DashboardCard, CardData)? _shown;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final card = widget.card;
    final title = titleOf(texts, card);
    final isNote = card.source_ == CardSource.text;
    final provider = cardDataProvider(questionOf(card, widget.scope));
    final answer = isNote ? null : ref.watch(provider);
    final isFailed = answer != null && answer.hasError && !answer.isLoading && !answer.hasValue;
    if (answer?.value case final data?) _shown = (card, data);
    if (isNote || isFailed) _shown = null;
    final shown = _shown;
    final canSwitch =
        !isNote && !widget.isStill && card.look != CardLook.table && card.look != CardLook.number && shown != null;

    return Panel(
      padding: const EdgeInsets.fromLTRB(Sizes.side, 4, 8, 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 40),
            child: Row(
              children: [
                Expanded(child: Heading(title, style: context.styles.titleSmall)),
                if (canSwitch && shown.$2.labels.isNotEmpty)
                  IconButton(
                    tooltip: '${_asTable ? texts.chartWord : texts.tableLook}: $title',
                    onPressed: () => setState(() => _asTable = !_asTable),
                    icon: Icon(
                      _asTable ? lookOfCard(texts, card.look).icon : LucideIcons.table2,
                      size: 16,
                      color: context.colors.muted,
                    ),
                  ),
                ?widget.action,
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.only(right: 8),
            child: isNote
                ? Text(card.text.isEmpty ? texts.nothingWritten : card.text, style: context.styles.bodyMedium)
                : isFailed
                ? Problem(text: failureText(texts, answer.error!), onRetry: () => ref.invalidate(provider))
                : shown == null
                ? Skeleton(height: card.look == CardLook.number ? 56 : 160)
                : _Content(
                    card: shown.$1,
                    data: shown.$2,
                    look: _asTable && !widget.isStill ? CardLook.table : shown.$1.look,
                    title: title,
                    scope: widget.scope,
                    isStill: widget.isStill,
                  ),
          ),
        ],
      ),
    );
  }
}

class _Content extends ConsumerStatefulWidget {
  const _Content({
    required this.card,
    required this.data,
    required this.look,
    required this.title,
    required this.scope,
    required this.isStill,
  });

  final DashboardCard card;
  final CardData data;
  final CardLook look;
  final String title;
  final DashboardScope scope;
  final bool isStill;

  @override
  ConsumerState<_Content> createState() => _ContentState();
}

class _ContentState extends ConsumerState<_Content> {
  /// The column or point that is touched.
  int? _chosen;

  DashboardCard get _card => widget.card;
  CardData get _data => widget.data;

  @override
  void didUpdateWidget(_Content old) {
    super.didUpdateWidget(old);
    if (old.data != widget.data) _chosen = null;
  }

  List<String> get _names => [for (final series in _data.series) series.name ?? ''];

  int _sumAt(int index) => _data.series.fold(0, (sum, series) => sum + series.values[index]);

  /// What is left over is grey, and a single one has the main colour.
  List<Color> _colorsOf(List<String> names) {
    final colors = context.colors;
    if (names.length < 2) return [for (final _ in names) colors.accent];
    final slots = slotsOf(names, widget.scope.categories);
    return [for (final name in names) slots[name] == null ? colors.fieldLine : colors.series[slots[name]!]];
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final numbers = CardNumbers(
      texts,
      _data.unit,
      isHidden: ref.watch(lookProvider.select((look) => look.hidesAmounts)),
    );
    final small = context.styles.bodySmall!;
    final compared = _card.compare ? _compared(texts, numbers) : null;
    if (widget.look == CardLook.number) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(numbers.full(_data.total), style: context.styles.headlineMedium),
          ),
          Text(compared ?? rangeText(texts, _data.from, _data.to), style: small),
        ],
      );
    }
    if (_data.series.every((series) => series.values.every((value) => value == 0))) {
      return Text(texts.nothingForTime, style: context.styles.bodyMedium!.copyWith(color: context.colors.muted));
    }
    if (widget.look == CardLook.table) return _Table(widget, numbers);
    final Widget body = switch (widget.look) {
      CardLook.donut => _ring(texts, numbers),
      CardLook.bars => _bars(texts, numbers),
      _ => _plot(texts, numbers),
    };
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 6,
      children: [
        if (compared != null) Text(compared, style: small),
        body,
        if (widget.look != CardLook.donut && _data.series.length > 1)
          Wrap(
            spacing: 14,
            runSpacing: 4,
            children: [
              for (final (index, color) in _colorsOf(_names).indexed)
                _LegendName(
                  color,
                  seriesOf(texts, _card, _names[index]),
                  // What is touched is read here, so no finger lies on it.
                  value: _chosen == null ? null : numbers.full(_data.series[index].values[_chosen!]),
                ),
            ],
          ),
      ],
    );
  }

  String? _compared(Texts texts, CardNumbers numbers) {
    final before = _data.before;
    if (before == null) return null;
    final difference = _data.total - before.total;
    final when = rangeText(texts, before.from, before.to);
    return difference == 0
        ? texts.sameAsTime(when)
        : texts.differsFrom(numbers.full(difference.abs()), difference > 0 ? texts.moreWord : texts.lessWord, when);
  }

  Widget _plot(Texts texts, CardNumbers numbers) {
    final isStacked = _card.split != null && widget.look != CardLook.line;
    final colors = _colorsOf(_names);
    final chosen = _chosen;
    final canAdd = _data.series.length == 1 || isStacked;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 4,
      children: [
        // Its place is always there, so the chart does not move under the finger.
        Text(
          chosen == null
              ? rangeText(texts, _data.from, _data.to)
              : [labelOf(texts, _card, _data.labels[chosen]), if (canAdd) numbers.full(_sumAt(chosen))].join(': '),
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: context.styles.bodySmall,
        ),
        Plot(
          title: texts.asChart(widget.title),
          kind: switch (widget.look) {
            CardLook.line => PlotKind.line,
            CardLook.area => PlotKind.area,
            _ => PlotKind.columns,
          },
          labels: [for (final label in _data.labels) labelOf(texts, _card, label, isShort: true)],
          series: [for (final (index, series) in _data.series.indexed) (color: colors[index], values: series.values)],
          isStacked: isStacked,
          // What something is worth hardly moves against zero, so a line about it may start higher.
          startsAtZero: _card.source_ != CardSource.netWorth || widget.look == CardLook.columns,
          axisText: numbers.axis,
          height: (_card.h * 30.0).clamp(160, 320),
          onChosen: (index) => setState(() => _chosen = index),
        ),
      ],
    );
  }

  Widget _ring(Texts texts, CardNumbers numbers) {
    final colors = _colorsOf(_data.labels);
    final values = _data.series.first.values;
    final ring = Ring(
      title: texts.asChart(widget.title),
      parts: [for (final (index, value) in values.indexed) (color: colors[index], value: value)],
    );
    final legend = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 4,
      children: [
        for (final (index, label) in _data.labels.indexed)
          WithEnd(
            end: Text(numbers.full(values[index]), style: context.styles.labelMedium),
            child: _LegendName(colors[index], labelOf(texts, _card, label)),
          ),
      ],
    );
    // Next to the ring there is no room for larger text.
    return MediaQuery.textScalerOf(context).scale(10) > 12
        ? Column(spacing: 12, children: [ring, legend])
        : Row(
            spacing: 16,
            children: [
              ring,
              Expanded(child: legend),
            ],
          );
  }

  Widget _bars(Texts texts, CardNumbers numbers) {
    final sums = [for (var index = 0; index < _data.labels.length; index++) _sumAt(index)];
    final highest = sums.fold(1, (most, sum) => max(most, sum.abs()));
    final colors = _colorsOf(_names);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final (index, label) in _data.labels.indexed)
          InkWell(
            borderRadius: BorderRadius.circular(Sizes.control),
            onTap: switch (widget.isStill ? null : _filterOf(label)) {
              null => null,
              final filter => () {
                ref.read(homeTabProvider.notifier).openTransactions(filter);
                Navigator.of(context).popUntil((route) => route.isFirst);
              },
            },
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 6),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                spacing: 4,
                children: [
                  WithEnd(
                    end: Text(numbers.full(sums[index]), style: context.styles.titleSmall),
                    child: Text(
                      labelOf(texts, _card, label),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: context.styles.bodyMedium,
                    ),
                  ),
                  ExcludeSemantics(
                    child: ClipRRect(
                      borderRadius: const BorderRadius.horizontal(right: Radius.circular(4)),
                      child: LayoutBuilder(
                        builder: (context, size) => Row(
                          children: [
                            for (final (place, series) in _data.series.indexed)
                              if (series.values[index] != 0)
                                Flexible(
                                  flex: 0,
                                  child: Container(
                                    width: max(2, series.values[index].abs() / highest * size.maxWidth - 2),
                                    height: 8,
                                    margin: const EdgeInsets.only(right: 2),
                                    color: colors[place],
                                  ),
                                ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
      ],
    );
  }

  /// The transactions behind a row, when the filters of that page can say which those are.
  TransactionFilter? _filterOf(String label) {
    final group = _card.group;
    final isListed = label != leftOver && const {CardGroup.category, CardGroup.payee, CardGroup.tag}.contains(group);
    final isFiltered =
        _card.accounts.isNotEmpty ||
        _card.search.isNotEmpty ||
        (group != CardGroup.category && _card.categories.isNotEmpty) ||
        (group != CardGroup.tag && _card.tags.isNotEmpty);
    if (!isListed || isFiltered || _card.measure == CardMeasure.kept) return null;
    return TransactionFilter(
      search: group == CardGroup.payee ? label : '',
      spaceId: widget.scope.spaceId,
      type: _card.measure == CardMeasure.received ? EntryTypeFilter.income : EntryTypeFilter.expense,
      period: (from: Day(_data.from), to: Day(_data.to)),
      categories: {if (group == CardGroup.category) label},
      tags: {if (group == CardGroup.tag) label},
    );
  }
}

/// A colour and what it stands for.
class _LegendName extends StatelessWidget {
  const _LegendName(this.color, this.name, {this.value});

  final Color color;
  final String name;
  final String? value;

  @override
  Widget build(BuildContext context) => Row(
    mainAxisSize: MainAxisSize.min,
    spacing: 6,
    children: [
      Container(
        width: 10,
        height: 10,
        decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(3)),
      ),
      Flexible(
        child: Text(
          value == null ? name : '$name $value',
          maxLines: 2,
          overflow: TextOverflow.ellipsis,
          style: context.styles.bodySmall,
        ),
      ),
    ],
  );
}

/// The same numbers in rows. Wide ones can be pushed to the side, and of long ones the first rows show.
class _Table extends StatefulWidget {
  const _Table(this.content, this.numbers);

  final _Content content;
  final CardNumbers numbers;

  @override
  State<_Table> createState() => _TableState();
}

class _TableState extends State<_Table> {
  static const _first = 12;

  bool _showsAll = false;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final _Table(:content, :numbers) = widget;
    final (card, data) = (content.card, content.data);
    final hasNames = data.series.length > 1 || data.series.firstOrNull?.name != null;
    final hasTotal = hasNames && card.measure != CardMeasure.average && card.source_ == CardSource.entries;
    // Rows of time read best with the newest first.
    final isNewestFirst =
        card.source_ == CardSource.netWorth || (isTime(card.group) && card.group != CardGroup.weekday);
    final places = [for (var index = 0; index < data.labels.length; index++) index];
    final order = isNewestFirst ? places.reversed : places;
    // A few more than that are not worth a button.
    final isLong = order.length > _first + 3;
    final muted = context.styles.bodySmall!;
    Widget cell(String text, TextStyle style, {bool isName = false}) => Padding(
      padding: EdgeInsets.fromLTRB(isName ? 0 : 12, 7, 0, 7),
      child: isName
          ? ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 160),
              child: Text(text, maxLines: 2, overflow: TextOverflow.ellipsis, style: style),
            )
          : Text(text, textAlign: TextAlign.right, style: style),
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        LayoutBuilder(
          builder: (context, size) => SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: ConstrainedBox(
              constraints: BoxConstraints(minWidth: size.maxWidth),
              child: Table(
                defaultColumnWidth: const IntrinsicColumnWidth(flex: 1),
                defaultVerticalAlignment: TableCellVerticalAlignment.middle,
                border: TableBorder(horizontalInside: BorderSide(color: context.colors.line)),
                children: [
                  if (hasNames)
                    TableRow(
                      children: [
                        const SizedBox.shrink(),
                        for (final series in data.series) cell(seriesOf(texts, card, series.name ?? ''), muted),
                        if (hasTotal) cell(texts.totalWord, muted),
                      ],
                    ),
                  for (final index in isLong && !_showsAll ? order.take(_first) : order)
                    TableRow(
                      children: [
                        cell(labelOf(texts, card, data.labels[index]), context.styles.labelMedium!, isName: true),
                        for (final series in data.series)
                          cell(numbers.full(series.values[index]), context.styles.labelMedium!),
                        if (hasTotal)
                          cell(
                            numbers.full(data.series.fold(0, (sum, series) => sum + series.values[index])),
                            context.styles.labelMedium!.copyWith(fontWeight: FontWeight.w700),
                          ),
                      ],
                    ),
                ],
              ),
            ),
          ),
        ),
        if (isLong)
          TextButton(
            onPressed: () => setState(() => _showsAll = !_showsAll),
            child: Text(_showsAll ? texts.showLess : texts.showAll('${order.length}')),
          ),
      ],
    );
  }
}
