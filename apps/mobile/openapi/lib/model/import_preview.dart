//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ImportPreview {
  /// Returns a new [ImportPreview] instance.
  ImportPreview({
    this.columns = const [],
    required this.mapping,
    required this.leftOut,
    this.rows = const [],
    required this.balanceDate,
    required this.currency,
    required this.check,
  });

  List<String> columns;

  StatementMapping mapping;

  /// Lines that have no date or amount.
  int leftOut;

  List<ImportRow> rows;

  /// The day the balance of the account was entered.
  String balanceDate;

  ImportCurrency currency;

  ImportCheck? check;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ImportPreview &&
          _deepEquality.equals(other.columns, columns) &&
          other.mapping == mapping &&
          other.leftOut == leftOut &&
          _deepEquality.equals(other.rows, rows) &&
          other.balanceDate == balanceDate &&
          other.currency == currency &&
          other.check == check;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (columns.hashCode) +
      (mapping.hashCode) +
      (leftOut.hashCode) +
      (rows.hashCode) +
      (balanceDate.hashCode) +
      (currency.hashCode) +
      (check == null ? 0 : check!.hashCode);

  @override
  String toString() =>
      'ImportPreview[columns=$columns, mapping=$mapping, leftOut=$leftOut, rows=$rows, balanceDate=$balanceDate, currency=$currency, check=$check]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'columns'] = this.columns;

    json[r'mapping'] = this.mapping;

    json[r'leftOut'] = this.leftOut;

    json[r'rows'] = this.rows;

    json[r'balanceDate'] = this.balanceDate;

    json[r'currency'] = this.currency;
    if (this.check != null) {
      json[r'check'] = this.check;
    } else {
      json[r'check'] = null;
    }
    return json;
  }

  /// Returns a new [ImportPreview] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static ImportPreview? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'columns'), 'Required key "ImportPreview[columns]" is missing from JSON.');
        assert(json[r'columns'] != null, 'Required key "ImportPreview[columns]" has a null value in JSON.');
        assert(json.containsKey(r'mapping'), 'Required key "ImportPreview[mapping]" is missing from JSON.');
        assert(json[r'mapping'] != null, 'Required key "ImportPreview[mapping]" has a null value in JSON.');
        assert(json.containsKey(r'leftOut'), 'Required key "ImportPreview[leftOut]" is missing from JSON.');
        assert(json[r'leftOut'] != null, 'Required key "ImportPreview[leftOut]" has a null value in JSON.');
        assert(json.containsKey(r'rows'), 'Required key "ImportPreview[rows]" is missing from JSON.');
        assert(json[r'rows'] != null, 'Required key "ImportPreview[rows]" has a null value in JSON.');
        assert(json.containsKey(r'balanceDate'), 'Required key "ImportPreview[balanceDate]" is missing from JSON.');
        assert(json[r'balanceDate'] != null, 'Required key "ImportPreview[balanceDate]" has a null value in JSON.');
        assert(json.containsKey(r'currency'), 'Required key "ImportPreview[currency]" is missing from JSON.');
        assert(json[r'currency'] != null, 'Required key "ImportPreview[currency]" has a null value in JSON.');
        assert(json.containsKey(r'check'), 'Required key "ImportPreview[check]" is missing from JSON.');
        return true;
      }());

      return ImportPreview(
        columns: json[r'columns'] is Iterable
            ? (json[r'columns'] as Iterable).cast<String>().toList(growable: false)
            : const [],
        mapping: StatementMapping.fromJson(json[r'mapping'])!,
        leftOut: mapValueOfType<int>(json, r'leftOut')!,
        rows: ImportRow.listFromJson(json[r'rows']),
        balanceDate: mapValueOfType<String>(json, r'balanceDate')!,
        currency: ImportCurrency.fromJson(json[r'currency'])!,
        check: ImportCheck.fromJson(json[r'check']),
      );
    }
    return null;
  }

  static List<ImportPreview> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ImportPreview>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ImportPreview.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, ImportPreview> mapFromJson(dynamic json) {
    final map = <String, ImportPreview>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = ImportPreview.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of ImportPreview-objects as value to a dart map
  static Map<String, List<ImportPreview>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<ImportPreview>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = ImportPreview.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'columns',
    'mapping',
    'leftOut',
    'rows',
    'balanceDate',
    'currency',
    'check',
  };
}
