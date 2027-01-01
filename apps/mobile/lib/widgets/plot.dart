import 'dart:math';

import 'package:material_ui/material_ui.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';

enum PlotKind { columns, line, area }

/// One line, or one part of each column.
typedef PlotSeries = ({Color color, List<int> values});

/// Columns, lines and areas with an axis on the left and below. Touching it chooses what is nearest.
class Plot extends StatefulWidget {
  const Plot({
    required this.title,
    required this.kind,
    required this.labels,
    required this.series,
    required this.axisText,
    required this.onChosen,
    this.isStacked = false,
    this.startsAtZero = true,
    this.height = 200,
    super.key,
  });

  /// What it shows, for screen readers.
  final String title;
  final PlotKind kind;

  /// Below it. Only as many as there is room for.
  final List<String> labels;
  final List<PlotSeries> series;
  final String Function(num value) axisText;

  /// The place of what is touched, and nothing after it.
  final ValueChanged<int?> onChosen;

  /// Whether the series lie on each other, so the top is their sum.
  final bool isStacked;
  final bool startsAtZero;
  final double height;

  @override
  State<Plot> createState() => _PlotState();
}

class _PlotState extends State<Plot> {
  int? _chosen;

  void _choose(int? index) {
    if (index == _chosen) return;
    setState(() => _chosen = index);
    widget.onChosen(index);
  }

  @override
  Widget build(BuildContext context) => Semantics(
    image: true,
    label: widget.title,
    child: LayoutBuilder(
      builder: (context, size) {
        final measures = _Measures(
          widget,
          Size(size.maxWidth, widget.height),
          context.styles.bodySmall!,
          MediaQuery.textScalerOf(context).clamp(maxScaleFactor: 1.3),
        );
        void read(Offset place) => _choose(measures.indexAt(place.dx));
        return GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTapDown: (touch) => read(touch.localPosition),
          onTapUp: (_) => _choose(null),
          onTapCancel: () => _choose(null),
          // Up and down still scrolls the page.
          onHorizontalDragStart: (touch) => read(touch.localPosition),
          onHorizontalDragUpdate: (touch) => read(touch.localPosition),
          onHorizontalDragEnd: (_) => _choose(null),
          onHorizontalDragCancel: () => _choose(null),
          child: CustomPaint(size: measures.size, painter: _Painter(measures, _chosen, context.colors)),
        );
      },
    ),
  );
}

/// A round number for the lines of an axis: 1, 2 or 5 with zeros.
double roundStep(double step) {
  final power = pow(10, (log(step) / ln10).floor()).toDouble();
  return [1, 2, 5, 10].map((times) => times * power).firstWhere((round) => round >= step * 0.999);
}

/// Where everything is.
class _Measures {
  _Measures(this.plot, this.size, this.style, this.scaler) {
    final tops = <num>[];
    for (var index = 0; index < plot.labels.length; index++) {
      final values = plot.series.map((series) => series.values[index]);
      if (plot.isStacked) {
        tops
          ..add(values.where((value) => value > 0).fold<int>(0, (sum, value) => sum + value))
          ..add(values.where((value) => value < 0).fold<int>(0, (sum, value) => sum + value));
      } else {
        tops.addAll(values);
      }
    }
    final ends = [...tops, if (plot.startsAtZero) 0];
    final (least, most) = (ends.reduce(min), ends.reduce(max));
    final step = max(1, roundStep(max(1, most - least) / 3));
    low = (least / step).floor() * step;
    high = (most / step).ceil() * step;
    if (high == low) high = low + step;
    for (var value = low; value <= high + step / 2; value += step) {
      lines.add((value, _text(plot.axisText(value))));
    }
    left = lines.map((line) => line.$2.width).reduce(max) + 8;
    bottom = size.height - (_text('0').height + 6);
  }

  static const _top = 8.0;
  static const _widest = 90.0;

  final Plot plot;
  final Size size;
  final TextStyle style;
  final TextScaler scaler;
  final List<(num, TextPainter)> lines = [];
  late final num low;
  late num high;
  late final double left;
  late final double bottom;

  TextPainter _text(String text) => TextPainter(
    text: TextSpan(text: text, style: style),
    textDirection: TextDirection.ltr,
    textScaler: scaler,
    maxLines: 1,
    ellipsis: '…',
  )..layout(maxWidth: _widest);

  double get width => size.width - left;
  double get band => width / plot.labels.length;
  bool get isColumns => plot.kind == PlotKind.columns;

  double x(int index) => isColumns || plot.labels.length == 1
      ? left + band * (index + 0.5)
      : left + 4 + (width - 8) * index / (plot.labels.length - 1);

  double y(num value) => bottom - (value - low) / (high - low) * (bottom - _top);

  /// Zero, or the edge when it is not on the page.
  double get base => y(0.clamp(low, high));

  int indexAt(double place) {
    final last = plot.labels.length - 1;
    if (last == 0) return 0;
    final index = isColumns ? (place - left) / band - 0.5 : (place - left - 4) / (width - 8) * last;
    return index.round().clamp(0, last);
  }

  /// The labels that fit next to each other, and where each starts.
  List<(double, TextPainter)> get names {
    final all = plot.labels.map(_text).toList();
    final widest = all.map((name) => name.width).reduce(max) + 10;
    final apart = plot.labels.length == 1 ? width : x(1) - x(0);
    final every = max(1, (widest / apart).ceil());
    return [
      for (var index = 0; index < all.length; index += every)
        ((x(index) - all[index].width / 2).clamp(0, max(0, size.width - all[index].width)).toDouble(), all[index]),
    ];
  }
}

class _Painter extends CustomPainter {
  const _Painter(this.measures, this.chosen, this.colors);

