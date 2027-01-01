import 'package:material_ui/material_ui.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/widgets/avatar.dart';

/// Someone in a list, with what can be done about them below.
class PersonRow extends StatelessWidget {
  const PersonRow({
    required this.name,
    required this.about,
    this.title,
    this.aboutColor,
    this.actions = const [],
    super.key,
  });

  /// Decides the letters and their color too.
  final String name;

  /// Empty for the name itself.
  final String? title;
  final String about;
  final Color? aboutColor;
  final List<Widget> actions;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 10),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 6,
      children: [
        Row(
          spacing: 12,
          children: [
            Avatar(name),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title ?? name, style: context.styles.titleSmall),
                  Text(about, style: context.styles.bodySmall!.copyWith(color: aboutColor)),
                ],
              ),
            ),
          ],
        ),
        if (actions.isNotEmpty)
          Padding(
            padding: const EdgeInsetsDirectional.only(start: 48),
            child: Wrap(spacing: 8, runSpacing: 8, children: actions),
          ),
      ],
    ),
  );
}
