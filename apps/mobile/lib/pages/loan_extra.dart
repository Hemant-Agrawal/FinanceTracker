import 'dart:math';

import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/wealth_provider.dart';
import 'package:richebutler/services/wealth_service.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/utils/wealth_look.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show LaterPrepayment, LoanItem, PrepaymentAnswer, PrepaymentKeep, SpareMoney;

/// The question behind it: what does one more rupee in this loan save?
class LoanExtra extends StatefulWidget {
  const LoanExtra(this.loan, {required this.spare, super.key});

  /// One with a plan.
  final LoanItem loan;
  final List<SpareMoney> spare;

  @override
  State<LoanExtra> createState() => _LoanExtraState();
}

class _LoanExtraState extends State<LoanExtra> {
  /// A lakh, when no account has anything to spare.
  static const _usual = 10000000;

  late final SpareMoney? _best = widget.spare.isEmpty
      ? null
      : widget.spare.reduce((a, b) => a.amount >= b.amount ? a : b);
  late String _once = typedMoney(min(widget.loan.owed, _best?.amount ?? _usual));
  String _monthly = '';
  String _fee = '';
  int _afterMonths = 0;
  PrepaymentKeep _keep = PrepaymentKeep.emi;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final loan = widget.loan;
    final (once, monthly) = (parseMoney(_once) ?? 0, parseMoney(_monthly) ?? 0);
    final hint = context.styles.bodySmall;
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: Sizes.gap,
        children: [
          Heading(texts.payExtra, style: context.styles.titleMedium),
          NumberField(
            key: const Key('once'),
            label: texts.onceIn,
            text: _once,
            hint: _best == null
                ? Text(texts.nothingSpare, style: hint)
                : AmountText((show) => texts.couldSpare(_best.account, show(_best.amount)), style: hint),
            onChanged: (text) => setState(() => _once = text),
          ),
          ChoicePills(
            title: texts.when,
            options: [
              for (final months in [0, 3, 6, 12, 24])
                if (months < loan.plan!.months) (months, months == 0 ? texts.now : texts.inMonths('$months')),
            ],
            chosen: _afterMonths,
            onChosen: (months) => setState(() => _afterMonths = months),
          ),
          NumberField(
            key: const Key('every month'),
            label: texts.withEveryEmi,
            text: _monthly,
            onChanged: (text) => setState(() => _monthly = text),
          ),
          ChoicePills(
            title: texts.andThen,
            options: [(PrepaymentKeep.emi, texts.finishSooner), (PrepaymentKeep.end, texts.smallerEmi)],
            chosen: _keep,
            onChosen: (keep) => setState(() => _keep = keep),
          ),
          NumberField(
            key: const Key('fee'),
            label: texts.feeLabel,
            text: _fee,
            example: '0',
            hint: Text(texts.feeHint, style: hint),
            onChanged: (text) => setState(() => _fee = text),
          ),
          const Divider(),
          if (once <= 0 && monthly <= 0)
            Text(texts.askAmount, style: context.styles.bodyMedium)
          else
            LiveAnswer(
              question: ExtraPayment(
                loanId: loan.accountId,
                once: once,
                afterMonths: _afterMonths,
                monthly: monthly,
                keep: _keep,
                feeRate: (parseMoney(_fee) ?? 0).clamp(0, 1000),
              ),
              providerOf: prepaymentProvider.call,
              builder: (context, answer) => _Answer(answer, loan: loan, chosen: _afterMonths),
            ),
        ],
      ),
    );
  }
}

class _Answer extends StatelessWidget {
  const _Answer(this.answer, {required this.loan, required this.chosen});

  final PrepaymentAnswer answer;
  final LoanItem loan;
  final int chosen;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final result = answer.result;
    final muted = context.styles.bodyMedium!.copyWith(color: context.colors.muted);
    return Semantics(
      liveRegion: true,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(texts.wouldSave, style: muted),
          HeroAmount(whole(result.saved), color: result.saved > 0 ? context.colors.gain : context.colors.loss),
          if (result.monthsSaved > 0)
            Text(texts.finishedSooner(describeMonths(texts, result.monthsSaved)), style: muted)
          else
            AmountText((show) => texts.emiInstead(show(result.emi), show(loan.emi!)), style: muted),
          if (result.fee > 0) AmountText((show) => texts.feeTaken(show(result.fee)), style: context.styles.bodySmall),
          if (answer.later.length > 1) ...[const SizedBox(height: 16), _Waiting(answer.later, chosen: chosen)],
          const SizedBox(height: 12),
          Text(texts.payingIsEarning(rateText(loan.rate!)), style: context.styles.bodySmall),
        ],
      ),
    );
  }
}

/// The best time is nearly always now. This shows how much waiting costs.
class _Waiting extends StatelessWidget {
  const _Waiting(this.later, {required this.chosen});

  final List<LaterPrepayment> later;
  final int chosen;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final colors = context.colors;
    final most = later.fold(1, (most, item) => max(most, item.saved));
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 8,
      children: [
        Text(texts.waitingCosts, style: context.styles.titleSmall),
        for (final LaterPrepayment(:afterMonths, :saved) in later)
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 4,
            children: [
              WithEnd(
                end: AmountText(
                  (show) => saved < most
                      ? '${show(whole(saved))} ${texts.lessBy(show(whole(most) - whole(saved)))}'
                      : show(whole(saved)),
                  style: context.styles.bodyMedium,
                ),
                child: Text(
                  afterMonths == 0 ? texts.paidNow : texts.inMonths('$afterMonths'),
                  style: afterMonths == chosen ? context.styles.titleSmall : context.styles.bodyMedium,
                ),
              ),
              ExcludeSemantics(
                child: LinearProgressIndicator(
                  value: (saved / most).clamp(0, 1),
                  minHeight: 6,
                  borderRadius: BorderRadius.circular(3),
                  color: afterMonths == chosen ? colors.accent : colors.fieldLine,
                  backgroundColor: colors.hover,
                ),
              ),
            ],
          ),
      ],
    );
  }
}
