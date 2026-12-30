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

/// Reads a typed amount such as "1,25,000.50". Works on the text itself, so no rounding can creep in.
/// Null when it is no amount, or has more decimals than the currency.
Minor? parseMoney(String text, {int decimals = 2}) {
  final match = RegExp(r'^(\d{1,10})?(?:\.(\d*))?$').firstMatch(text.replaceAll(RegExp(r'[₹,\s]'), ''));
  final whole = match?.group(1) ?? '';
  final fraction = match?.group(2) ?? '';
  if (match == null || whole.length + fraction.length == 0 || fraction.length > decimals) return null;
  return int.parse('${whole.isEmpty ? '0' : whole}${fraction.padRight(decimals, '0')}');
}

/// An amount as it is typed, for a field that already has one.
String typedMoney(Minor amount, {String currency = rupee, int decimals = 2}) =>
    formatMoney(amount, currency: currency, decimals: decimals).substring(symbolOf(currency).length);

/// Puts the commas in while someone types. A point or zero that was just typed stays.
String groupTyped(String text, {String currency = rupee}) {
  final match = RegExp(r'^(\d*)(\.\d*)?$').firstMatch(text.replaceAll(RegExp(r'[₹,\s]'), ''));
  if (match == null) return text;
  return '${groupDigits(match.group(1)!, currency: currency)}${match.group(2) ?? ''}';
}
