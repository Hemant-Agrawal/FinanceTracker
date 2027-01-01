import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/services/transaction_filter.dart' show toggled;
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart' show Space;

/// Which spaces a program gets to see.
class SpacesChoice extends StatelessWidget {
  const SpacesChoice({
    required this.title,
    required this.spaces,
    required this.chosen,
    required this.onChosen,
    super.key,
  });

  final String title;
  final List<Space> spaces;
  final Set<String> chosen;
  final ValueChanged<Set<String>> onChosen;

  @override
  Widget build(BuildContext context) => Section(
    title: title,
    children: [
      for (final space in spaces)
        CheckboxListTile(
          contentPadding: const EdgeInsets.symmetric(horizontal: Sizes.side),
          title: Text(spaceTitle(Texts.of(context), space.name), style: context.styles.titleSmall),
          value: chosen.contains(space.id),
          onChanged: (_) => onChosen(toggled(chosen, space.id)),
        ),
    ],
  );
}

/// Such as "Only look. Sees Private. Last used 3 Jan, 10:15."
String accessText(Texts texts, {required String may, required List<String> spaces, required String? lastUsedAt}) =>
    texts.accessLine(
      may,
      spaces.isEmpty ? texts.noSpaceLeft : spaces.map((name) => spaceTitle(texts, name)).join(', '),
      lastUsedAt == null ? texts.notUsed : texts.lastUsed(momentText(lastUsedAt, texts.localeName)),
    );
