//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ImportChoiceInput {
  /// Returns a new [ImportChoiceInput] instance.
  ImportChoiceInput({
    required this.line,
    required this.action,
    this.target,
    this.transactionId,
    this.unsure,
  });

  /// Minimum value: 1
  int line;

  ImportAction action;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  ImportTargetInput? target;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? transactionId;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  bool? unsure;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ImportChoiceInput &&
          other.line == line &&
          other.action == action &&
          other.target == target &&
          other.transactionId == transactionId &&
          other.unsure == unsure;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (line.hashCode) +
      (action.hashCode) +
      (target == null ? 0 : target!.hashCode) +
      (transactionId == null ? 0 : transactionId!.hashCode) +
      (unsure == null ? 0 : unsure!.hashCode);

  @override
  String toString() =>
      'ImportChoiceInput[line=$line, action=$action, target=$target, transactionId=$transactionId, unsure=$unsure]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'line'] = this.line;

    json[r'action'] = this.action;
    if (this.target != null) {
      json[r'target'] = this.target;
    }
    if (this.transactionId != null) {
      json[r'transactionId'] = this.transactionId;
    }
    if (this.unsure != null) {
      json[r'unsure'] = this.unsure;
    }
    return json;
  }

  /// Returns a new [ImportChoiceInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static ImportChoiceInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'line'), 'Required key "ImportChoiceInput[line]" is missing from JSON.');
        assert(json[r'line'] != null, 'Required key "ImportChoiceInput[line]" has a null value in JSON.');
        assert(json.containsKey(r'action'), 'Required key "ImportChoiceInput[action]" is missing from JSON.');
        assert(json[r'action'] != null, 'Required key "ImportChoiceInput[action]" has a null value in JSON.');
        return true;
      }());

      return ImportChoiceInput(
        line: mapValueOfType<int>(json, r'line')!,
        action: ImportAction.fromJson(json[r'action'])!,
        target: ImportTargetInput.fromJson(json[r'target']),
        transactionId: mapValueOfType<String>(json, r'transactionId'),
        unsure: mapValueOfType<bool>(json, r'unsure'),
      );
    }
    return null;
  }

  static List<ImportChoiceInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ImportChoiceInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ImportChoiceInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, ImportChoiceInput> mapFromJson(dynamic json) {
    final map = <String, ImportChoiceInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = ImportChoiceInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of ImportChoiceInput-objects as value to a dart map
  static Map<String, List<ImportChoiceInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<ImportChoiceInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = ImportChoiceInput.listFromJson(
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
    'action',
  };
}
