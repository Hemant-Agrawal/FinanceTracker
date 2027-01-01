//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class Space {
  /// Returns a new [Space] instance.
  Space({
    required this.id,
    required this.name,
    required this.kind,
    required this.role,
  });

  String id;

  String name;

  SpaceKind kind;

  SpaceRole role;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Space && other.id == id && other.name == name && other.kind == kind && other.role == role;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) + (name.hashCode) + (kind.hashCode) + (role.hashCode);

  @override
  String toString() => 'Space[id=$id, name=$name, kind=$kind, role=$role]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'name'] = this.name;

    json[r'kind'] = this.kind;

    json[r'role'] = this.role;
    return json;
  }

  /// Returns a new [Space] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static Space? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "Space[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "Space[id]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "Space[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "Space[name]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "Space[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "Space[kind]" has a null value in JSON.');
        assert(json.containsKey(r'role'), 'Required key "Space[role]" is missing from JSON.');
        assert(json[r'role'] != null, 'Required key "Space[role]" has a null value in JSON.');
        return true;
      }());

      return Space(
        id: mapValueOfType<String>(json, r'id')!,
        name: mapValueOfType<String>(json, r'name')!,
        kind: SpaceKind.fromJson(json[r'kind'])!,
        role: SpaceRole.fromJson(json[r'role'])!,
      );
    }
    return null;
  }

  static List<Space> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Space>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Space.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, Space> mapFromJson(dynamic json) {
    final map = <String, Space>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = Space.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of Space-objects as value to a dart map
  static Map<String, List<Space>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<Space>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = Space.listFromJson(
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
    'name',
    'kind',
    'role',
  };
}
