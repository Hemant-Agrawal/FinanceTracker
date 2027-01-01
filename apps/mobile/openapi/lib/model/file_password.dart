//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class FilePassword {
  /// Returns a new [FilePassword] instance.
  FilePassword({
    required this.id,
    required this.label,
    required this.hint,
    required this.hasPassword,
    required this.savedAt,
  });

  String id;

  String label;

  String? hint;

  bool hasPassword;

  /// A moment, as an ISO date and time in UTC.
  String savedAt;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is FilePassword &&
          other.id == id &&
          other.label == label &&
          other.hint == hint &&
          other.hasPassword == hasPassword &&
          other.savedAt == savedAt;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) +
      (label.hashCode) +
      (hint == null ? 0 : hint!.hashCode) +
      (hasPassword.hashCode) +
      (savedAt.hashCode);

  @override
  String toString() => 'FilePassword[id=$id, label=$label, hint=$hint, hasPassword=$hasPassword, savedAt=$savedAt]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'label'] = this.label;
    if (this.hint != null) {
      json[r'hint'] = this.hint;
    } else {
      json[r'hint'] = null;
    }

    json[r'hasPassword'] = this.hasPassword;

    json[r'savedAt'] = this.savedAt;
    return json;
  }

  /// Returns a new [FilePassword] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static FilePassword? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "FilePassword[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "FilePassword[id]" has a null value in JSON.');
        assert(json.containsKey(r'label'), 'Required key "FilePassword[label]" is missing from JSON.');
        assert(json[r'label'] != null, 'Required key "FilePassword[label]" has a null value in JSON.');
        assert(json.containsKey(r'hint'), 'Required key "FilePassword[hint]" is missing from JSON.');
        assert(json.containsKey(r'hasPassword'), 'Required key "FilePassword[hasPassword]" is missing from JSON.');
        assert(json[r'hasPassword'] != null, 'Required key "FilePassword[hasPassword]" has a null value in JSON.');
        assert(json.containsKey(r'savedAt'), 'Required key "FilePassword[savedAt]" is missing from JSON.');
        assert(json[r'savedAt'] != null, 'Required key "FilePassword[savedAt]" has a null value in JSON.');
        return true;
      }());

      return FilePassword(
        id: mapValueOfType<String>(json, r'id')!,
        label: mapValueOfType<String>(json, r'label')!,
        hint: mapValueOfType<String>(json, r'hint'),
        hasPassword: mapValueOfType<bool>(json, r'hasPassword')!,
        savedAt: mapValueOfType<String>(json, r'savedAt')!,
      );
    }
    return null;
  }

  static List<FilePassword> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <FilePassword>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = FilePassword.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, FilePassword> mapFromJson(dynamic json) {
    final map = <String, FilePassword>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = FilePassword.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of FilePassword-objects as value to a dart map
  static Map<String, List<FilePassword>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<FilePassword>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = FilePassword.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'id',
    'label',
    'hint',
    'hasPassword',
    'savedAt',
  };
}
