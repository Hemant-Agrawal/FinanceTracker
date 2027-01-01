import 'package:flutter/foundation.dart' show immutable;
import 'package:richebutler_api/api.dart';

/// Where a row of a statement goes.
sealed class RowTarget {
  const RowTarget();
}

/// It is the transaction that is there already, so it is not added again.
@immutable
class SameEntry extends RowTarget {
  const SameEntry();

  @override
  bool operator ==(Object other) => other is SameEntry;

  @override
  int get hashCode => 0;
}

@immutable
class IntoCategory extends RowTarget {
  const IntoCategory(this.name);

  final String name;

  @override
  bool operator ==(Object other) => other is IntoCategory && other.name == name;

  @override
  int get hashCode => name.hashCode;
}

/// Money that only moved to or from another account.
@immutable
class IntoAccount extends RowTarget {
  const IntoAccount(this.id);

  final String id;

  @override
  bool operator ==(Object other) => other is IntoAccount && other.id == id;

  @override
  int get hashCode => id.hashCode;
}

@immutable
class RowChoice {
  const RowChoice(this.target, {this.isIncluded = true, this.isTouched = false});

  final RowTarget target;
  final bool isIncluded;

  /// Set once the person chose it, so it does not change along with similar rows.
  final bool isTouched;
}

/// What is chosen for each row of a statement, the same way as in the browser, in import.tsx.
@immutable
class ImportChoices {
  const ImportChoices._(this.preview, this._choices);

  factory ImportChoices.of(ImportPreview preview) => ImportChoices._(preview, {
    for (final row in preview.rows)
      if (isOpen(row))
        row.line: RowChoice(
          row.similar != null
              ? const SameEntry()
              : switch (row.suggestion.category) {
                  final category? => IntoCategory(category),
                  _ => IntoAccount(row.suggestion.accountId!),
                },
        ),
  });

  final ImportPreview preview;
  final Map<int, RowChoice> _choices;

  static bool isOpen(ImportRow row) => row.status != ImportStatus.imported;

  Iterable<ImportRow> get open => preview.rows.where(isOpen);
  Iterable<ImportRow> get cameBefore => preview.rows.where((row) => !isOpen(row));
  Iterable<ImportRow> get included => open.where((row) => _choices[row.line]!.isIncluded);
  Iterable<ImportRow> get added => included.where((row) => _choices[row.line]!.target is! SameEntry);

  /// Empty for a row that came in before.
  RowChoice? operator [](ImportRow row) => _choices[row.line];

  /// Nobody looked at a suggestion that is only a fallback. It goes to the list of what is to check.
  bool needsLook(ImportRow row) {
    final choice = _choices[row.line];
    return choice != null && choice.isIncluded && !row.isSure && !choice.isTouched && choice.target is! SameEntry;
  }

  ImportChoices choose(ImportRow row, RowTarget target) {
    final next = {..._choices, row.line: RowChoice(target, isTouched: true)};
    // One choice for a shop is enough for all of its rows.
    if (target is! SameEntry) {
      for (final like in open) {
        final now = next[like.line]!;
        final isAlike = like.payee == row.payee && (like.amount > 0) == (row.amount > 0);
        if (isAlike && !now.isTouched && now.target is! SameEntry) {
          next[like.line] = RowChoice(target, isIncluded: now.isIncluded);
        }
      }
    }
    return ImportChoices._(preview, next);
  }

  ImportChoices include(Iterable<ImportRow> rows, {required bool isIncluded}) => ImportChoices._(preview, {
    ..._choices,
    for (final row in rows)
      row.line: RowChoice(_choices[row.line]!.target, isIncluded: isIncluded, isTouched: _choices[row.line]!.isTouched),
  });

  /// What the app will say after the import, next to what the bank printed. Empty when they cannot be compared.
  ({String date, int bank, int app})? check({required bool keepsBalance}) {
    final check = preview.check;
    // A statement that ends before the balance was entered says nothing about that balance.
    if (check == null || check.date.compareTo(preview.balanceDate) < 0) return null;
    // Older rows then change the balance on purpose.
    if (!keepsBalance && added.any((row) => row.beforeBalance)) return null;
    final app = added.fold(check.app, (sum, row) => sum + (row.beforeBalance ? 0 : row.amount));
    return (date: check.date, bank: check.bank, app: app);
  }

  List<ImportChoiceInput> toInput() => [
    for (final row in included)
      switch (_choices[row.line]!.target) {
        SameEntry() => ImportChoiceInput(
          line: row.line,
          action: ImportAction.same,
          transactionId: row.similar!.transactionId,
        ),
        IntoCategory(:final name) => ImportChoiceInput(
          line: row.line,
          action: ImportAction.add,
          target: ImportTargetInput(category: name),
          unsure: needsLook(row),
        ),
        IntoAccount(:final id) => ImportChoiceInput(
          line: row.line,
          action: ImportAction.add,
          target: ImportTargetInput(accountId: id),
          unsure: needsLook(row),
        ),
      },
  ];
}
