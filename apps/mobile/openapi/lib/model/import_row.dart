//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ImportRow {
  /// Returns a new [ImportRow] instance.
  ImportRow({
    required this.line,
    required this.date,
    required this.description,
    required this.bankText,
    required this.amount,
    required this.status,
    required this.similar,
    required this.suggestion,
    required this.isSure,
    required this.byRule,
    required this.payee,
    required this.beforeBalance,
  });

  /// Line in the file, counted from 1.
  int line;

  /// Calendar day as YYYY-MM-DD, without a time or timezone.
  String date;

  String description;

  String bankText;

  /// In the smallest coin of the account. Below zero for money out.
  int amount;

  ImportStatus status;

  SimilarEntry? similar;

  ImportTarget suggestion;

  /// False when the suggestion is only a fallback.
  bool isSure;

  bool byRule;

  /// Rows with the same one are from the same shop or person.
  String payee;

  /// Dated on or before the day the balance of the account was entered.
  bool beforeBalance;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ImportRow &&
          other.line == line &&
          other.date == date &&
          other.description == description &&
          other.bankText == bankText &&
          other.amount == amount &&
          other.status == status &&
          other.similar == similar &&
          other.suggestion == suggestion &&
          other.isSure == isSure &&
          other.byRule == byRule &&
          other.payee == payee &&
          other.beforeBalance == beforeBalance;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (line.hashCode) +
      (date.hashCode) +
      (description.hashCode) +
      (bankText.hashCode) +
      (amount.hashCode) +
      (status.hashCode) +
      (similar == null ? 0 : similar!.hashCode) +
      (suggestion.hashCode) +
      (isSure.hashCode) +
      (byRule.hashCode) +
      (payee.hashCode) +
      (beforeBalance.hashCode);

  @override
  String toString() =>
      'ImportRow[line=$line, date=$date, description=$description, bankText=$bankText, amount=$amount, status=$status, similar=$similar, suggestion=$suggestion, isSure=$isSure, byRule=$byRule, payee=$payee, beforeBalance=$beforeBalance]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'line'] = this.line;

    json[r'date'] = this.date;

    json[r'description'] = this.description;

    json[r'bankText'] = this.bankText;

    json[r'amount'] = this.amount;

    json[r'status'] = this.status;
    if (this.similar != null) {
      json[r'similar'] = this.similar;
    } else {
      json[r'similar'] = null;
    }

    json[r'suggestion'] = this.suggestion;

    json[r'isSure'] = this.isSure;

    json[r'byRule'] = this.byRule;

    json[r'payee'] = this.payee;

    json[r'beforeBalance'] = this.beforeBalance;
    return json;
  }

  /// Returns a new [ImportRow] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static ImportRow? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'line'), 'Required key "ImportRow[line]" is missing from JSON.');
        assert(json[r'line'] != null, 'Required key "ImportRow[line]" has a null value in JSON.');
        assert(json.containsKey(r'date'), 'Required key "ImportRow[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "ImportRow[date]" has a null value in JSON.');
        assert(json.containsKey(r'description'), 'Required key "ImportRow[description]" is missing from JSON.');
        assert(json[r'description'] != null, 'Required key "ImportRow[description]" has a null value in JSON.');
        assert(json.containsKey(r'bankText'), 'Required key "ImportRow[bankText]" is missing from JSON.');
        assert(json[r'bankText'] != null, 'Required key "ImportRow[bankText]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "ImportRow[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "ImportRow[amount]" has a null value in JSON.');
        assert(json.containsKey(r'status'), 'Required key "ImportRow[status]" is missing from JSON.');
        assert(json[r'status'] != null, 'Required key "ImportRow[status]" has a null value in JSON.');
        assert(json.containsKey(r'similar'), 'Required key "ImportRow[similar]" is missing from JSON.');
        assert(json.containsKey(r'suggestion'), 'Required key "ImportRow[suggestion]" is missing from JSON.');
        assert(json[r'suggestion'] != null, 'Required key "ImportRow[suggestion]" has a null value in JSON.');
        assert(json.containsKey(r'isSure'), 'Required key "ImportRow[isSure]" is missing from JSON.');
        assert(json[r'isSure'] != null, 'Required key "ImportRow[isSure]" has a null value in JSON.');
        assert(json.containsKey(r'byRule'), 'Required key "ImportRow[byRule]" is missing from JSON.');
        assert(json[r'byRule'] != null, 'Required key "ImportRow[byRule]" has a null value in JSON.');
        assert(json.containsKey(r'payee'), 'Required key "ImportRow[payee]" is missing from JSON.');
        assert(json[r'payee'] != null, 'Required key "ImportRow[payee]" has a null value in JSON.');
        assert(json.containsKey(r'beforeBalance'), 'Required key "ImportRow[beforeBalance]" is missing from JSON.');
        assert(json[r'beforeBalance'] != null, 'Required key "ImportRow[beforeBalance]" has a null value in JSON.');
        return true;
      }());

      return ImportRow(
        line: mapValueOfType<int>(json, r'line')!,
        date: mapValueOfType<String>(json, r'date')!,
        description: mapValueOfType<String>(json, r'description')!,
        bankText: mapValueOfType<String>(json, r'bankText')!,
        amount: mapValueOfType<int>(json, r'amount')!,
        status: ImportStatus.fromJson(json[r'status'])!,
        similar: SimilarEntry.fromJson(json[r'similar']),
        suggestion: ImportTarget.fromJson(json[r'suggestion'])!,
        isSure: mapValueOfType<bool>(json, r'isSure')!,
        byRule: mapValueOfType<bool>(json, r'byRule')!,
        payee: mapValueOfType<String>(json, r'payee')!,
        beforeBalance: mapValueOfType<bool>(json, r'beforeBalance')!,
      );
    }
    return null;
  }

  static List<ImportRow> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ImportRow>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ImportRow.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, ImportRow> mapFromJson(dynamic json) {
    final map = <String, ImportRow>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = ImportRow.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of ImportRow-objects as value to a dart map
  static Map<String, List<ImportRow>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<ImportRow>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = ImportRow.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'line',
    'date',
    'description',
    'bankText',
    'amount',
    'status',
    'similar',
    'suggestion',
    'isSure',
    'byRule',
    'payee',
    'beforeBalance',
  };
}
