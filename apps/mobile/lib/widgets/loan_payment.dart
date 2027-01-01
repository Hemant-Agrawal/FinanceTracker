import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/changes_provider.dart';
import 'package:richebutler/providers/money_provider.dart';
import 'package:richebutler/providers/session_provider.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/wealth_look.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/form_page.dart';
import 'package:richebutler/widgets/form_tiles.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler_api/api.dart' show Account, AccountKind, LoanPaymentKind, Transaction, TransactionType;

/// In the details of a transaction: whether it was an EMI or a prepayment, and of which loan. Closes the details once
/// that is saved, because what they say is old then.
class LoanPaymentPart extends ConsumerStatefulWidget {
  const LoanPaymentPart(this.row, {super.key});

  final Transaction row;

  @override
  ConsumerState<LoanPaymentPart> createState() => _LoanPaymentPartState();
}

class _LoanPaymentPartState extends ConsumerState<LoanPaymentPart> with Sending {
  bool _isOpen = false;
  String? _loanId;

  Future<void> _say(String loanId, LoanPaymentKind? kind) => sendAndClose(
    () => ref.read(changesProvider).wealth((service) => service.setLoanPayment(widget.row.id, loanId, kind)),
  );

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final row = widget.row;
    final paid = row.loanPayment;
    final isSpent = row.type == TransactionType.expense && row.amount < 0;
    final canStart = isSpent && row.split == null && !row.acrossSpaces && row.refundOf == null && row.refunded == 0;
    final isOn = ref.watch(signedInProvider).me.features['investments'] ?? false;
    if (!isOn || !row.canEdit || (paid == null && !canStart)) return const SizedBox.shrink();
    final loans = [
      for (final account in ref.watch(accountsProvider).value ?? const <Account>[])
        if (account.kind == AccountKind.loan && account.spaceId == row.spaceId) account,
    ];
    final chosen = loans.where((loan) => loan.id == (paid?.accountId ?? _loanId)).firstOrNull;
    final loan = chosen ?? (paid == null ? loans.firstOrNull : null);
    if (loan == null) return const SizedBox.shrink();
    if (paid == null && !_isOpen) {
      return Align(
        alignment: AlignmentDirectional.centerStart,
        child: TextButton.icon(
          onPressed: () => setState(() => _isOpen = true),
          icon: const Icon(LucideIcons.handCoins, size: 16),
          label: Text(texts.itPaidLoan),
        ),
      );
    }
    return Padding(
      padding: const EdgeInsets.only(top: 12),
      child: Panel(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 12,
          children: [
            if (paid != null)
              Text(texts.paidForLoan(loan.name), style: context.styles.titleSmall)
            else if (loans.length > 1)
              AccountTile(
                label: texts.kindLoan,
                account: loan,
                accounts: loans,
                onChosen: (id) => setState(() => _loanId = id),
              ),
            ChoicePills(
              title: texts.whatPayment,
              options: [
                for (final kind in [LoanPaymentKind.emi, LoanPaymentKind.prepayment]) (kind, paymentLabel(texts, kind)),
              ],
              chosen: paid?.kind,
              onChosen: (kind) => _say(loan.id, kind),
            ),
            if (isSpent) Text(texts.loanPaymentNote, style: context.styles.bodySmall),
            if (isSpent && paid != null)
              OutlinedButton(onPressed: isBusy ? null : () => _say(loan.id, null), child: Text(texts.notForLoan)),
            FailureLine(failure),
          ],
        ),
      ),
    );
  }
}
