import 'package:flutter_test/flutter_test.dart';
import 'package:richebutler/services/transaction_filter.dart';
import 'package:richebutler/utils/day.dart';

void main() {
  test('knows the months and the financial year, also in January', () {
    final inJanuary = periodsOf(const Day('2027-01-31'));
    expect(inJanuary.thisMonth, (from: const Day('2027-01-01'), to: const Day('2027-01-31')));
    expect(inJanuary.lastMonth, (from: const Day('2026-12-01'), to: const Day('2026-12-31')));
    expect(inJanuary.lastMonths, (from: const Day('2026-11-01'), to: const Day('2027-01-31')));
    expect(inJanuary.financialYear, (from: const Day('2026-04-01'), to: const Day('2027-03-31')));
    expect(periodsOf(const Day('2026-04-01')).financialYear.from, '2026-04-01');
    expect(periodsOf(const Day('2028-03-15')).lastMonth.to, '2028-02-29');
  });

  test('counts filters without the search, and another space forgets the accounts', () {
    const filter = TransactionFilter(search: 'tea', accounts: {'a', 'b'}, categories: {'Fun'}, period: anyTime);
    expect(filter.count, 3);
    expect(filter.withoutFilters.search, 'tea');
    expect(filter.withoutFilters.count, 0);
    expect(filter.withSpace('s').accounts, isEmpty);
    expect(filter.withSpace('s').withSpace(null).spaceId, isNull);
  });
}
