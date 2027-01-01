//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class PasskeyRemoval {
  /// Returns a new [PasskeyRemoval] instance.
  PasskeyRemoval({
    required this.id,
    required this.password,
  });

  String id;

  String password;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is PasskeyRemoval && other.id == id && other.password == password;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) + (password.hashCode);

  @override
  String toString() => 'PasskeyRemoval[id=$id, password=$password]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'password'] = this.password;
    return json;
  }

  /// Returns a new [PasskeyRemoval] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static PasskeyRemoval? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "PasskeyRemoval[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "PasskeyRemoval[id]" has a null value in JSON.');
        assert(json.containsKey(r'password'), 'Required key "PasskeyRemoval[password]" is missing from JSON.');
        assert(json[r'password'] != null, 'Required key "PasskeyRemoval[password]" has a null value in JSON.');
        return true;
      }());

      return PasskeyRemoval(
        id: mapValueOfType<String>(json, r'id')!,
        password: mapValueOfType<String>(json, r'password')!,
      );
    }
    return null;
  }

  static List<PasskeyRemoval> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <PasskeyRemoval>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = PasskeyRemoval.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, PasskeyRemoval> mapFromJson(dynamic json) {
    final map = <String, PasskeyRemoval>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = PasskeyRemoval.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of PasskeyRemoval-objects as value to a dart map
  static Map<String, List<PasskeyRemoval>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<PasskeyRemoval>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = PasskeyRemoval.listFromJson(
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
