import 'package:flutter/foundation.dart' show immutable;
import 'package:richebutler/services/statement_opener.dart';
import 'package:richebutler_api/api.dart';

/// Where a statement goes: an account that is there, or one that the import makes. The server makes it together with its
/// rows, so nothing is there before the import.
@immutable
class StatementTarget {
  const StatementTarget.of(Account this.account) : made = null;
  const StatementTarget.make(NewStatementAccountInput this.made) : account = null;

  final Account? account;
  final NewStatementAccountInput? made;

  String? get id => account?.id;
  String get name => account?.name ?? made!.name;
  String get spaceId => account?.spaceId ?? made!.spaceId;
  bool get isCard => account?.kind == AccountKind.card || made?.kind == StatementAccountKind.card;

  /// Empty for rupees.
  String? get currency => account?.foreign?.currency;

  /// The new one with what is on it after the last row, when someone knows it.
  NewStatementAccountInput? endingWith(int? balance) => switch (made) {
    final made? => NewStatementAccountInput(spaceId: made.spaceId, name: made.name, kind: made.kind, balance: balance),
    null => null,
  };
}

/// A name for an account that is made for a file, the same as in the browser. It has what the next file is found by.
String nameFor(Recognised? found) {
  final bank = found?.bank;
  if (bank == null) return '';
  final endings = found!.endings;
  return [bank, if (found.isCard ?? false) 'card', if (endings.length == 1) endings.first].join(' ');
}
