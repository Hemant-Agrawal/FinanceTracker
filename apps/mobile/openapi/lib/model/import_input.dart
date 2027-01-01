//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ImportInput {
  /// Returns a new [ImportInput] instance.
  ImportInput({
    this.accountId,
    this.newAccount,
    required this.text,
    required this.mapping,
    required this.fileName,
    required this.keepBalance,
    this.choices = const [],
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
  NewStatementAccountInput? newAccount;

  String text;

  StatementMapping mapping;

  String fileName;

  bool keepBalance;

  List<ImportChoiceInput> choices;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ImportInput &&
          other.accountId == accountId &&
          other.newAccount == newAccount &&
          other.text == text &&
          other.mapping == mapping &&
          other.fileName == fileName &&
          other.keepBalance == keepBalance &&
          _deepEquality.equals(other.choices, choices);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (accountId == null ? 0 : accountId!.hashCode) +
      (newAccount == null ? 0 : newAccount!.hashCode) +
      (text.hashCode) +
      (mapping.hashCode) +
      (fileName.hashCode) +
      (keepBalance.hashCode) +
      (choices.hashCode);

  @override
  String toString() =>
      'ImportInput[accountId=$accountId, newAccount=$newAccount, text=$text, mapping=$mapping, fileName=$fileName, keepBalance=$keepBalance, choices=$choices]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    if (this.accountId != null) {
      json[r'accountId'] = this.accountId;
    }
    if (this.newAccount != null) {
      json[r'newAccount'] = this.newAccount;
    }

    json[r'text'] = this.text;

    json[r'mapping'] = this.mapping;

    json[r'fileName'] = this.fileName;

    json[r'keepBalance'] = this.keepBalance;

    json[r'choices'] = this.choices;
    return json;
  }

  /// Returns a new [ImportInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static ImportInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'text'), 'Required key "ImportInput[text]" is missing from JSON.');
        assert(json[r'text'] != null, 'Required key "ImportInput[text]" has a null value in JSON.');
        assert(json.containsKey(r'mapping'), 'Required key "ImportInput[mapping]" is missing from JSON.');
        assert(json[r'mapping'] != null, 'Required key "ImportInput[mapping]" has a null value in JSON.');
        assert(json.containsKey(r'fileName'), 'Required key "ImportInput[fileName]" is missing from JSON.');
        assert(json[r'fileName'] != null, 'Required key "ImportInput[fileName]" has a null value in JSON.');
        assert(json.containsKey(r'keepBalance'), 'Required key "ImportInput[keepBalance]" is missing from JSON.');
        assert(json[r'keepBalance'] != null, 'Required key "ImportInput[keepBalance]" has a null value in JSON.');
        assert(json.containsKey(r'choices'), 'Required key "ImportInput[choices]" is missing from JSON.');
        assert(json[r'choices'] != null, 'Required key "ImportInput[choices]" has a null value in JSON.');
        return true;
      }());

      return ImportInput(
        accountId: mapValueOfType<String>(json, r'accountId'),
        newAccount: NewStatementAccountInput.fromJson(json[r'newAccount']),
        text: mapValueOfType<String>(json, r'text')!,
        mapping: StatementMapping.fromJson(json[r'mapping'])!,
        fileName: mapValueOfType<String>(json, r'fileName')!,
        keepBalance: mapValueOfType<bool>(json, r'keepBalance')!,
        choices: ImportChoiceInput.listFromJson(json[r'choices']),
      );
    }
    return null;
  }

  static List<ImportInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ImportInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ImportInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, ImportInput> mapFromJson(dynamic json) {
    final map = <String, ImportInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = ImportInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of ImportInput-objects as value to a dart map
  static Map<String, List<ImportInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<ImportInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = ImportInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'text',
    'mapping',
    'fileName',
    'keepBalance',
    'choices',
  };
}
