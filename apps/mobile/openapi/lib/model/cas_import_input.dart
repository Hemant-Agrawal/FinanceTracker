//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class CasImportInput {
  /// Returns a new [CasImportInput] instance.
  CasImportInput({
    this.accountId,
    this.newAccount,
    this.rows = const [],
    this.indexes = const [],
  });

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? accountId;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  NewPlaceInput? newAccount;

  List<String> rows;

  List<int> indexes;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CasImportInput &&
          other.accountId == accountId &&
          other.newAccount == newAccount &&
          _deepEquality.equals(other.rows, rows) &&
          _deepEquality.equals(other.indexes, indexes);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (accountId == null ? 0 : accountId!.hashCode) +
      (newAccount == null ? 0 : newAccount!.hashCode) +
      (rows.hashCode) +
      (indexes.hashCode);

  @override
  String toString() => 'CasImportInput[accountId=$accountId, newAccount=$newAccount, rows=$rows, indexes=$indexes]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    if (this.accountId != null) {
      json[r'accountId'] = this.accountId;
    }
    if (this.newAccount != null) {
      json[r'newAccount'] = this.newAccount;
    }

    json[r'rows'] = this.rows;

    json[r'indexes'] = this.indexes;
    return json;
  }

  /// Returns a new [CasImportInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static CasImportInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'rows'), 'Required key "CasImportInput[rows]" is missing from JSON.');
        assert(json[r'rows'] != null, 'Required key "CasImportInput[rows]" has a null value in JSON.');
        assert(json.containsKey(r'indexes'), 'Required key "CasImportInput[indexes]" is missing from JSON.');
        assert(json[r'indexes'] != null, 'Required key "CasImportInput[indexes]" has a null value in JSON.');
        return true;
      }());

      return CasImportInput(
        accountId: mapValueOfType<String>(json, r'accountId'),
        newAccount: NewPlaceInput.fromJson(json[r'newAccount']),
        rows: json[r'rows'] is Iterable ? (json[r'rows'] as Iterable).cast<String>().toList(growable: false) : const [],
        indexes: json[r'indexes'] is Iterable
            ? (json[r'indexes'] as Iterable).cast<int>().toList(growable: false)
            : const [],
      );
    }
    return null;
  }

  static List<CasImportInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CasImportInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CasImportInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, CasImportInput> mapFromJson(dynamic json) {
    final map = <String, CasImportInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = CasImportInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of CasImportInput-objects as value to a dart map
  static Map<String, List<CasImportInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<CasImportInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = CasImportInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'rows',
    'indexes',
  };
}
