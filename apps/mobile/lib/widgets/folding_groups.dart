import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/widgets/parts.dart';

/// A heading with what it opens. The count is what waits somewhere inside.
typedef FoldingGroup = ({String label, IconData icon, int tint, int count, List<Widget> children});

/// Headings that show what is below them when touched. One is open at a time, so a long list stays short.
class FoldingGroups extends StatelessWidget {
  const FoldingGroups({required this.groups, required this.open, required this.onOpen, super.key});

  final List<FoldingGroup> groups;

  /// The name of the open one. Empty when all are closed.
  final String open;
  final ValueChanged<String> onOpen;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      for (final group in groups) ...[
        Semantics(
          expanded: group.label == open,
          child: MenuRow(
            leading: IconTile(icon: group.icon, tint: group.tint),
            label: group.label,
            // Once open, the page itself shows it.
            count: group.label == open ? 0 : group.count,
            hasPage: false,
            trailing: AnimatedRotation(
              turns: group.label == open ? 0.5 : 0,
              duration: _duration(context),
              child: Icon(LucideIcons.chevronDown, size: 18, color: context.colors.muted),
            ),
            onTap: () => onOpen(group.label == open ? '' : group.label),
          ),
        ),
        AnimatedSize(
          duration: _duration(context),
          curve: Curves.easeOutCubic,
          alignment: Alignment.topCenter,
          child: group.label == open
              ? Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: group.children)
              : const SizedBox(width: double.infinity),
        ),
      ],
    ],
  );

  Duration _duration(BuildContext context) =>
      MediaQuery.disableAnimationsOf(context) ? Duration.zero : const Duration(milliseconds: 200);
}

/// One line of the menu or the settings.
class MenuRow extends StatelessWidget {
  const MenuRow({
    required this.leading,
    required this.label,
    required this.onTap,
    this.count = 0,
    this.hasPage = true,
    this.trailing,
    super.key,
  });

  final Widget leading;
  final String label;
  final int count;

  /// Whether it leads to a page, which an arrow shows.
  final bool hasPage;
  final Widget? trailing;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) => ListTile(
    contentPadding: EdgeInsets.zero,
    minTileHeight: 48,
    minVerticalPadding: 4,
    enabled: onTap != null,
    leading: leading,
    title: Text(label, style: context.styles.titleSmall),
    trailing: Row(
      mainAxisSize: MainAxisSize.min,
      spacing: 8,
      children: [
        if (count > 0) Badge(label: Text('$count'), backgroundColor: context.colors.loss),
        ?trailing,
        if (hasPage) Icon(LucideIcons.chevronRight, size: 18, color: context.colors.muted),
      ],
    ),
    onTap: onTap,
  );
}

/// The small picture of a row inside a group, in line with the larger one of its heading.
class FoldedIcon extends StatelessWidget {
  const FoldedIcon(this.icon, {super.key});

  final IconData icon;

  @override
  Widget build(BuildContext context) => SizedBox(width: 36, child: Icon(icon, size: 18, color: context.colors.muted));
}
