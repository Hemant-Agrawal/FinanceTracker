import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/look_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler_api/api.dart';

enum AmountFormat { plain, signed, total }

/// Every amount goes through here, so "Hide amounts" covers them all.
class Amount extends ConsumerWidget {
  const Amount(this.value, {this.foreign, this.format = AmountFormat.plain, this.style, super.key});

  /// Paise.
  final int value;

  /// Shown instead of the rupees, for money that is in another currency.
  final ForeignAmount? foreign;
  final AmountFormat format;
  final TextStyle? style;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    if (ref.watch(lookProvider.select((look) => look.hidesAmounts))) {
      return Text('₹••••', style: style, semanticsLabel: Texts.of(context).amountHidden);
    }
    return Text(
      textOf(value, foreign: foreign, format: format),
      style: style,
    );
  }

  static String textOf(int value, {ForeignAmount? foreign, AmountFormat format = AmountFormat.plain}) {
    final show = switch (format) {
      AmountFormat.plain => formatMoney,
      AmountFormat.signed => formatSigned,
      AmountFormat.total => formatTotal,
    };
    return foreign == null ? show(value) : show(foreign.amount, currency: foreign.currency, decimals: foreign.decimals);
  }
}

/// A sentence with amounts in it. The one who writes it gets a way to show an amount that is hidden when it should be.
class AmountText extends ConsumerWidget {
  const AmountText(this.write, {this.style, this.foreign, super.key});

  final String Function(String Function(int value) show) write;
  final TextStyle? style;

  /// Makes an amount of the currency it is in. Empty for rupees.
  final ForeignAmount? Function(int value)? foreign;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isHidden = ref.watch(lookProvider.select((look) => look.hidesAmounts));
    return Text(
      write(
        (value) => isHidden ? '₹••••' : Amount.textOf(value, foreign: foreign?.call(value), format: AmountFormat.total),
      ),
      style: style,
    );
  }
}

/// Green for money that came, red for money that went, blue for money that only moved. The sign says the same.
class TransactionAmount extends StatelessWidget {
  const TransactionAmount(this.row, {this.accountId, this.style, super.key});

  final Transaction row;

  /// The account it is seen from. Money that moved is then shown as that account has it.
  final String? accountId;
  final TextStyle? style;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final isMoved = row.type == TransactionType.transfer;
    final color = row.type == TransactionType.opening || row.amount == 0
        ? null
        : isMoved
        ? colors.accent
        : row.amount > 0
        ? colors.gain
        : colors.loss;
    return Amount(
      row.amount,
      foreign: isMoved && row.targetId == accountId ? row.received : row.foreign,
      format: isMoved ? AmountFormat.plain : AmountFormat.signed,
      style: (style ?? DefaultTextStyle.of(context).style).copyWith(color: color, fontWeight: FontWeight.w600),
    );
  }
}

extension PlainForeign on ForeignBalance {
  /// Only the amount, without the rate it was worked out with.
  ForeignAmount get plain => ForeignAmount(currency: currency, decimals: decimals, amount: amount);
}
