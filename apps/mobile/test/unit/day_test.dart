import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:richebutler/utils/day.dart';
import 'package:richebutler/utils/ids.dart';

void main() {
  setUpAll(initializeDateFormatting);

  test('stays the same day, whatever the time is', () {
    expect(Day.of(DateTime(2027, 1, 5)), '2027-01-05');
    expect(Day.of(DateTime(2027, 1, 5, 23, 59)), '2027-01-05');
    expect(Day.of(const Day('2027-03-28').forCalendar), '2027-03-28');
  });

  test('counts over months, leap days and changes of the clock', () {
    expect(const Day('2026-12-31').plus(1), '2027-01-01');
    expect(const Day('2028-02-01').endOfMonth, '2028-02-29');
    expect(const Day('2027-03-27').daysUntil(const Day('2027-03-29')), 2);
    expect(const Day('2027-01-05').daysUntil(const Day('2027-01-04')), -1);
  });

  test('is written in the language of the device', () {
    expect(const Day('2027-01-05').full('en'), '5 Jan 2027');
    expect(const Day('2027-01-05').long('de'), 'Dienstag, 5. Januar');
  });

  test('makes ids that sort by time and are never the same', () {
    final early = newId(now: DateTime(2026));
    final late = newId(now: DateTime(2027));
    expect(early.compareTo(late), lessThan(0));
    expect(early, matches(RegExp(r'^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$')));
    expect({for (var i = 0; i < 1000; i++) newId()}, hasLength(1000));
  });
}
