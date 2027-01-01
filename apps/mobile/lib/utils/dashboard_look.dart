import 'package:intl/intl.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';
import 'package:richebutler/l10n/generated/texts.dart';
import 'package:richebutler/services/dashboard_layout.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/utils/wording.dart';
import 'package:richebutler_api/api.dart';

// The words of the dashboards, the same as in apps/web/src/dashboards/words.ts.

List<(DashboardPeriod, String)> periodNames(Texts texts) => [
  (DashboardPeriod.thisMonth, texts.thisMonth),
  (DashboardPeriod.lastMonth, texts.lastMonth),
  (DashboardPeriod.last30Days, texts.last30Days),
  (DashboardPeriod.last90Days, texts.last90Days),
  (DashboardPeriod.last6Months, texts.last6Months),
  (DashboardPeriod.last12Months, texts.last12Months),
  (DashboardPeriod.thisFy, texts.financialYear),
  (DashboardPeriod.lastFy, texts.lastFinancialYear),
  (DashboardPeriod.thisYear, texts.thisCalendarYear),
  (DashboardPeriod.lastYear, texts.lastCalendarYear),
];

String periodName(Texts texts, DashboardPeriod period) =>
    periodNames(texts).where((item) => item.$1 == period).firstOrNull?.$2 ?? texts.thisMonth;

String measureName(Texts texts, CardMeasure measure) => switch (measure) {
  CardMeasure.received => texts.typeReceived,
  CardMeasure.kept => texts.keptMoney,
  CardMeasure.count => texts.paymentCount,
  CardMeasure.average => texts.averagePayment,
  _ => texts.spent,
};

String groupName(Texts texts, CardGroup group) => switch (group) {
  CardGroup.category => texts.category,
  CardGroup.tag => texts.tagWord,
  CardGroup.payee => texts.shopOrPerson,
  CardGroup.account => texts.account,
  CardGroup.space => texts.space,
  CardGroup.day => texts.dayTitle,
  CardGroup.week => texts.weekView,
  CardGroup.month => texts.month,
  CardGroup.weekday => texts.dayOfWeek,
  _ => texts.oneTotal,
};

String splitName(Texts texts, CardSplit split) => switch (split) {
  CardSplit.tag => texts.tagWord,
  CardSplit.account => texts.account,
  CardSplit.space => texts.space,
  _ => texts.category,
};

({String label, IconData icon}) lookOfCard(Texts texts, CardLook look) => switch (look) {
  CardLook.bars => (label: texts.barsLook, icon: LucideIcons.rows3),
  CardLook.columns => (label: texts.columnsLook, icon: LucideIcons.chartColumn),
  CardLook.line => (label: texts.lineLook, icon: LucideIcons.chartLine),
  CardLook.area => (label: texts.areaLook, icon: LucideIcons.chartArea),
  CardLook.donut => (label: texts.ringLook, icon: LucideIcons.chartPie),
  CardLook.table => (label: texts.tableLook, icon: LucideIcons.table2),
  _ => (label: texts.numberWord, icon: LucideIcons.hash),
};

/// What a card is called when it was not given a name.
String titleOf(Texts texts, DashboardCard card) {
  if (card.title.isNotEmpty) return card.title;
  if (card.source_ == CardSource.text) return texts.note;
  if (card.source_ == CardSource.netWorth) return texts.netWorth;
  final measure = measureName(texts, card.measure);
  return card.group == CardGroup.none
      ? measure
      : texts.measureBy(measure, lowered(texts, groupName(texts, card.group)));
}

/// What a label of the server is called. Names of days and months are as short as they can be on an axis.
String labelOf(Texts texts, DashboardCard card, String label, {bool isShort = false}) {
  final locale = texts.localeName;
  String month(String day) => isShort ? DateFormat.MMM(locale).format(Day(day).forCalendar) : Day(day).month(locale);
  if (card.source_ == CardSource.netWorth) return isShort ? month(label) : Day(label).full(locale);
  return switch (card.group) {
    CardGroup.day => Day(label).short(locale),
    CardGroup.week when isShort => Day(label).short(locale),
    CardGroup.week => texts.weekOf(Day(label).short(locale)),
    CardGroup.month => month('$label-01'),
    // 4 January 2027 is a Monday, which is the first one.
    CardGroup.weekday => (isShort ? DateFormat.E(locale) : DateFormat.EEEE(locale)).format(
      const Day('2027-01-03').plus(int.parse(label)).forCalendar,
    ),
    _ when label == leftOver => texts.kindOther,
    CardGroup.category => categoryTitle(texts, label),
    _ => label,
  };
}

/// The name of a line or a part of a column.
String seriesOf(Texts texts, DashboardCard card, String name) {
  if (name == leftOver) return texts.kindOther;
  return card.split == CardSplit.category ? categoryTitle(texts, name) : name;
}

/// The days of a card. The year is said once when it is the same.
String rangeText(Texts texts, String from, String to) {
  final locale = texts.localeName;
  if (from == to) return Day(from).full(locale);
  return from.substring(0, 4) == to.substring(0, 4)
      ? texts.fromTo(Day(from).short(locale), Day(to).short(locale))
      : texts.fromTo(Day(from).full(locale), Day(to).full(locale));
}

/// Numbers as text, for charts. "Hide amounts" covers them too.
class CardNumbers {
  CardNumbers(Texts texts, this.unit, {required this.isHidden}) : _locale = texts.localeName == 'hi' ? 'hi' : 'en_IN';

  final CardUnit unit;
  final bool isHidden;
  final String _locale;

  bool get _isCount => unit == CardUnit.count;

  String full(int value) {
    if (_isCount) return NumberFormat.decimalPattern(_locale).format(value);
    return isHidden ? '₹••••' : formatTotal(value);
  }

  /// Short enough for an axis.
  String axis(num value) {
    final short = NumberFormat.compact(locale: _locale);
    if (_isCount) return short.format(value);
    return isHidden ? '••' : '${value < 0 ? minus : ''}₹${short.format(value.abs() / 100)}';
  }
}
