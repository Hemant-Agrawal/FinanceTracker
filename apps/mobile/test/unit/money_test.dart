import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:richebutler/utils/amount_formatter.dart';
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
    expect(typedMoney(-1250500, currency: 'KWD', decimals: 3), '1,250.500');
  });

  group('while typing', () {
    TextEditingValue at(String text, [int? caret]) => TextEditingValue(
      text: text,
      selection: TextSelection.collapsed(offset: caret ?? text.length),
    );
    TextEditingValue type(TextEditingValue old, TextEditingValue next) =>
        const AmountFormatter().formatEditUpdate(old, next);

    test('puts the commas in and keeps the caret behind the same digit', () {
      expect(type(at('12,500'), at('12,5000')), at('1,25,000'));
      expect(type(at('1,25,000', 4), at('1,295,000', 4)), at('12,95,000', 4));
    });

    test('takes the comma of a German or French keyboard as the point', () {
      final typed = type(at('12'), at('12,'));
      expect(typed.text, '12.');
      expect(parseMoney(type(typed, at('12.5')).text), 1250);
      // A second one changes nothing.
      expect(type(at('12.5'), at('12.5,')).text, '12.5');
    });

    test('leaves out what is no amount', () {
      expect(type(at('12'), at('12a')).text, '12');
      expect(type(at(''), at('1,25,000')).text, '1,25,000');
    });
  });
}
