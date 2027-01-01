//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class AiConnection {
  /// Returns a new [AiConnection] instance.
  AiConnection({
    required this.id,
    required this.name,
    required this.access,
    this.spaces = const [],
    required this.createdAt,
    required this.lastUsedAt,
  });

  String id;

  String name;

  AiAccess access;

  /// Their names.
  List<String> spaces;

  /// A moment, as an ISO date and time in UTC.
  String createdAt;

  /// A moment, as an ISO date and time in UTC.
  String? lastUsedAt;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AiConnection &&
          other.id == id &&
          other.name == name &&
          other.access == access &&
          _deepEquality.equals(other.spaces, spaces) &&
          other.createdAt == createdAt &&
          other.lastUsedAt == lastUsedAt;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) +
      (name.hashCode) +
      (access.hashCode) +
      (spaces.hashCode) +
      (createdAt.hashCode) +
      (lastUsedAt == null ? 0 : lastUsedAt!.hashCode);

  @override
  String toString() =>
      'AiConnection[id=$id, name=$name, access=$access, spaces=$spaces, createdAt=$createdAt, lastUsedAt=$lastUsedAt]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'name'] = this.name;

    json[r'access'] = this.access;

    json[r'spaces'] = this.spaces;

    json[r'createdAt'] = this.createdAt;
    if (this.lastUsedAt != null) {
      json[r'lastUsedAt'] = this.lastUsedAt;
    } else {
      json[r'lastUsedAt'] = null;
    }
    return json;
  }

  /// Returns a new [AiConnection] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static AiConnection? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "AiConnection[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "AiConnection[id]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "AiConnection[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "AiConnection[name]" has a null value in JSON.');
        assert(json.containsKey(r'access'), 'Required key "AiConnection[access]" is missing from JSON.');
        assert(json[r'access'] != null, 'Required key "AiConnection[access]" has a null value in JSON.');
        assert(json.containsKey(r'spaces'), 'Required key "AiConnection[spaces]" is missing from JSON.');
        assert(json[r'spaces'] != null, 'Required key "AiConnection[spaces]" has a null value in JSON.');
        assert(json.containsKey(r'createdAt'), 'Required key "AiConnection[createdAt]" is missing from JSON.');
        assert(json[r'createdAt'] != null, 'Required key "AiConnection[createdAt]" has a null value in JSON.');
        assert(json.containsKey(r'lastUsedAt'), 'Required key "AiConnection[lastUsedAt]" is missing from JSON.');
        return true;
      }());

      return AiConnection(
        id: mapValueOfType<String>(json, r'id')!,
        name: mapValueOfType<String>(json, r'name')!,
        access: AiAccess.fromJson(json[r'access'])!,
        spaces: json[r'spaces'] is Iterable
            ? (json[r'spaces'] as Iterable).cast<String>().toList(growable: false)
            : const [],
        createdAt: mapValueOfType<String>(json, r'createdAt')!,
        lastUsedAt: mapValueOfType<String>(json, r'lastUsedAt'),
      );
    }
    return null;
  }

  static List<AiConnection> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <AiConnection>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = AiConnection.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, AiConnection> mapFromJson(dynamic json) {
    final map = <String, AiConnection>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = AiConnection.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of AiConnection-objects as value to a dart map
  static Map<String, List<AiConnection>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<AiConnection>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = AiConnection.listFromJson(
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
    'access',
    'spaces',
    'createdAt',
    'lastUsedAt',
  };
}
