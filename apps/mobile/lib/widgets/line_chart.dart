import 'dart:math';

import 'package:material_ui/material_ui.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/widgets/amount.dart';

typedef ChartPoint = ({String label, int value});

/// One line over time. Touching it reads out the nearest value above it. The same as in the browser.
class LineChart extends StatefulWidget {
  const LineChart({required this.title, required this.points, required this.caption, super.key});

  /// What it shows, for screen readers.
  final String title;
  final List<ChartPoint> points;

  /// Shown while nothing is touched.
  final Widget caption;

  @override
  State<LineChart> createState() => _LineChartState();
}

class _LineChartState extends State<LineChart> {
  int? _chosen;

  void _read(Offset place, double width) {
    final last = widget.points.length - 1;
    setState(() => _chosen = (place.dx / width * last).round().clamp(0, last));
  }

  void _leave() => setState(() => _chosen = null);

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final point = switch (_chosen) {
      final index? when index < widget.points.length => widget.points[index],
      _ => null,
    };
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (point == null)
          widget.caption
        else
          AmountText((show) => '${point.label}: ${show(point.value)}', style: context.styles.bodySmall),
        const SizedBox(height: 8),
        Semantics(
          image: true,
          label: widget.title,
          child: LayoutBuilder(
            builder: (context, size) => GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTapDown: (touch) => _read(touch.localPosition, size.maxWidth),
              onTapUp: (_) => _leave(),
              onTapCancel: _leave,
              // Up and down still scrolls the page.
              onHorizontalDragStart: (touch) => _read(touch.localPosition, size.maxWidth),
              onHorizontalDragUpdate: (touch) => _read(touch.localPosition, size.maxWidth),
              onHorizontalDragEnd: (_) => _leave(),
              onHorizontalDragCancel: _leave,
              child: CustomPaint(
                size: Size(size.maxWidth, 128),
                painter: _Line(
                  values: [for (final point in widget.points) point.value],
                  chosen: point == null ? null : _chosen,
                  colors: colors,
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }
}

class _Line extends CustomPainter {
  const _Line({required this.values, required this.chosen, required this.colors});

  final List<int> values;
  final int? chosen;
  final AppColors colors;

  @override
  void paint(Canvas canvas, Size size) {
    if (values.length < 2) return;
    // Zero is part of the picture as soon as something is below it.
    final hasDebt = values.any((value) => value < 0);
    final low = [...values, if (hasDebt) 0].reduce(min);
    final high = [...values, if (hasDebt) 0].reduce(max);
    const edge = 6.0;
    double x(int index) => index / (values.length - 1) * size.width;
    double y(int value) =>
        high == low ? size.height / 2 : edge + (1 - (value - low) / (high - low)) * (size.height - 2 * edge);
    final thin = Paint()..strokeWidth = 1;
    if (low < 0) {
      for (var start = 0.0; start < size.width; start += 8) {
        canvas.drawLine(Offset(start, y(0)), Offset(min(start + 4, size.width), y(0)), thin..color = colors.loss);
      }
    }
    final line = Path()..moveTo(0, y(values.first));
    for (final (index, value) in values.indexed.skip(1)) {
      line.lineTo(x(index), y(value));
    }
    canvas.drawPath(
      line,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2
        ..strokeJoin = StrokeJoin.round
        ..color = colors.accent,
    );
    if (chosen case final index?) {
      canvas.drawLine(Offset(x(index), 0), Offset(x(index), size.height), thin..color = colors.fieldLine);
    }
  }

  @override
  bool shouldRepaint(_Line old) => old.values != values || old.chosen != chosen || old.colors != colors;
}
