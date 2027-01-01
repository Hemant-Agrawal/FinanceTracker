import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/filter_pill.dart';

/// Everything, or only one space. Someone with a single space has nothing to choose.
class SpacePills extends ConsumerWidget {
  const SpacePills({required this.chosen, required this.onChosen, super.key});

  /// Empty for everything.
  final String? chosen;
  final ValueChanged<String?> onChosen;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final spaces = ref.watch(signedInProvider).me.spaces;
    if (spaces.length < 2) return const SizedBox.shrink();
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        spacing: 8,
        children: [
          FilterPill(label: texts.allMoney, isOn: chosen == null, onTap: () => onChosen(null)),
          for (final space in spaces)
            FilterPill(label: spaceTitle(texts, space.name), isOn: chosen == space.id, onTap: () => onChosen(space.id)),
        ],
      ),
    );
  }
}
