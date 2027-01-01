import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/providers/wealth_provider.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/utils/wealth_look.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';
import 'package:richebutler_api/api.dart' show Holding, HoldingKind, TaxEstimate, TaxKind;

/// What would stay after selling today. The rules live on the server.
class HoldingTax extends StatefulWidget {
  const HoldingTax(this.item, {super.key});

  final Holding item;

  @override
  State<HoldingTax> createState() => _HoldingTaxState();
}

class _HoldingTaxState extends State<HoldingTax> {
  TaxKind _kind = TaxKind.equity;
  String _amount = '';
  String _used = '';
  String _rate = '30';

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final amount = parseMoney(_amount) ?? 0;
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: Sizes.gap,
        children: [
          Heading(texts.taxTitle, style: context.styles.titleMedium),
          if (widget.item.kind == HoldingKind.fund)
            ChoicePills(
              title: texts.fundKind,
              options: [(TaxKind.equity, texts.taxEquity), (TaxKind.debt, texts.taxDebt)],
              chosen: _kind,
              onChosen: (kind) => setState(() => _kind = kind),
            ),
          NumberField(
            key: const Key('sell for'),
            label: texts.sellFor,
            text: _amount,
            example: texts.everything,
            onChanged: (text) => setState(() => _amount = text),
          ),
          if (_kind == TaxKind.debt)
            NumberField(
              key: const Key('tax rate'),
              label: texts.incomeTaxRate,
              text: _rate,
              onChanged: (text) => setState(() => _rate = text),
            )
          else
            NumberField(
              key: const Key('gains taken'),
              label: texts.gainsTaken,
              text: _used,
              example: '0',
              hint: Text(texts.gainsTakenHint, style: context.styles.bodySmall),
              onChanged: (text) => setState(() => _used = text),
            ),
          LiveAnswer(
            question: (
              holdingId: widget.item.id,
              kind: _kind,
              // A percentage has two decimals, like rupees.
              incomeRate: (parseMoney(_rate) ?? 3000).clamp(0, 5000),
              used: parseMoney(_used) ?? 0,
              amount: amount > 0 && amount < widget.item.value ? amount : null,
            ),
            providerOf: taxProvider.call,
            builder: (context, answer) => _Answer(answer, kind: _kind),
          ),
        ],
      ),
    );
  }
}

class _Answer extends StatelessWidget {
  const _Answer(this.answer, {required this.kind});

  final TaxEstimate answer;
  final TaxKind kind;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final muted = context.styles.bodyMedium!.copyWith(color: context.colors.muted);
    final isEquity = kind == TaxKind.equity;
    (String, Widget) line(String label, int gain, [int? rate]) => (
      rate == null ? label : '$label, ${rateText(rate)}',
      Amount(gain, format: AmountFormat.signed, style: context.styles.titleSmall),
    );
    return Semantics(
      liveRegion: true,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(texts.taxAbout, style: muted),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: AlignmentDirectional.centerStart,
            child: Amount(answer.tax, style: context.styles.titleLarge),
          ),
          AmountText((show) => texts.wouldStay(show(answer.left)), style: muted),
          const SizedBox(height: 8),
          Facts([
            line(isEquity ? texts.heldYear : texts.boughtSince, answer.short.gain, answer.shortRate),
            line(isEquity ? texts.heldLonger : texts.boughtBefore, answer.long.gain, answer.longRate),
            if (answer.exempt > 0) line(texts.taxFree, -answer.exempt),
          ]),
          if (answer.next case final next? when next.saves > 0)
            AmountText(
              (show) =>
                  texts.taxWait(dayText(texts, Day(next.date).plus(-366)), dayText(texts, next.date), show(next.saves)),
              style: context.styles.bodyMedium,
            ),
          const SizedBox(height: 8),
          Text(texts.taxNote, style: context.styles.bodySmall),
        ],
      ),
    );
  }
}
