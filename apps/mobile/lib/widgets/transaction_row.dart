import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/transaction_details.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/category_icon.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/reward_text.dart';
import 'package:richebutler_api/api.dart' show SpaceKind, Transaction, TransactionType;

/// One transaction in a list. A tap opens its details.
class TransactionRow extends ConsumerWidget {
  const TransactionRow(this.row, {this.accountId, super.key});

  final Transaction row;

  /// The account whose page it stands on.
  final String? accountId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final spaces = ref.watch(signedInProvider).me.spaces;
    final shared = spaces.where((space) => space.id == row.spaceId && space.kind != SpaceKind.private).firstOrNull;
    final isMoved = row.type == TransactionType.transfer;
    final about = [
      if (isMoved) accountOf(texts, row),
      categoryOf(texts, row),
      if (!isMoved) accountOf(texts, row),
      if (shared != null) shared.name,
    ];
    return InkWell(
      onTap: () => showTransaction(context, row),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 8),
        child: Row(
          children: [
            EntryIcon(row),
            const SizedBox(width: 12),
            Expanded(
              child: WithEnd(
                end: Column(
                  crossAxisAlignment: context.hasLargeText ? CrossAxisAlignment.start : CrossAxisAlignment.end,
                  children: [
                    TransactionAmount(row, accountId: accountId, style: context.styles.bodyMedium),
                    Text(Day(row.date).short(texts.localeName), style: context.styles.bodySmall),
                    RewardOf(row),
                  ],
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Flexible(
                          child: Text(
                            fixedName(texts, row.description),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: context.styles.titleSmall,
                          ),
                        ),
                        if (row.needsReview) ...[
                          const SizedBox(width: 6),
                          Icon(
                            LucideIcons.circleQuestionMark,
                            size: 14,
                            color: context.colors.due,
                            semanticLabel: texts.toCheck,
                          ),
                        ],
                      ],
                    ),
                    Text(
                      about.join(', '),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: context.styles.bodySmall,
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
