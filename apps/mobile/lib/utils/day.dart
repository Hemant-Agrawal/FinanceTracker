import 'package:intl/intl.dart';

/// A calendar day as the server knows it: YYYY-MM-DD, without a time or timezone.
/// Kept as its own type, so it is never mixed up with a moment and never slips to the day before.
extension type const Day(String value) implements String {
  Day.of(DateTime date) : value = '${_pad(date.year, 4)}-${_pad(date.month, 2)}-${_pad(date.day, 2)}';

  /// The day it is where this device is.
  Day.today() : this.of(DateTime.now());

  static String _pad(int number, int length) => '$number'.padLeft(length, '0');

  /// Noon, only to show or choose the day. Midnight does not exist everywhere when clocks change.
  DateTime get _noon {
    final parts = value.split('-').map(int.parse).toList();
    return DateTime(parts[0], parts[1], parts[2], 12);
  }

  DateTime get forCalendar => _noon;

  Day plus(int days) => Day.of(DateTime(_noon.year, _noon.month, _noon.day + days, 12));

  Day get startOfMonth => Day('${value.substring(0, 8)}01');

  /// The same day of another month, or the last one of a shorter month.
  Day plusMonths(int months) {
    final last = DateTime(_noon.year, _noon.month + months + 1, 0, 12).day;
    return Day.of(DateTime(_noon.year, _noon.month + months, _noon.day < last ? _noon.day : last, 12));
  }

  Day get endOfMonth => Day.of(DateTime(_noon.year, _noon.month + 1, 0, 12));

  /// Counted in UTC, where every day has 24 hours.
  int daysUntil(Day other) => other._utc.difference(_utc).inDays;

  /// Plain English would put the month first, as in America.
  static String _region(String locale) => locale == 'en' ? 'en_IN' : locale;

  DateTime get _utc => DateTime.utc(_noon.year, _noon.month, _noon.day);

  /// 5 Jan
  String short(String locale) => DateFormat.MMMd(_region(locale)).format(_noon);

  /// Tue
  String weekday(String locale) => DateFormat.E(_region(locale)).format(_noon);

  /// January 2027
  String month(String locale) => DateFormat.yMMMM(_region(locale)).format(_noon);

  /// 5 Jan 2027
  String full(String locale) => DateFormat.yMMMd(_region(locale)).format(_noon);

  /// Tuesday, 5 January
  String long(String locale) => DateFormat.MMMMEEEEd(_region(locale)).format(_noon);
}

/// The day a moment is on, where this device is: 5 Jan 2027.
String momentDay(String moment, String locale) => Day.of(DateTime.parse(moment).toLocal()).full(locale);

/// A moment the server wrote down, in the time of this device: 5 Jan, 18:30.
String momentText(String moment, String locale) =>
    DateFormat.MMMd(Day._region(locale)).add_jm().format(DateTime.parse(moment).toLocal());
