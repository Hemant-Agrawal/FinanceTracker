import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/asset_forms.dart';
import 'package:richebutler/providers/wealth_provider.dart';
import 'package:richebutler/utils/wealth_look.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/choice_tile.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart' show AssetKind;

/// Saves what an EPF passbook or NPS statement says: as the value of one that is there, or as a new one.
Future<void> openPassbook(BuildContext context, WidgetRef ref, AssetKind kind, GivenPassbook given) async {
  final texts = Texts.of(context);
  final messenger = ScaffoldMessenger.of(context);
  final own = [
    for (final item in await ref.read(assetsProvider.future))
      if (item.kind == kind && item.canEdit && item.closedOn == null) item,
  ];
  if (!context.mounted) return;
  const fresh = '';
  final chosen = own.isEmpty
      ? fresh
      : await chooseFrom<String>(
          context,
          title: texts.whichOneFor,
          choices: [
            for (final item in own)
              Choice(
                value: item.accountId,
                icon: IconTile(icon: assetLook(texts, kind).icon, tint: assetLook(texts, kind).tint),
                title: item.name,
                about: [?item.holder, spaceTitle(texts, item.spaceName)].join(', '),
              ),
            Choice(
              value: fresh,
              icon: const IconTile(icon: LucideIcons.plus, tint: 0),
              title: texts.aNewOne,
            ),
          ],
        );
  if (chosen == null || !context.mounted) return;
  final item = own.where((item) => item.accountId == chosen).firstOrNull;
  final isSaved = await openForm<bool>(
    context,
    item == null ? AddAssetForm(kind, given: given) : ValueForm(item, given: given),
  );
  if (isSaved ?? false) messenger.showSnackBar(SnackBar(content: Text(texts.savedWithOriginal)));
}
