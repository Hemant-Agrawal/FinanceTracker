import 'package:flutter_test/flutter_test.dart';
import 'package:richebutler/utils/money.dart';

void main() {
  test('shows amounts as in the browser', () {
    expect(formatMoney(12500000), '₹1,25,000');
    expect(formatMoney(45050), '₹450.50');
    expect(formatMoney(5), '₹0.05');
    expect(formatMoney(100000000000000), '₹10,00,00,00,00,000');
    expect(formatSigned(-45000), '−₹450');
    expect(formatSigned(45000), '+₹450');
    expect(formatSigned(0), '₹0');
    expect(formatTotal(-100), '−₹1');
    expect(formatTotal(100), '₹1');
  });

  test('shows other currencies with their own decimals and groups', () {
    expect(formatMoney(12500050, currency: 'USD'), r'$125,000.50');
    expect(formatMoney(1250, currency: 'JPY', decimals: 0), '¥1,250');
    expect(formatMoney(1250500, currency: 'KWD', decimals: 3), 'KWD\u00a01,250.500');
  });

  test('reads typed amounts exactly', () {
    expect(parseMoney('1,25,000.50'), 12500050);
    expect(parseMoney('₹ 450'), 45000);
    expect(parseMoney('0.1'), 10);
    expect(parseMoney('.5'), 50);
    expect(parseMoney('12.'), 1200);
    // As a double this is 1.1500000000000001 times 100.
    expect(parseMoney('1.15'), 115);
    expect(parseMoney('9999999999.99'), 999999999999);
    expect(parseMoney('1250', decimals: 0), 1250);
    for (final wrong in ['', '.', 'abc', '1.234', '-5', '1.2.3', '12345678901']) {
      expect(parseMoney(wrong), isNull, reason: wrong);
    }
    expect(parseMoney('1.5', decimals: 0), isNull);
  });

  test('gives back what was typed', () {
    for (final amount in [1, 50, 100, 45050, 12500000]) {
      expect(parseMoney(typedMoney(amount)), amount);
    }
    expect(typedMoney(-1250500, currency: 'KWD', decimals: 3), '1250.500');
  });

  test('takes the comma of a German or French keyboard as the point', () {
    expect(parseMoney('12,50'), 1250);
    expect(parseMoney('12,5'), 1250);
    expect(parseMoney('12,'), 1200);
    expect(parseMoney('1,250', decimals: 3), 1250);
    // Three digits after it are a group, because rupees have only two decimals.
    expect(parseMoney('1,250'), 125000);
    expect(parseMoney('1,250', decimals: 0), 1250);
    for (final wrong in ['12,5000', '1.250,50', '12,50.5', '1,2,3', ',250']) {
      expect(parseMoney(wrong), isNull, reason: wrong);
    }
  });

  test('puts the commas into what was typed', () {
    expect(groupTyped('125000.5'), '1,25,000.5');
    expect(groupTyped('125000', currency: 'USD'), '125,000');
    expect(groupTyped('12,5'), '12.5');
    expect(groupTyped('1.2.3'), '1.2.3');
  });
}
