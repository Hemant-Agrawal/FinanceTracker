import 'dart:async';

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

/// How long something takes to slide in, and how much later each next part starts.
const _arrival = Duration(milliseconds: 280);
const _step = Duration(milliseconds: 35);

/// The parts of a page that are further down all start together with this one.
const _lastStep = 6;

/// How long after a page opened its parts still slide in. What someone scrolls to later just stands there.
const _opening = Duration(milliseconds: 400);

bool _isCalm(BuildContext context) => MediaQuery.disableAnimationsOf(context);

/// The parts of a page or sheet slide in one after the other: when it opens, and when what was loading has come.
class Cascade extends StatefulWidget {
  const Cascade({required this.child, super.key});

  final Widget child;

  @override
  State<Cascade> createState() => _CascadeState();
}

class _CascadeState extends State<Cascade> {
  final _clock = Stopwatch()..start();
  int _loading = 0;

  bool get isMoving => _loading > 0 || _clock.elapsed < _opening;

  @override
  Widget build(BuildContext context) => _CascadeScope(state: this, child: widget.child);
}

class _CascadeScope extends InheritedWidget {
  const _CascadeScope({required this.state, required super.child});

  final _CascadeState state;

  static _CascadeState? of(BuildContext context) => context.getInheritedWidgetOfExactType<_CascadeScope>()?.state;

  @override
  bool updateShouldNotify(_CascadeScope old) => false;
}

/// One part of a [Cascade], such as a panel or a field. The first one has the index 0.
class Arriving extends StatefulWidget {
  /// The key makes what was loaded a new part, and not the old grey one with something else in it.
  Arriving({required this.index, required this.child}) : super(key: ValueKey(child.key ?? (index, child.runtimeType)));

  final int index;
  final Widget child;

  @override
  State<Arriving> createState() => _ArrivingState();
}

class _ArrivingState extends State<Arriving> with SingleTickerProviderStateMixin {
  late final AnimationController _motion;
  late final Animation<double> _way;

  @override
  void initState() {
    super.initState();
    final wait = _step * widget.index.clamp(0, _lastStep);
    final whole = _arrival + wait;
    _motion = AnimationController(vsync: this, duration: whole);
    _way = CurvedAnimation(
      parent: _motion,
      curve: Interval(wait.inMilliseconds / whole.inMilliseconds, 1, curve: Curves.easeOutCubic),
    );
    if (_CascadeScope.of(context)?.isMoving ?? false) {
      unawaited(_motion.forward());
    } else {
      _motion.value = 1;
    }
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_isCalm(context)) _motion.value = 1;
  }

  @override
  void dispose() {
    _motion.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => FadeTransition(
    opacity: _way,
    child: AnimatedBuilder(
      animation: _way,
      builder: (_, child) => Transform.translate(offset: Offset(24 * (1 - _way.value), 0), child: child),
      child: widget.child,
    ),
  );
}

/// The parts of a list, ready to slide in.
List<Widget> arriving(List<Widget> parts) => [
  for (final (index, part) in parts.indexed) Arriving(index: index, child: part),
];

/// Grey shapes that softly get lighter and darker while something loads. They stand still for people who asked for that.
class Pulsing extends StatefulWidget {
  const Pulsing({required this.child, super.key});

  final Widget child;

  @override
  State<Pulsing> createState() => _PulsingState();
}

class _PulsingState extends State<Pulsing> with SingleTickerProviderStateMixin {
  late final _motion = AnimationController(vsync: this, duration: const Duration(milliseconds: 700), value: 1);
  late final Animation<double> _light = Tween(
    begin: 0.45,
    end: 1.0,
  ).animate(CurvedAnimation(parent: _motion, curve: Curves.easeInOut));
  _CascadeState? _page;

  @override
  void initState() {
    super.initState();
    _page = _CascadeScope.of(context);
    _page?._loading++;
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_isCalm(context)) {
      _motion.value = 1;
    } else if (!_motion.isAnimating) {
      unawaited(_motion.repeat(reverse: true));
    }
  }

  @override
  void dispose() {
    _page?._loading--;
    _motion.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => FadeTransition(opacity: _light, child: widget.child);
}

/// Shows one of several pages that all stay as they were. The next one comes from the side where its button is.
class SlidingStack extends StatefulWidget {
  const SlidingStack({required this.index, required this.children, super.key});

  final int index;
  final List<Widget> children;

  @override
  State<SlidingStack> createState() => _SlidingStackState();
}

class _SlidingStackState extends State<SlidingStack> with SingleTickerProviderStateMixin {
  late final _motion = AnimationController(vsync: this, duration: const Duration(milliseconds: 240), value: 1);
  late final _way = CurvedAnimation(parent: _motion, curve: Curves.easeOutCubic);
  double _side = 1;

  @override
  void didUpdateWidget(SlidingStack old) {
    super.didUpdateWidget(old);
    if (old.index == widget.index || _isCalm(context)) return;
    _side = widget.index > old.index ? 1 : -1;
    unawaited(_motion.forward(from: 0));
  }

  @override
  void dispose() {
    _way.dispose();
    _motion.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => FadeTransition(
    opacity: _way,
    child: AnimatedBuilder(
      animation: _way,
      builder: (_, child) => Transform.translate(offset: Offset(40 * _side * (1 - _way.value), 0), child: child),
      child: IndexedStack(index: widget.index, children: widget.children),
    ),
  );
}

/// The circle that spreads from the finger, with a light tick of the phone. Phones leave out the tick where someone
/// turned off touch feedback in their settings.
class TouchFeedback extends InteractiveInkFeatureFactory {
  const TouchFeedback(this.circle);

  final InteractiveInkFeatureFactory circle;

  @override
  InteractiveInkFeature create({
    required MaterialInkController controller,
    required RenderBox referenceBox,
    required Offset position,
    required Color color,
    required TextDirection textDirection,
    bool containedInkWell = false,
    RectCallback? rectCallback,
    BorderRadius? borderRadius,
    ShapeBorder? customBorder,
    double? radius,
    VoidCallback? onRemoved,
  }) {
    unawaited(HapticFeedback.selectionClick());
    return circle.create(
      controller: controller,
      referenceBox: referenceBox,
      position: position,
      color: color,
      textDirection: textDirection,
      containedInkWell: containedInkWell,
      rectCallback: rectCallback,
      borderRadius: borderRadius,
      customBorder: customBorder,
      radius: radius,
      onRemoved: onRemoved,
    );
  }
}
