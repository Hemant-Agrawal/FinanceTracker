import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/motion.dart';

/// An area on the page: a surface with a thin line around it.
class Panel extends StatelessWidget {
  const Panel({required this.child, this.padding = const EdgeInsets.all(Sizes.side), this.color, super.key});

  final Widget child;

  /// Empty for the usual surface.
  final Color? color;
  final EdgeInsets padding;

  @override
  Widget build(BuildContext context) => Material(
    color: color ?? context.colors.surface,
    clipBehavior: Clip.antiAlias,
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(Sizes.card),
      side: BorderSide(color: context.colors.line),
    ),
    child: Padding(padding: padding, child: child),
  );
}

/// Whether someone chose text so large that two things no longer fit side by side.
extension LargeText on BuildContext {
  bool get hasLargeText => MediaQuery.textScalerOf(this).scale(10) > 15;
}

/// A heading. It grows less than other text, or its words would break in the middle.
class Heading extends StatelessWidget {
  const Heading(this.text, {this.style, super.key});

  final String text;

  /// Empty for the title of a page.
  final TextStyle? style;

  @override
  Widget build(BuildContext context) => MediaQuery.withClampedTextScaling(
    maxScaleFactor: 1.6,
    child: Semantics(header: true, child: Text(text, style: style ?? context.styles.titleLarge)),
  );
}

/// The words of one choice in a row of choices. Smaller rather than cut off or broken in the middle.
class ShrinkingText extends StatelessWidget {
  const ShrinkingText(this.text, {this.style, super.key});

  final String text;
  final TextStyle? style;

  @override
  Widget build(BuildContext context) => FittedBox(
    fit: BoxFit.scaleDown,
    child: Text(text, maxLines: 1, style: style),
  );
}

/// What something is, and its amount at the end. With very large text, the amount goes below.
class WithEnd extends StatelessWidget {
  const WithEnd({required this.end, required this.child, super.key});

  final Widget end;
  final Widget child;

  @override
  Widget build(BuildContext context) => context.hasLargeText
      ? Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            child,
            FittedBox(fit: BoxFit.scaleDown, child: end),
          ],
        )
      : Row(
          children: [
            Expanded(child: child),
            const SizedBox(width: 12),
            end,
          ],
        );
}

/// Said above what was loaded before, when asking again did not work.
class Outdated extends StatelessWidget {
  const Outdated(this.error, {super.key});

  final Object error;

  @override
  Widget build(BuildContext context) => Semantics(
    liveRegion: true,
    child: Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 8,
        children: [
          Icon(LucideIcons.cloudOff, size: 18, color: context.colors.due),
          Expanded(
            child: Text(
              failureText(Texts.of(context), error),
              style: context.styles.bodyMedium!.copyWith(color: context.colors.due),
            ),
          ),
        ],
      ),
    ),
  );
}

/// A panel with a title and rows below it.
class Section extends StatelessWidget {
  const Section({required this.title, required this.children, this.action, super.key});

  final String title;
  final Widget? action;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) => Panel(
    padding: EdgeInsets.zero,
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 48),
          child: Padding(
            padding: const EdgeInsets.only(left: Sizes.side, right: 8),
            child: context.hasLargeText && action != null
                ? Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const SizedBox(height: 12),
                      Heading(title, style: context.styles.titleMedium),
                      action!,
                    ],
                  )
                : Row(
                    children: [
                      Expanded(child: Heading(title, style: context.styles.titleMedium)),
                      ?action,
                    ],
                  ),
          ),
        ),
        for (final child in children) ...[const Divider(), child],
      ],
    ),
  );
}

/// A picture in one of the six soft tints. The name always stands next to it.
class IconTile extends StatelessWidget {
  const IconTile({required this.icon, required this.tint, super.key});

  final IconData icon;
  final int tint;

  @override
  Widget build(BuildContext context) {
    final (background, foreground) = context.colors.tints[tint % 6];
    return ExcludeSemantics(
      child: Container(
        width: 36,
        height: 36,
        decoration: BoxDecoration(color: background, borderRadius: BorderRadius.circular(Sizes.control)),
        child: Icon(icon, size: 18, color: foreground),
      ),
    );
  }
}

/// Nothing here yet, or something went wrong, and what to do next.
class Message extends StatelessWidget {
  const Message({required this.icon, required this.text, this.title, this.action, super.key});

