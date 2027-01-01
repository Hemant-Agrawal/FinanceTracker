import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/vault_look.dart';
import 'package:richebutler_api/api.dart' show CardType, VaultItem;

/// Looks like the card it stands for, with only its last four digits. Its colours are the same in light and dark, as
/// in the browser.
class CardFace extends StatelessWidget {
  const CardFace(this.item, {this.linkedTo, this.onTap, super.key});

  final VaultItem item;

  /// The account it belongs to.
  final String? linkedTo;
  final VoidCallback? onTap;

  static const _plain = Color(0xFF1C2747);
  static const _credit = Color(0xFF3B2A46);
  static const _ink = Color(0xFFFFFFFF);
  static const _quiet = Color(0xD9FFFFFF);

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final small = context.styles.bodySmall!.copyWith(color: _quiet);
    final large = context.styles.titleMedium!.copyWith(color: _ink);
    final type = cardTypeLabel(texts, item.cardType);
    return Semantics(
      button: onTap != null,
      child: Material(
        color: item.cardType == CardType.credit ? _credit : _plain,
        borderRadius: BorderRadius.circular(Sizes.card),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: ConstrainedBox(
            // As high as a real card, and higher when large text needs it.
            constraints: const BoxConstraints(minHeight: 176),
            child: Padding(
              padding: const EdgeInsets.all(Sizes.side),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(item.label, maxLines: 2, overflow: TextOverflow.ellipsis, style: large),
                            Text(item.isMine ? type : texts.sharesWithYou(item.ownerName), style: small),
                          ],
                        ),
                      ),
                      if (item.shares.isNotEmpty)
                        Icon(
                          LucideIcons.share2,
                          size: 16,
                          color: _ink,
                          semanticLabel: texts.sharedCount('${item.shares.length}'),
                        ),
                    ],
                  ),
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    child: item.problem != null
                        ? Text(item.problem!, style: small.copyWith(color: _ink))
                        : FittedBox(
                            fit: BoxFit.scaleDown,
                            alignment: Alignment.centerLeft,
                            child: Text(
                              '•••• •••• •••• ${item.ending ?? ''}',
                              semanticsLabel: '${texts.cardNumber} ${item.ending ?? ''}',
                              style: large.copyWith(letterSpacing: 2),
                            ),
                          ),
                  ),
                  Row(
                    children: [
                      Expanded(child: Text(linkedTo == null ? '' : texts.linkedTo(linkedTo!), style: small)),
                      Text(
                        item.network ?? '',
                        style: small.copyWith(color: _ink, fontWeight: FontWeight.w600),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
