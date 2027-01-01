//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class Invitation {
  /// Returns a new [Invitation] instance.
  Invitation({
    required this.id,
    required this.spaceName,
    required this.kind,
    required this.role,
    required this.invitedBy,
  });

  String id;

  String spaceName;

  GroupKind kind;

  SpaceRole role;

  String invitedBy;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Invitation &&
          other.id == id &&
          other.spaceName == spaceName &&
          other.kind == kind &&
          other.role == role &&
          other.invitedBy == invitedBy;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) + (spaceName.hashCode) + (kind.hashCode) + (role.hashCode) + (invitedBy.hashCode);

  @override
  String toString() => 'Invitation[id=$id, spaceName=$spaceName, kind=$kind, role=$role, invitedBy=$invitedBy]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'spaceName'] = this.spaceName;

    json[r'kind'] = this.kind;

    json[r'role'] = this.role;

    json[r'invitedBy'] = this.invitedBy;
    return json;
  }

  /// Returns a new [Invitation] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static Invitation? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "Invitation[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "Invitation[id]" has a null value in JSON.');
        assert(json.containsKey(r'spaceName'), 'Required key "Invitation[spaceName]" is missing from JSON.');
        assert(json[r'spaceName'] != null, 'Required key "Invitation[spaceName]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "Invitation[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "Invitation[kind]" has a null value in JSON.');
        assert(json.containsKey(r'role'), 'Required key "Invitation[role]" is missing from JSON.');
        assert(json[r'role'] != null, 'Required key "Invitation[role]" has a null value in JSON.');
        assert(json.containsKey(r'invitedBy'), 'Required key "Invitation[invitedBy]" is missing from JSON.');
        assert(json[r'invitedBy'] != null, 'Required key "Invitation[invitedBy]" has a null value in JSON.');
        return true;
      }());

      return Invitation(
        id: mapValueOfType<String>(json, r'id')!,
        spaceName: mapValueOfType<String>(json, r'spaceName')!,
        kind: GroupKind.fromJson(json[r'kind'])!,
        role: SpaceRole.fromJson(json[r'role'])!,
        invitedBy: mapValueOfType<String>(json, r'invitedBy')!,
      );
    }
    return null;
  }

  static List<Invitation> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Invitation>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Invitation.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, Invitation> mapFromJson(dynamic json) {
    final map = <String, Invitation>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = Invitation.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of Invitation-objects as value to a dart map
  static Map<String, List<Invitation>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<Invitation>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = Invitation.listFromJson(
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
    'spaceName',
    'kind',
    'role',
    'invitedBy',
  };
}
