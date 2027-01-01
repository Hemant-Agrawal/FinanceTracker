//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class OpenedPassword {
  /// Returns a new [OpenedPassword] instance.
  OpenedPassword({
    required this.id,
    required this.password,
  });

  String id;

  String password;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is OpenedPassword && other.id == id && other.password == password;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) + (password.hashCode);

  @override
  String toString() => 'OpenedPassword[id=$id, password=$password]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'password'] = this.password;
    return json;
  }

  /// Returns a new [OpenedPassword] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static OpenedPassword? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "OpenedPassword[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "OpenedPassword[id]" has a null value in JSON.');
        assert(json.containsKey(r'password'), 'Required key "OpenedPassword[password]" is missing from JSON.');
        assert(json[r'password'] != null, 'Required key "OpenedPassword[password]" has a null value in JSON.');
        return true;
      }());

      return OpenedPassword(
        id: mapValueOfType<String>(json, r'id')!,
        password: mapValueOfType<String>(json, r'password')!,
      );
    }
    return null;
  }

  static List<OpenedPassword> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <OpenedPassword>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = OpenedPassword.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, OpenedPassword> mapFromJson(dynamic json) {
    final map = <String, OpenedPassword>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = OpenedPassword.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of OpenedPassword-objects as value to a dart map
  static Map<String, List<OpenedPassword>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<OpenedPassword>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = OpenedPassword.listFromJson(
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
    'password',
  };
}
