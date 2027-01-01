import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/widgets/choice_tile.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart' show SpaceRole;

typedef RoleLook = ({String label, String hint, IconData icon});

/// What someone may do in a family space, in words.
RoleLook roleLook(Texts texts, SpaceRole role) => switch (role) {
  SpaceRole.viewer => (label: texts.roleLook, hint: texts.roleLookHint, icon: LucideIcons.eye),
  SpaceRole.editor => (label: texts.roleChange, hint: texts.roleChangeHint, icon: LucideIcons.pencil),
  _ => (label: texts.roleOwner, hint: texts.roleOwnerHint, icon: LucideIcons.crown),
};

const _roles = [SpaceRole.viewer, SpaceRole.editor, SpaceRole.owner];

/// Asks what someone may do from now on.
Future<SpaceRole?> chooseRole(BuildContext context, {required String title, required SpaceRole chosen}) {
  final texts = Texts.of(context);
  return chooseFrom(
    context,
    title: title,
    chosen: chosen,
    choices: [
      for (final role in _roles)
        if (roleLook(texts, role) case (:final label, :final hint, :final icon))
          Choice(
            value: role,
            icon: IconTile(icon: icon, tint: 0),
            title: label,
            about: hint,
          ),
    ],
  );
}

/// The three roles with what they mean, all in sight.
class RoleChoice extends StatelessWidget {
  const RoleChoice({required this.chosen, required this.onChosen, super.key});

  final SpaceRole chosen;
  final ValueChanged<SpaceRole> onChosen;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 8,
      children: [
        Text(texts.whatMayThey, style: context.styles.titleSmall),
        Panel(
          padding: EdgeInsets.zero,
          child: Column(
            children: [
              for (final (index, role) in _roles.indexed) ...[
                if (index > 0) const Divider(),
                _row(context, roleLook(texts, role), role),
              ],
            ],
          ),
        ),
      ],
    );
  }

  Widget _row(BuildContext context, RoleLook look, SpaceRole role) {
    final isOn = role == chosen;
    return Semantics(
      inMutuallyExclusiveGroup: true,
      checked: isOn,
      child: ListTile(
        contentPadding: const EdgeInsets.symmetric(horizontal: 12),
        leading: Icon(
          isOn ? LucideIcons.circleDot : LucideIcons.circle,
          size: 20,
          color: isOn ? context.colors.accent : context.colors.muted,
        ),
        title: Text(look.label, style: context.styles.titleSmall),
        subtitle: Text(look.hint, style: context.styles.bodySmall),
        onTap: () => onChosen(role),
      ),
    );
  }
}