  final _Measures measures;
  final int? chosen;
  final AppColors colors;

  @override
  void paint(Canvas canvas, Size size) {
    final m = measures;
    final thin = Paint()..strokeWidth = 1;
    for (final (value, text) in m.lines) {
      final y = m.y(value);
      canvas.drawLine(
        Offset(m.left, y),
        Offset(size.width, y),
        thin..color = value == 0 ? colors.fieldLine : colors.line,
      );
      text.paint(canvas, Offset(m.left - 8 - text.width, y - text.height / 2));
    }
    for (final (x, name) in m.names) {
      name.paint(canvas, Offset(x, m.bottom + 6));
    }
    if (chosen case final index?) {
      if (m.isColumns) {
        canvas.drawRect(
          Rect.fromLTRB(m.left + m.band * index, 0, m.left + m.band * (index + 1), m.bottom),
          Paint()..color = colors.hover,
        );
      } else {
        canvas.drawLine(Offset(m.x(index), 0), Offset(m.x(index), m.bottom), thin..color = colors.fieldLine);
      }
    }
    m.isColumns ? _columns(canvas) : _lines(canvas);
  }

  void _columns(Canvas canvas) {
    final m = measures;
    final series = m.plot.series;
    final width = min(24.0, m.band * 0.7 / (m.plot.isStacked ? 1 : series.length));
    for (var index = 0; index < m.plot.labels.length; index++) {
      var (above, below) = (0, 0);
      final start = m.x(index) - width * (m.plot.isStacked ? 1 : series.length) / 2;
      for (final (place, part) in series.indexed) {
        final value = part.values[index];
        if (value == 0) continue;
        final from = !m.plot.isStacked ? 0 : (value > 0 ? above : below);
        value > 0 ? above += value : below += value;
        final box = Rect.fromLTRB(0, min(m.y(from), m.y(from + value)), width, max(m.y(from), m.y(from + value)));
        final shifted = box.shift(Offset(start + (m.plot.isStacked ? 0 : place * width), 0));
        final round = m.plot.isStacked ? Radius.zero : Radius.circular(min(4, width / 2));
        final paint = Paint()..color = part.color;
        canvas.drawRRect(
          value > 0
              ? RRect.fromRectAndCorners(shifted, topLeft: round, topRight: round)
              : RRect.fromRectAndCorners(shifted, bottomLeft: round, bottomRight: round),
          paint,
        );
        // Keeps parts that lie on each other apart.
        if (m.plot.isStacked && series.length > 1 && box.height > 2) {
          canvas.drawLine(shifted.topLeft, shifted.topRight, Paint()..color = colors.surface);
        }
      }
    }
  }

  void _lines(Canvas canvas) {
    final m = measures;
    final count = m.plot.labels.length;
    var floor = List.filled(count, 0);
    for (final part in m.plot.series) {
      final tops = [
        for (var index = 0; index < count; index++) part.values[index] + (m.plot.isStacked ? floor[index] : 0),
      ];
      final points = [for (final (index, top) in tops.indexed) Offset(m.x(index), m.y(top))];
      if (m.plot.kind == PlotKind.area) {
        final under = m.plot.isStacked
            ? [for (final (index, value) in floor.indexed) Offset(m.x(index), m.y(value))]
            : [Offset(points.first.dx, m.base), Offset(points.last.dx, m.base)];
        canvas.drawPath(
          Path()..addPolygon([...points, ...under.reversed], true),
          Paint()..color = part.color.withValues(alpha: m.plot.isStacked ? 0.25 : 0.1),
        );
      }
      if (m.plot.isStacked) floor = tops;
      canvas.drawPath(
        Path()..addPolygon(points, false),
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2
          ..strokeJoin = StrokeJoin.round
          ..color = part.color,
      );
      // One point makes no line.
      final dot = count == 1 ? 0 : chosen;
      if (dot != null) canvas.drawCircle(points[dot], 4, Paint()..color = part.color);
    }
  }

  @override
  bool shouldRepaint(_Painter old) => true;
}

/// A ring with the parts of a whole. What is below zero is no part.
class Ring extends StatelessWidget {
  const Ring({required this.title, required this.parts, this.size = 128, super.key});

  final String title;
  final List<({Color color, int value})> parts;
  final double size;

  @override
  Widget build(BuildContext context) => Semantics(
    image: true,
    label: title,
    child: CustomPaint(
      size: Size.square(size),
      painter: _RingPainter(parts.where((part) => part.value > 0).toList(), context.colors.surface),
    ),
  );
}

class _RingPainter extends CustomPainter {
  const _RingPainter(this.parts, this.between);

  final List<({Color color, int value})> parts;
  final Color between;

  @override
  void paint(Canvas canvas, Size size) {
    final whole = parts.fold(0, (sum, part) => sum + part.value);
    if (whole == 0) return;
    final thickness = size.width * 0.17;
    final box = (Offset.zero & size).deflate(thickness / 2);
    var start = -pi / 2;
    for (final part in parts) {
      final sweep = part.value / whole * 2 * pi;
      canvas.drawArc(
        box,
        start,
        sweep,
        false,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = thickness
          ..color = part.color,
      );
      start += sweep;
    }
    if (parts.length < 2) return;
    for (final part in parts) {
      start += part.value / whole * 2 * pi;
      final direction = Offset(cos(start), sin(start));
      canvas.drawLine(
        size.center(direction * (size.width / 2 - thickness - 1)),
        size.center(direction * (size.width / 2 + 1)),
        Paint()
          ..strokeWidth = 2
          ..color = between,
      );
    }
  }

  @override
  bool shouldRepaint(_RingPainter old) => old.parts != parts || old.between != between;
}
