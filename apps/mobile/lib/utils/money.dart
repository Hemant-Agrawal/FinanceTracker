import 'package:intl/intl.dart';

/// An amount in the smallest unit of its currency, such as paise. Always a whole number, never a double.
typedef Minor = int;

const rupee = 'INR';

/// The true minus, which is as wide as the digits. The one on a keyboard is shorter.
const minus = '\u2212';

/// Puts commas into whole digits: 1,25,000 for rupees and 125,000 for everything else.
String groupDigits(String digits, {String currency = rupee}) {
  final groups = currency == rupee ? RegExp(r'\B(?=(\d{2})*\d{3}$)') : RegExp(r'\B(?=(\d{3})+$)');
  return digits.replaceAll(groups, ',');
}

/// The size of an amount without a sign, with decimals only when there are any.
String formatMoney(Minor amount, {String currency = rupee, int decimals = 2}) {
  final digits = '${amount.abs()}'.padLeft(decimals + 1, '0');
  final whole = groupDigits(digits.substring(0, digits.length - decimals), currency: currency);
  final fraction = digits.substring(digits.length - decimals);
  return '${symbolOf(currency)}$whole${fraction.contains(RegExp('[1-9]')) ? '.$fraction' : ''}';
}

/// With a sign for money in and out. Nothing has none.
String formatSigned(Minor amount, {String currency = rupee, int decimals = 2}) {
  final sign = amount == 0 ? '' : (amount < 0 ? minus : '+');
  return '$sign${formatMoney(amount, currency: currency, decimals: decimals)}';
}

/// A total or balance: a minus when below zero, but no plus above it.
String formatTotal(Minor amount, {String currency = rupee, int decimals = 2}) =>
    '${amount < 0 ? minus : ''}${formatMoney(amount, currency: currency, decimals: decimals)}';

/// Such as ₹ or $. Currencies without a sign of their own show their letters and a space.
String symbolOf(String currency) {
  if (currency == rupee) return '₹';
  final symbol = NumberFormat.simpleCurrency(locale: 'en', name: currency).currencySymbol;
  return RegExp(r'[A-Za-z]$').hasMatch(symbol) ? '$currency\u00a0' : symbol;
}

/// Whole digits with commas between groups of two or three, and three at the end.
final _groups = RegExp(r'^\d{1,3}(,\d{2,3})*,\d{3}$');

/// A typed amount with only digits and a point, such as 125000.50. Null when it is no amount.
/// Many keyboards only have a comma for decimals. So 12,50 is twelve and a half, and 1,250 is a thousand and more.
String? plainTyped(String text, {int decimals = 2}) {
  var plain = text.replaceAll(RegExp(r'[₹\s]'), '');
  final comma = plain.indexOf(',');
  if (comma >= 0) {
    final point = plain.indexOf('.');
    final after = plain.length - comma - 1;
    // Prices of shares have up to four decimals. There, 1,250 would otherwise become one and a quarter.
    final isGroup = decimals > 3 && after == 3;
    final isDecimal = point < 0 && comma == plain.lastIndexOf(',') && after <= decimals && !isGroup;
    final whole = point < 0 ? plain : plain.substring(0, point);
    if (isDecimal) {
      plain = plain.replaceFirst(',', '.');
    } else if (_groups.hasMatch(whole)) {
      plain = whole.replaceAll(',', '') + (point < 0 ? '' : plain.substring(point));
    }
  }
  return RegExp(r'^\d*(\.\d*)?$').hasMatch(plain) ? plain : null;
}

/// Reads a typed amount such as "1,25,000.50". Works on the text itself, so no rounding can creep in.
/// Null when it is no amount, or has more decimals than the currency.
Minor? parseMoney(String text, {int decimals = 2}) {
  final plain = plainTyped(text, decimals: decimals);
  final match = plain == null ? null : RegExp(r'^(\d{1,10})?(?:\.(\d*))?$').firstMatch(plain);
  final whole = match?.group(1) ?? '';
  final fraction = match?.group(2) ?? '';
  if (match == null || whole.length + fraction.length == 0 || fraction.length > decimals) return null;
  return int.parse('${whole.isEmpty ? '0' : whole}${fraction.padRight(decimals, '0')}');
}

/// An amount as someone would type it, for a field that already has one.
String typedMoney(Minor amount, {String currency = rupee, int decimals = 2}) => formatMoney(
  amount,
  currency: currency,
  decimals: decimals,
).substring(symbolOf(currency).length).replaceAll(',', '');

/// A typed amount with commas between its groups. What is no amount stays as it is.
String groupTyped(String text, {String currency = rupee, int decimals = 2}) {
  final plain = plainTyped(text, decimals: decimals);
  if (plain == null) return text;
  final [whole, ...fraction] = plain.split('.');
  return [groupDigits(whole, currency: currency), ...fraction].join('.');
}
