import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/card_picker.dart';
import 'package:richebutler/pages/vault_form.dart';
import 'package:richebutler/pages/vault_page.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/rewards_provider.dart';
import 'package:richebutler/providers/vault_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/failure_text.dart';
import 'package:richebutler/widgets/card_face.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/section_page.dart';
import 'package:richebutler_api/api.dart' show Account, RewardCard, VaultItem, VaultKind;

/// All cards at once: which one to use now, and their saved details, own ones and those others share.
class CardsPage extends ConsumerWidget {
  const CardsPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final hasVault = ref.watch(hasVaultProvider);
    final vault = ref.watch(vaultProvider);
    final rated = (ref.watch(rewardsProvider).value ?? const <RewardCard>[]).where((card) => card.plan != null);
    final accounts = ref.watch(accountsProvider).value ?? const <Account>[];
    List<Widget> faces(Iterable<VaultItem> items) => [
      for (final item in items)
        if (item.kind == VaultKind.card)
          Align(
            alignment: Alignment.centerLeft,
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 360),
              child: CardFace(
                item,
                linkedTo: accounts.where((account) => account.id == item.accountId).firstOrNull?.name,
                onTap: () => openPage(context, VaultPage(item.id, name: item.label)),
              ),
            ),
          ),
    ];
    Widget? details(Iterable<VaultItem> items) {
      final rows = [
        for (final item in items)
          if (item.kind == VaultKind.account) _DetailsRow(item),
      ];
      return rows.isEmpty ? null : Section(title: texts.bankDetails, children: rows);
    }

    return SectionPage(
      title: texts.cards,
      error: vault.hasValue ? vault.error : null,
      onRefresh: () {
        ref
          ..invalidate(rewardsProvider)
          ..invalidate(bestCardsProvider);
        return ref.refresh(vaultProvider.future);
      },
      action: hasVault
          ? IconButton(
              tooltip: texts.saveCard,
              icon: const Icon(LucideIcons.plus),
              onPressed: () => openForm<void>(context, const VaultForm(kind: VaultKind.card)),
            )
          : null,
      children: [
        if (rated.isNotEmpty) CardPicker(isOnlyOne: rated.length == 1),
        if (hasVault)
          ...switch (vault) {
            AsyncValue(:final value?) => [
              Row(
                spacing: 8,
                children: [
                  Icon(LucideIcons.lockKeyhole, size: 16, color: context.colors.muted),
                  Expanded(
                    child: Text(
                      texts.storedEncrypted,
                      style: context.styles.bodyMedium!.copyWith(color: context.colors.muted),
                    ),
                  ),
                ],
              ),
              if (value.every((item) => !item.isMine))
                Panel(
                  child: Message(
                    icon: LucideIcons.contactRound,
                    title: texts.vaultEmpty,
                    text: texts.vaultEmptyText,
                    action: FilledButton(
                      onPressed: () => openForm<void>(context, const VaultForm(kind: VaultKind.card)),
                      child: Text(texts.saveCard),
                    ),
                  ),
                ),
              ...faces(value.where((item) => item.isMine)),
              ?details(value.where((item) => item.isMine)),
              if (value.any((item) => !item.isMine)) ...[
                Heading(texts.sharedWithYou, style: context.styles.titleMedium),
                ...faces(value.where((item) => !item.isMine)),
                ?details(value.where((item) => !item.isMine)),
              ],
            ],
            AsyncError(:final error) => [
              Problem(text: failureText(texts, error), onRetry: () => ref.invalidate(vaultProvider)),
            ],
            _ => const [Skeleton(height: 176), Skeleton(height: 176)],
          },
      ],
    );
  }
}

class _DetailsRow extends StatelessWidget {
  const _DetailsRow(this.item);

  final VaultItem item;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    return ListTile(
      leading: const IconTile(icon: LucideIcons.landmark, tint: 0),
      title: Text(item.label, style: context.styles.titleSmall),
      subtitle: Text(
        item.isMine ? item.ifsc ?? texts.bankDetails : texts.fromOwner(item.ownerName),
        style: context.styles.bodySmall,
      ),
      trailing: item.ending == null ? null : Text('•••• ${item.ending}', style: context.styles.bodySmall),
      onTap: () => openPage(context, VaultPage(item.id, name: item.label)),
    );
  }
}
