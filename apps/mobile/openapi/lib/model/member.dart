//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class Member {
  /// Returns a new [Member] instance.
  Member({
    required this.userId,
    required this.name,
    required this.email,
    required this.role,
  });

  String userId;

  String name;

  String email;

  SpaceRole role;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Member && other.userId == userId && other.name == name && other.email == email && other.role == role;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (userId.hashCode) + (name.hashCode) + (email.hashCode) + (role.hashCode);

  @override
  String toString() => 'Member[userId=$userId, name=$name, email=$email, role=$role]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'userId'] = this.userId;

    json[r'name'] = this.name;

    json[r'email'] = this.email;

    json[r'role'] = this.role;
    return json;
  }

  /// Returns a new [Member] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static Member? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'userId'), 'Required key "Member[userId]" is missing from JSON.');
        assert(json[r'userId'] != null, 'Required key "Member[userId]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "Member[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "Member[name]" has a null value in JSON.');
        assert(json.containsKey(r'email'), 'Required key "Member[email]" is missing from JSON.');
        assert(json[r'email'] != null, 'Required key "Member[email]" has a null value in JSON.');
        assert(json.containsKey(r'role'), 'Required key "Member[role]" is missing from JSON.');
        assert(json[r'role'] != null, 'Required key "Member[role]" has a null value in JSON.');
        return true;
      }());

      return Member(
        userId: mapValueOfType<String>(json, r'userId')!,
        name: mapValueOfType<String>(json, r'name')!,
        email: mapValueOfType<String>(json, r'email')!,
        role: SpaceRole.fromJson(json[r'role'])!,
      );
    }
    return null;
  }

  static List<Member> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Member>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Member.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, Member> mapFromJson(dynamic json) {
    final map = <String, Member>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = Member.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of Member-objects as value to a dart map
  static Map<String, List<Member>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<Member>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = Member.listFromJson(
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
    'email',
    'role',
  };
}
