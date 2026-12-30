import 'package:flutter/services.dart';
import 'package:richebutler/utils/money.dart';

/// Puts the commas into an amount while it is typed.
class AmountFormatter extends TextInputFormatter {
  const AmountFormatter({this.currency = rupee});

  final String currency;

  @override
  TextEditingValue formatEditUpdate(TextEditingValue oldValue, TextEditingValue newValue) {
    var text = newValue.text;
    final caret = newValue.selection.end < 0 ? text.length : newValue.selection.end;
    // Many keyboards only have a comma for decimals. The commas between groups are always put in by this formatter, so
    // one that was just typed is meant as the point. Read as a group, 12,50 would become 1250.
    if (text.length == oldValue.text.length + 1 && caret > 0 && text[caret - 1] == ',') {
      if (text.contains('.')) return oldValue;
      text = text.replaceRange(caret - 1, caret, '.');
    }
    final grouped = groupTyped(text, currency: currency);
    if (!RegExp(r'^[\d,]*\.?\d*$').hasMatch(grouped)) return oldValue;
    // The caret stays behind the same digit, however many commas now stand before it.
    final before = text.substring(0, caret).replaceAll(RegExp(r'[₹,\s]'), '').length;
    var at = 0;
    for (var seen = 0; at < grouped.length && seen < before; at++) {
      if (grouped[at] != ',') seen++;
    }
    return TextEditingValue(
      text: grouped,
      selection: TextSelection.collapsed(offset: at),
    );
  }
}