  final IconData icon;
  final String? title;
  final String text;
  final Widget? action;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 24),
    child: Column(
      children: [
        Icon(icon, size: 24, color: context.colors.muted),
        const SizedBox(height: 8),
        if (title != null) ...[
          Text(title!, textAlign: TextAlign.center, style: context.styles.titleSmall),
          const SizedBox(height: 4),
        ],
        Text(
          text,
          textAlign: TextAlign.center,
          style: context.styles.bodyMedium!.copyWith(color: context.colors.muted),
        ),
        if (action != null) ...[const SizedBox(height: 8), action!],
      ],
    ),
  );
}

/// Something could not be loaded. Says why, and tries again with one tap.
class Problem extends StatelessWidget {
  const Problem({required this.text, required this.onRetry, super.key});

  final String text;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return Semantics(
      liveRegion: true,
      child: Message(
        icon: LucideIcons.circleAlert,
        text: text,
        action: OutlinedButton(onPressed: onRetry, child: Text(texts.tryAgain)),
      ),
    );
  }
}

/// A grey place for something that is loading, as large as what will stand there.
class Skeleton extends StatelessWidget {
  const Skeleton({required this.height, super.key});

  final double height;

  @override
  Widget build(BuildContext context) => Semantics(
    label: Texts.of(context).loading,
    child: Container(
      height: height,
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        color: context.colors.surface,
        border: Border.all(color: context.colors.line),
        borderRadius: BorderRadius.circular(Sizes.card),
      ),
      child: Pulsing(
        child: Padding(
          padding: const EdgeInsets.all(Sizes.side),
          // Only as many lines as fit. Very low ones are cut off at the bottom.
          child: OverflowBox(
            alignment: Alignment.topLeft,
            maxHeight: double.infinity,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: Sizes.side,
              children: [
                const _Bar(width: 0.4),
                if (height >= _headHeight) const _Bar(width: 0.6, height: 24),
                for (var space = height - _headHeight; space >= _rowHeight; space -= _rowHeight) const _BarRow(),
              ],
            ),
          ),
        ),
      ),
    ),
  );

  /// The name and the big number, with the space around them.
  static const _headHeight = 88.0;
  static const _rowHeight = 52.0;
}

/// A picture with a name next to it and an amount at the end.
class _BarRow extends StatelessWidget {
  const _BarRow();

  @override
  Widget build(BuildContext context) => const Row(
    spacing: Sizes.gap,
    children: [
      SizedBox(width: 36, child: _Bar(height: 36)),
      Expanded(child: _Bar(width: 0.6)),
      SizedBox(width: 64, child: _Bar()),
    ],
  );
}

class _Bar extends StatelessWidget {
  const _Bar({this.width = 1, this.height = 14});

  /// As a part of the room there is.
  final double width;
  final double height;

  @override
  Widget build(BuildContext context) => FractionallySizedBox(
    alignment: Alignment.centerLeft,
    widthFactor: width,
    child: Container(
      height: height,
      decoration: BoxDecoration(color: context.colors.hover, borderRadius: BorderRadius.circular(Sizes.control / 2)),
    ),
  );
}

/// One or two words about what is special, such as that something waits to be checked.
class Tagged extends StatelessWidget {
  const Tagged({required this.icon, required this.label, this.color, super.key});

  final IconData icon;
  final String label;
  final Color? color;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
    decoration: BoxDecoration(color: context.colors.hover, borderRadius: BorderRadius.circular(Sizes.control)),
    child: Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 14, color: color ?? context.colors.muted),
        const SizedBox(width: 5),
        Flexible(child: Text(label, style: context.styles.labelMedium)),
      ],
    ),
  );
}

/// What is known about something: its name on the left, and the value on the right.
class DetailRow extends StatelessWidget {
  const DetailRow({required this.label, required this.value, super.key});

  final String label;
  final Widget value;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 8),
    child: Flex(
      direction: context.hasLargeText ? Axis.vertical : Axis.horizontal,
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      mainAxisSize: context.hasLargeText ? MainAxisSize.min : MainAxisSize.max,
      spacing: context.hasLargeText ? 0 : 16,
      children: [
        Flexible(
          child: Text(label, style: context.styles.bodyMedium!.copyWith(color: context.colors.muted)),
        ),
        Flexible(child: value),
      ],
    ),
  );
}

/// The title in the bar at the top. Keeps the line of Latin letters, or Hindi would stand too high in the bar.
class BarTitle extends StatelessWidget {
  const BarTitle(this.text, {super.key});

  final String text;

  @override
  Widget build(BuildContext context) =>
      Text(text, strutStyle: StrutStyle.fromTextStyle(context.styles.titleLarge!, forceStrutHeight: true));
}
