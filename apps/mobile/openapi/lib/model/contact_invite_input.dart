//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class ContactInviteInput {
  /// Returns a new [ContactInviteInput] instance.
  ContactInviteInput({
    required this.spaceId,
    required this.role,
    this.personId,
    required this.userId,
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

  String userId;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ContactInviteInput &&
          other.spaceId == spaceId &&
          other.role == role &&
          other.personId == personId &&
          other.userId == userId;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (spaceId.hashCode) + (role.hashCode) + (personId == null ? 0 : personId!.hashCode) + (userId.hashCode);

  @override
  String toString() => 'ContactInviteInput[spaceId=$spaceId, role=$role, personId=$personId, userId=$userId]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'spaceId'] = this.spaceId;

    json[r'role'] = this.role;
    if (this.personId != null) {
      json[r'personId'] = this.personId;
    }

    json[r'userId'] = this.userId;
    return json;
  }

  /// Returns a new [ContactInviteInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static ContactInviteInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'spaceId'), 'Required key "ContactInviteInput[spaceId]" is missing from JSON.');
        assert(json[r'spaceId'] != null, 'Required key "ContactInviteInput[spaceId]" has a null value in JSON.');
        assert(json.containsKey(r'role'), 'Required key "ContactInviteInput[role]" is missing from JSON.');
        assert(json[r'role'] != null, 'Required key "ContactInviteInput[role]" has a null value in JSON.');
        assert(json.containsKey(r'userId'), 'Required key "ContactInviteInput[userId]" is missing from JSON.');
        assert(json[r'userId'] != null, 'Required key "ContactInviteInput[userId]" has a null value in JSON.');
        return true;
      }());

      return ContactInviteInput(
        spaceId: mapValueOfType<String>(json, r'spaceId')!,
        role: SpaceRole.fromJson(json[r'role'])!,
        personId: mapValueOfType<String>(json, r'personId'),
        userId: mapValueOfType<String>(json, r'userId')!,
      );
    }
    return null;
  }

  static List<ContactInviteInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <ContactInviteInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = ContactInviteInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, ContactInviteInput> mapFromJson(dynamic json) {
    final map = <String, ContactInviteInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = ContactInviteInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of ContactInviteInput-objects as value to a dart map
  static Map<String, List<ContactInviteInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<ContactInviteInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = ContactInviteInput.listFromJson(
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
    'userId',
  };
}
