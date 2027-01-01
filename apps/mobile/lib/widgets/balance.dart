import 'package:material_ui/material_ui.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler_api/api.dart' show Account;

/// What is in an account, in its own currency first and then in rupees.
class Balance extends StatelessWidget {
  const Balance(this.account, {required this.style, this.alignment = CrossAxisAlignment.end, super.key});

  final Account account;
  final TextStyle style;
  final CrossAxisAlignment alignment;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: alignment,
    children: [
      Amount(account.balance, foreign: account.foreign?.plain, format: AmountFormat.total, style: style),
      if (account.foreign != null) Amount(account.balance, format: AmountFormat.total, style: context.styles.bodySmall),
    ],
  );
}
