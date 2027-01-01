import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/utils/wealth_look.dart';
import 'package:richebutler/widgets/amount.dart';
import 'package:richebutler/widgets/filter_pill.dart';
import 'package:richebutler/widgets/line_chart.dart';
import 'package:richebutler/widgets/parts.dart';
import 'package:richebutler/widgets/wealth_parts.dart';

/// What it could come to with a yearly growth that someone picks. It starts with the interest, if there is any. What a
/// fund did so far is no start, because a few good months say little about many years.
class Projection extends StatefulWidget {
  const Projection({required this.value, this.rate, this.monthly, super.key});

  final int value;

  /// In hundredths of a percent. Empty when there is none.
  final int? rate;
  final int? monthly;

  @override
  State<Projection> createState() => _ProjectionState();
}

class _ProjectionState extends State<Projection> {
  static const _usualRate = 1000;
  static const _choices = [5, 10, 15, 20, 30];

  late String _monthly = widget.monthly == null ? '' : typedMoney(widget.monthly!);
  late String _rate = typedRate(widget.rate ?? _usualRate);
  int _years = 10;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    final more = parseMoney(_monthly) ?? 0;
    final rate = parseMoney(_rate);
    final isValid = rate != null && rate <= 10000;
    final values = isValid ? grow(widget.value, more, rate / 100, _years) : const <int>[];
    final now = int.parse(Day.today().substring(0, 4));
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: Sizes.gap,
        children: [
          Heading(texts.couldBecome, style: context.styles.titleMedium),
          NumberField(
            key: const Key('projected monthly'),
            label: texts.addMonthly,
            text: _monthly,
            onChanged: (text) => setState(() => _monthly = text),
          ),
          NumberField(
            key: const Key('projected rate'),
            label: texts.growthYear,
            text: _rate,
            onChanged: (text) => setState(() => _rate = text),
          ),
          ChoicePills(
            title: texts.howManyYears,
            options: [for (final years in _choices) (years, '$years')],
            chosen: _years,
            onChosen: (years) => setState(() => _years = years),
          ),
          if (isValid) ...[
            FittedBox(
              fit: BoxFit.scaleDown,
              alignment: AlignmentDirectional.centerStart,
              child: Amount(whole(values.last), style: context.styles.titleLarge),
            ),
            LineChart(
              title: texts.becomeTitle,
              points: [for (final (index, value) in values.indexed) (label: '${now + index}', value: value)],
              caption: AmountText(
                (show) => texts.ofWhich(show(widget.value + more * 12 * _years)),
                style: context.styles.bodySmall,
              ),
            ),
          ],
          Text(texts.projectionNote, style: context.styles.bodySmall),
        ],
      ),
    );
  }
}
