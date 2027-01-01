//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class CloseStatementInput {
  /// Returns a new [CloseStatementInput] instance.
  CloseStatementInput({
    required this.imported,
  });

  bool imported;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is CloseStatementInput && other.imported == imported;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (imported.hashCode);

  @override
  String toString() => 'CloseStatementInput[imported=$imported]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'imported'] = this.imported;
    return json;
  }

  /// Returns a new [CloseStatementInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static CloseStatementInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'imported'), 'Required key "CloseStatementInput[imported]" is missing from JSON.');
        assert(json[r'imported'] != null, 'Required key "CloseStatementInput[imported]" has a null value in JSON.');
        return true;
      }());

      return CloseStatementInput(
        imported: mapValueOfType<bool>(json, r'imported')!,
      );
    }
    return null;
  }

  static List<CloseStatementInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CloseStatementInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CloseStatementInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, CloseStatementInput> mapFromJson(dynamic json) {
    final map = <String, CloseStatementInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = CloseStatementInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of CloseStatementInput-objects as value to a dart map
  static Map<String, List<CloseStatementInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<CloseStatementInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = CloseStatementInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'imported',
  };
}
