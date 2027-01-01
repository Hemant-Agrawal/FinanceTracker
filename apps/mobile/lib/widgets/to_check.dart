import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/pages/review_page.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/parts.dart';

/// One line about new payments that wait for a look. Only shown when there are any.
class ToCheck extends ConsumerWidget {
  const ToCheck(this.count, {super.key});

  final int count;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    return Panel(
      padding: EdgeInsets.zero,
      child: InkWell(
        onTap: () => openPage(context, const ReviewPage()),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: Sizes.side, vertical: 12),
          child: Row(
            spacing: 12,
            children: [
              Icon(LucideIcons.listChecks, size: 18, color: context.colors.accent),
              Expanded(
                child: Text.rich(
                  TextSpan(
                    children: strongIn(
                      texts.strongToCheck,
                      count == 1 ? texts.newPayment : texts.newPayments('$count'),
                    ),
                  ),
                ),
              ),
              Icon(LucideIcons.chevronRight, size: 16, color: context.colors.muted),
            ],
          ),
        ),
      ),
    );
  }
}
