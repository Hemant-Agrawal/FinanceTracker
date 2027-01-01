import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/wealth_provider.dart';
import 'package:richebutler/services/wealth_service.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/line_chart.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart' show ChartRange, NetWorthPoint;

/// What everything was worth over time, with a choice of how far back. Nothing until there are two days to compare.
class WorthChart extends ConsumerStatefulWidget {
  const WorthChart({this.spaceId, this.isInvested = false, this.accountId, this.holdingId, this.title, super.key});

  /// Empty for everything.
  final String? spaceId;

  /// Only what is invested.
  final bool isInvested;
  final String? accountId;
  final String? holdingId;

  /// Empty for the usual one.
  final String? title;

  WorthQuery get _query => (spaceId: spaceId, isInvested: isInvested, accountId: accountId, holdingId: holdingId);

  @override
  ConsumerState<WorthChart> createState() => _WorthChartState();
}

class _WorthChartState extends ConsumerState<WorthChart> {
  ChartRange _range = ChartRange.n1y;

  /// The line stays while another time loads.
  List<NetWorthPoint>? _shown;

  @override
  void didUpdateWidget(WorthChart old) {
    super.didUpdateWidget(old);
    if (old._query != widget._query) _shown = null;
  }

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final history = ref.watch(worthHistoryProvider((widget._query, _range)));
    final points = history.value ?? _shown;
    _shown = points;
    if (points == null || points.length < 2) return const SizedBox.shrink();
    final shown = [
      for (final point in points) (label: Day(point.date).full(texts.localeName), value: point.owned - point.owed),
    ];
    final since = shown.first.label;
    final change = shown.last.value - shown.first.value;
    final muted = context.styles.bodySmall!;
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Heading(widget.title ?? texts.overTime, style: context.styles.titleMedium),
          const SizedBox(height: 4),
          LineChart(
            title: texts.worthSince(since),
            points: shown,
            caption: change == 0
                ? Text(texts.sameAs(since), style: muted)
                : AmountText(
                    (show) =>
                        texts.changeSince(show(change.abs()), change < 0 ? texts.lessWord : texts.moreWord, since),
                    style: muted,
                  ),
          ),
          const SizedBox(height: 8),
          Semantics(
            container: true,
            label: texts.howFarBack,
            child: Row(
              children: [
                for (final (range, label) in [
                  (ChartRange.n1d, texts.range1d),
                  (ChartRange.n1w, texts.range1w),
                  (ChartRange.n1m, texts.range1m),
                  (ChartRange.n6m, texts.range6m),
                  (ChartRange.n1y, texts.range1y),
                  (ChartRange.n5y, texts.range5y),
                  (ChartRange.all, texts.rangeAll),
                ])
                  Expanded(
                    child: _Range(label: label, isOn: range == _range, onTap: () => setState(() => _range = range)),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 8),
          Text(texts.overTimeText, style: muted),
        ],
      ),
    );
  }
}

class _Range extends StatelessWidget {
  const _Range({required this.label, required this.isOn, required this.onTap});

  final String label;
  final bool isOn;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Semantics(
      button: true,
      selected: isOn,
      child: Material(
        color: isOn ? colors.tones.moved : Colors.transparent,
        shape: const StadiumBorder(),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: SizedBox(
            height: 40,
            child: Center(
              child: ShrinkingText(
                label,
                style: context.styles.labelMedium!.copyWith(color: isOn ? colors.accent : colors.muted),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
