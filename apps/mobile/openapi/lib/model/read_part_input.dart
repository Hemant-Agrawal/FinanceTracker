//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ReadPartInput {
  /// Returns a new [ReadPartInput] instance.
  ReadPartInput({
    this.accountId,
    this.newAccount,
    this.text,
    this.picture,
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

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? text;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? picture;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReadPartInput &&
          other.accountId == accountId &&
          other.newAccount == newAccount &&
          other.text == text &&
          other.picture == picture;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (accountId == null ? 0 : accountId!.hashCode) +
      (newAccount == null ? 0 : newAccount!.hashCode) +
      (text == null ? 0 : text!.hashCode) +
      (picture == null ? 0 : picture!.hashCode);

  @override
  String toString() => 'ReadPartInput[accountId=$accountId, newAccount=$newAccount, text=$text, picture=$picture]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    if (this.accountId != null) {
      json[r'accountId'] = this.accountId;
    }
    if (this.newAccount != null) {
      json[r'newAccount'] = this.newAccount;
    }
    if (this.text != null) {
      json[r'text'] = this.text;
    }
    if (this.picture != null) {
      json[r'picture'] = this.picture;
    }
    return json;
  }

  /// Returns a new [ReadPartInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static ReadPartInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        return true;
      }());

      return ReadPartInput(
        accountId: mapValueOfType<String>(json, r'accountId'),
        newAccount: NewStatementAccountInput.fromJson(json[r'newAccount']),
        text: mapValueOfType<String>(json, r'text'),
        picture: mapValueOfType<String>(json, r'picture'),
      );
    }
    return null;
  }

  static List<ReadPartInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ReadPartInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ReadPartInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, ReadPartInput> mapFromJson(dynamic json) {
    final map = <String, ReadPartInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = ReadPartInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of ReadPartInput-objects as value to a dart map
  static Map<String, List<ReadPartInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<ReadPartInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = ReadPartInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{};
}
