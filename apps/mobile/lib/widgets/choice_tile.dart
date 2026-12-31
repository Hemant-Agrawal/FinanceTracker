import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/widgets/parts.dart';

/// A tile that always says what is chosen. A tap opens the choices.
class ChoiceTile extends StatelessWidget {
  const ChoiceTile({required this.icon, required this.label, required this.value, required this.onTap, super.key});

  final Widget icon;
  final String label;
  final String value;

  /// Empty when it cannot be changed.
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) => Panel(
    padding: EdgeInsets.zero,
    child: InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        child: Row(
          children: [
            icon,
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(label, style: context.styles.bodySmall),
                  Text(value, style: context.styles.titleSmall),
                ],
              ),
            ),
            if (onTap != null) Icon(LucideIcons.chevronDown, size: 16, color: context.colors.muted),
          ],
        ),
      ),
    ),
  );
}

class Choice<T> {
  const Choice({required this.value, required this.icon, required this.title, this.about, this.trailing});

  final T value;
  final Widget icon;
  final String title;
  final String? about;
  final Widget? trailing;
}

/// Asks for one of several things in a sheet from the bottom.
Future<T?> chooseFrom<T>(BuildContext context, {required String title, required List<Choice<T>> choices, T? chosen}) =>
    showModalBottomSheet<T>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      constraints: const BoxConstraints(maxWidth: 560),
      builder: (context) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 8),
              child: Semantics(header: true, child: Text(title, style: context.styles.titleMedium)),
            ),
            Flexible(
              child: ListView(
                shrinkWrap: true,
                children: [
                  for (final choice in choices)
                    ListTile(
                      contentPadding: const EdgeInsets.symmetric(horizontal: 20),
                      leading: choice.icon,
                      title: Text(choice.title, style: context.styles.titleSmall),
                      subtitle: choice.about == null ? null : Text(choice.about!, style: context.styles.bodySmall),
                      trailing: choice.value == chosen
                          ? Icon(LucideIcons.check, size: 18, color: context.colors.accent)
                          : choice.trailing,
                      selected: choice.value == chosen,
                      onTap: () => Navigator.pop(context, choice.value),
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
