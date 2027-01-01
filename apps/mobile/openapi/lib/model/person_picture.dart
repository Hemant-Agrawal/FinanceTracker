//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class PersonPicture {
  /// Returns a new [PersonPicture] instance.
  PersonPicture({
    required this.userId,
    required this.name,
    required this.version,
  });

  String userId;

  String name;

  /// Changes with the picture.
  String version;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is PersonPicture && other.userId == userId && other.name == name && other.version == version;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (userId.hashCode) + (name.hashCode) + (version.hashCode);

  @override
  String toString() => 'PersonPicture[userId=$userId, name=$name, version=$version]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'userId'] = this.userId;

    json[r'name'] = this.name;

    json[r'version'] = this.version;
    return json;
  }

  /// Returns a new [PersonPicture] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static PersonPicture? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'userId'), 'Required key "PersonPicture[userId]" is missing from JSON.');
        assert(json[r'userId'] != null, 'Required key "PersonPicture[userId]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "PersonPicture[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "PersonPicture[name]" has a null value in JSON.');
        assert(json.containsKey(r'version'), 'Required key "PersonPicture[version]" is missing from JSON.');
        assert(json[r'version'] != null, 'Required key "PersonPicture[version]" has a null value in JSON.');
        return true;
      }());

      return PersonPicture(
        userId: mapValueOfType<String>(json, r'userId')!,
        name: mapValueOfType<String>(json, r'name')!,
        version: mapValueOfType<String>(json, r'version')!,
      );
    }
    return null;
  }

  static List<PersonPicture> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <PersonPicture>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = PersonPicture.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, PersonPicture> mapFromJson(dynamic json) {
    final map = <String, PersonPicture>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = PersonPicture.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of PersonPicture-objects as value to a dart map
  static Map<String, List<PersonPicture>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<PersonPicture>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = PersonPicture.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'userId',
    'name',
    'version',
  };
}
