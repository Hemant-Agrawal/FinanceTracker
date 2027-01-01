import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/services/transaction_filter.dart';
import 'package:richebutler/theme/colors.dart';
import 'package:richebutler/theme/theme.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/widgets/parts.dart';

/// The first and the last day, each on its own.
class PeriodDays extends StatelessWidget {
  const PeriodDays({required this.period, required this.onChanged, super.key});

  final Period period;
  final ValueChanged<Period> onChanged;

  @override
  Widget build(BuildContext context) {
    final texts = Texts.of(context);
    Future<Day?> choose(Day? now, {Day? first, Day? last}) async {
      final start = first?.forCalendar ?? DateTime(1970);
      final end = last?.forCalendar ?? DateTime(2100, 12, 31);
      var initial = (now ?? Day.today()).forCalendar;
      if (initial.isBefore(start)) initial = start;
      if (initial.isAfter(end)) initial = end;
      final date = await showDatePicker(context: context, initialDate: initial, firstDate: start, lastDate: end);
      return date == null ? null : Day.of(date);
    }

    Widget field(String label, Day? day, Future<void> Function() onTap) => Expanded(
      child: OutlinedButton(
        style: OutlinedButton.styleFrom(padding: const EdgeInsets.symmetric(horizontal: 10)),
        onPressed: onTap,
        child: Row(
          spacing: 8,
          children: [
            Icon(LucideIcons.calendar, size: 16, color: context.colors.muted),
            Expanded(
              child: Align(
                alignment: AlignmentDirectional.centerStart,
                child: ShrinkingText(
                  day == null ? label : '$label: ${day.full(texts.localeName)}',
                  style: context.styles.bodyMedium,
                ),
              ),
            ),
          ],
        ),
      ),
    );
    return Row(
      spacing: 8,
      children: [
        field(texts.fromTitle, period.from, () async {
          final day = await choose(period.from, last: period.to);
          if (day != null) onChanged((from: day, to: period.to));
        }),
        field(texts.toTitle, period.to, () async {
          final day = await choose(period.to, first: period.from);
          if (day != null) onChanged((from: period.from, to: day));
        }),
      ],
    );
  }
}
