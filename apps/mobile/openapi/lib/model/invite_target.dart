//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class InviteTarget {
  /// Returns a new [InviteTarget] instance.
  InviteTarget({
    required this.spaceId,
    required this.role,
    this.personId,
  });

  String spaceId;

  SpaceRole role;

  ///
  /// Please note: This property should have been non-nullable! Since the specification file
  /// does not include a default value (using the "default:" property), however, the generated
  /// source code must fall back to having a nullable type.
  /// Consider adding a "default:" property in the specification file to hide this note.
  ///
  String? personId;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is InviteTarget && other.spaceId == spaceId && other.role == role && other.personId == personId;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (spaceId.hashCode) + (role.hashCode) + (personId == null ? 0 : personId!.hashCode);

  @override
  String toString() => 'InviteTarget[spaceId=$spaceId, role=$role, personId=$personId]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'spaceId'] = this.spaceId;

    json[r'role'] = this.role;
    if (this.personId != null) {
      json[r'personId'] = this.personId;
    }
    return json;
  }

  /// Returns a new [InviteTarget] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static InviteTarget? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'spaceId'), 'Required key "InviteTarget[spaceId]" is missing from JSON.');
        assert(json[r'spaceId'] != null, 'Required key "InviteTarget[spaceId]" has a null value in JSON.');
        assert(json.containsKey(r'role'), 'Required key "InviteTarget[role]" is missing from JSON.');
        assert(json[r'role'] != null, 'Required key "InviteTarget[role]" has a null value in JSON.');
        return true;
      }());

      return InviteTarget(
        spaceId: mapValueOfType<String>(json, r'spaceId')!,
        role: SpaceRole.fromJson(json[r'role'])!,
        personId: mapValueOfType<String>(json, r'personId'),
      );
    }
    return null;
  }

  static List<InviteTarget> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <InviteTarget>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = InviteTarget.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, InviteTarget> mapFromJson(dynamic json) {
    final map = <String, InviteTarget>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = InviteTarget.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of InviteTarget-objects as value to a dart map
  static Map<String, List<InviteTarget>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<InviteTarget>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = InviteTarget.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'spaceId',
    'role',
  };
}
