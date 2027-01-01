//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class FilePasswordInput {
  /// Returns a new [FilePasswordInput] instance.
  FilePasswordInput({
    required this.label,
    required this.password,
    required this.hint,
  });

  String label;

  String? password;

  String? hint;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is FilePasswordInput && other.label == label && other.password == password && other.hint == hint;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (label.hashCode) + (password == null ? 0 : password!.hashCode) + (hint == null ? 0 : hint!.hashCode);

  @override
  String toString() => 'FilePasswordInput[label=$label, password=$password, hint=$hint]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'label'] = this.label;
    if (this.password != null) {
      json[r'password'] = this.password;
    } else {
      json[r'password'] = null;
    }
    if (this.hint != null) {
      json[r'hint'] = this.hint;
    } else {
      json[r'hint'] = null;
    }
    return json;
  }

  /// Returns a new [FilePasswordInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static FilePasswordInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'label'), 'Required key "FilePasswordInput[label]" is missing from JSON.');
        assert(json[r'label'] != null, 'Required key "FilePasswordInput[label]" has a null value in JSON.');
        assert(json.containsKey(r'password'), 'Required key "FilePasswordInput[password]" is missing from JSON.');
        assert(json.containsKey(r'hint'), 'Required key "FilePasswordInput[hint]" is missing from JSON.');
        return true;
      }());

      return FilePasswordInput(
        label: mapValueOfType<String>(json, r'label')!,
        password: mapValueOfType<String>(json, r'password'),
        hint: mapValueOfType<String>(json, r'hint'),
      );
    }
    return null;
  }

  static List<FilePasswordInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <FilePasswordInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = FilePasswordInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, FilePasswordInput> mapFromJson(dynamic json) {
    final map = <String, FilePasswordInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = FilePasswordInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of FilePasswordInput-objects as value to a dart map
  static Map<String, List<FilePasswordInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<FilePasswordInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = FilePasswordInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'label',
    'password',
    'hint',
  };
}
