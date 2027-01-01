import 'package:flutter_test/flutter_test.dart';
import 'package:richebutler/utils/money.dart';
import 'package:richebutler/utils/wealth_look.dart';

void main() {
  test('writes prices, units and rates with the decimals they have', () {
    expect(fineText(15825000, least: 2), '1,582.50');
    expect(fineText(4123450, least: 3), '412.345');
    expect(fineText(250000), '25');
    expect(fineText(5), '0.0005');
    expect([rateText(850), rateText(1000), rateText(735)], ['8.5%', '10%', '7.35%']);
  });

  test('reads a price of more than a thousand with its comma', () {
    expect(parseMoney('1,250', decimals: 4), 12500000);
    expect(parseMoney('1,25,000.5', decimals: 4), 1250005000);
    expect(parseMoney('12,5', decimals: 4), 125000);
    expect(parseMoney('1,250', decimals: 3), 1250);
  });

  // The same numbers as grow() in apps/web/src/lib/projection.ts.
  test('grows what is there and what is added', () {
    expect(grow(10000000, 0, 10, 2), [10000000, 11000000, 12100000]);
    expect(grow(0, 100000, 0, 2), [0, 1200000, 2400000]);
    expect(grow(0, 100000, 12, 1).last, greaterThan(1200000));
  });
}
