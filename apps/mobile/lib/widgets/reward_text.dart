import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/look_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler_api/api.dart' show RewardKind, Transaction;

/// A sentence with amounts and rewards in it. Cashback is money. Points are counted, and hidden together with the
/// amounts. The one who writes it gets a way to show each of them.
class RewardText extends ConsumerWidget {
  const RewardText(this.write, {this.style, super.key});

  final String Function(String Function(int value) money, String Function(RewardKind kind, int value) reward) write;
  final TextStyle? style;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final texts = Texts.of(context);
    final isHidden = ref.watch(lookProvider.select((look) => look.hidesAmounts));
    String money(int value) => isHidden ? '₹••••' : Amount.textOf(value, format: AmountFormat.total);
    String reward(RewardKind kind, int value) => kind == RewardKind.points
        ? '${isHidden ? '••••' : groupDigits('${value.abs()}')} ${value.abs() == 1 ? texts.point : texts.pointsWord}'
        : isHidden
        ? '₹••••'
        : formatMoney(value);
    return Text(write(money, reward), style: style);
  }
}

/// What a payment by card gave back, and how much of it that is. Nothing for a payment that has no part in it.
class RewardOf extends StatelessWidget {
  const RewardOf(this.row, {this.style, super.key});

  final Transaction row;
  final TextStyle? style;

  @override
  Widget build(BuildContext context) {
    final reward = row.reward;
    final style = this.style ?? context.styles.bodySmall!;
    if (reward == null || row.amount == 0) return const SizedBox.shrink();
    if (reward.amount == 0) return Text(Texts.of(context).noReward, style: style.copyWith(color: context.colors.muted));
    final percent = shareText(reward.worth.abs() / row.amount.abs(), 1);
    return RewardText(
      (_, show) => '${reward.amount < 0 ? minus : '+'}${show(reward.kind, reward.amount)} ($percent)',
      style: style.copyWith(color: reward.amount < 0 ? context.colors.loss : context.colors.gain),
    );
  }
}

/// A share in percent, with decimals only when there are any: 5% and 1.25%.
String shareText(double share, int decimals) =>
    '${(share * 100).toStringAsFixed(decimals).replaceFirst(RegExp(r'\.?0+$'), '')}%';

/// The name of a rate. The one for all other payments has none of its own.
String rateLabel(Texts texts, String label) =>
    label == 'Everything else' ? texts.everythingElse : categoryTitles(texts, label);
