import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';

/// One filter that a tap turns on or off.
class FilterPill extends StatelessWidget {
  const FilterPill({
    required this.label,
    required this.isOn,
    required this.onTap,
    this.icon,
    this.hasCross = false,
    super.key,
  });

  final String label;
  final bool isOn;
  final VoidCallback onTap;
  final IconData? icon;

  /// For what was chosen elsewhere: a tap takes it away again.
  final bool hasCross;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final color = isOn ? colors.accent : colors.ink;
    return Semantics(
      button: true,
      selected: isOn,
      child: Material(
        color: isOn ? colors.tones.moved : colors.surface,
        shape: StadiumBorder(side: BorderSide(color: isOn ? colors.accent : colors.fieldLine)),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 36, maxWidth: 320),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                spacing: 6,
                children: [
                  if (icon != null) Icon(icon, size: 14, color: color),
                  Flexible(
                    child: Text(
                      label,
                      // With larger text, most would be cut off.
                      textScaler: MediaQuery.textScalerOf(context).clamp(maxScaleFactor: 1.6),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: context.styles.labelLarge!.copyWith(color: color),
                    ),
                  ),
                  if (hasCross) Icon(LucideIcons.x, size: 14, color: color),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Pills next to each other, with what they are about above them.
class Pills extends StatelessWidget {
  const Pills({required this.children, this.title, super.key});

  final String? title;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      if (title != null) ...[Text(title!, style: context.styles.titleSmall), const SizedBox(height: 8)],
      Wrap(spacing: 8, runSpacing: 8, children: children),
    ],
  );
}

/// A few choices that are only words, all in sight. One of them is on.
class ChoicePills<T> extends StatelessWidget {
  const ChoicePills({required this.options, required this.chosen, required this.onChosen, this.title, super.key});

  final String? title;
  final List<(T, String)> options;
  final T? chosen;
  final ValueChanged<T> onChosen;

  @override
  Widget build(BuildContext context) => Pills(
    title: title,
    children: [
      for (final (value, label) in options)
        FilterPill(label: label, isOn: value == chosen, onTap: () => onChosen(value)),
    ],
  );
}
