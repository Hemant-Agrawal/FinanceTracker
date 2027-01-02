//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class PreviewInput {
  /// Returns a new [PreviewInput] instance.
  PreviewInput({
    this.accountId,
    this.newAccount,
    required this.text,
    this.mapping,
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

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  StatementMapping? mapping;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is PreviewInput &&
          other.accountId == accountId &&
          other.newAccount == newAccount &&
          other.text == text &&
          other.mapping == mapping;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (accountId == null ? 0 : accountId!.hashCode) +
      (newAccount == null ? 0 : newAccount!.hashCode) +
      (text.hashCode) +
      (mapping == null ? 0 : mapping!.hashCode);

  @override
  String toString() => 'PreviewInput[accountId=$accountId, newAccount=$newAccount, text=$text, mapping=$mapping]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    if (this.accountId != null) {
      json[r'accountId'] = this.accountId;
    }
    if (this.newAccount != null) {
      json[r'newAccount'] = this.newAccount;
    }

    json[r'text'] = this.text;
    if (this.mapping != null) {
      json[r'mapping'] = this.mapping;
    }
    return json;
  }

  /// Returns a new [PreviewInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static PreviewInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'text'), 'Required key "PreviewInput[text]" is missing from JSON.');
        assert(json[r'text'] != null, 'Required key "PreviewInput[text]" has a null value in JSON.');
        return true;
      }());

      return PreviewInput(
        accountId: mapValueOfType<String>(json, r'accountId'),
        newAccount: NewStatementAccountInput.fromJson(json[r'newAccount']),
        text: mapValueOfType<String>(json, r'text')!,
        mapping: StatementMapping.fromJson(json[r'mapping']),
      );
    }
    return null;
  }

  static List<PreviewInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <PreviewInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = PreviewInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, PreviewInput> mapFromJson(dynamic json) {
    final map = <String, PreviewInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = PreviewInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of PreviewInput-objects as value to a dart map
  static Map<String, List<PreviewInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<PreviewInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = PreviewInput.listFromJson(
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
  };
}
