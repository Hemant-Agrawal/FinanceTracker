//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class AiConnectionInput {
  /// Returns a new [AiConnectionInput] instance.
  AiConnectionInput({
    required this.name,
    required this.access,
    this.spaceIds = const [],
  });

  String name;

  AiAccess access;

  List<String> spaceIds;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AiConnectionInput &&
          other.name == name &&
          other.access == access &&
          _deepEquality.equals(other.spaceIds, spaceIds);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (name.hashCode) + (access.hashCode) + (spaceIds.hashCode);

  @override
  String toString() => 'AiConnectionInput[name=$name, access=$access, spaceIds=$spaceIds]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'name'] = this.name;

    json[r'access'] = this.access;

    json[r'spaceIds'] = this.spaceIds;
    return json;
  }

  /// Returns a new [AiConnectionInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static AiConnectionInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'name'), 'Required key "AiConnectionInput[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "AiConnectionInput[name]" has a null value in JSON.');
        assert(json.containsKey(r'access'), 'Required key "AiConnectionInput[access]" is missing from JSON.');
        assert(json[r'access'] != null, 'Required key "AiConnectionInput[access]" has a null value in JSON.');
        assert(json.containsKey(r'spaceIds'), 'Required key "AiConnectionInput[spaceIds]" is missing from JSON.');
        assert(json[r'spaceIds'] != null, 'Required key "AiConnectionInput[spaceIds]" has a null value in JSON.');
        return true;
      }());

      return AiConnectionInput(
        name: mapValueOfType<String>(json, r'name')!,
        access: AiAccess.fromJson(json[r'access'])!,
        spaceIds: json[r'spaceIds'] is Iterable
            ? (json[r'spaceIds'] as Iterable).cast<String>().toList(growable: false)
            : const [],
      );
    }
    return null;
  }

  static List<AiConnectionInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <AiConnectionInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = AiConnectionInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, AiConnectionInput> mapFromJson(dynamic json) {
    final map = <String, AiConnectionInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = AiConnectionInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of AiConnectionInput-objects as value to a dart map
  static Map<String, List<AiConnectionInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<AiConnectionInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = AiConnectionInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'name',
    'access',
    'spaceIds',
  };
}
