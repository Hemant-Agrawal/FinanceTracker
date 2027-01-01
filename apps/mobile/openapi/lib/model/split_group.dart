//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class SplitGroup {
  /// Returns a new [SplitGroup] instance.
  SplitGroup({
    required this.id,
    required this.name,
    required this.kind,
    required this.role,
    required this.people,
    required this.balance,
  });

  String id;

  String name;

  GroupKind kind;

  SpaceRole role;

  int people;

  /// What others owe. Below zero, what is owed to them.
  int balance;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is SplitGroup &&
          other.id == id &&
          other.name == name &&
          other.kind == kind &&
          other.role == role &&
          other.people == people &&
          other.balance == balance;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) + (name.hashCode) + (kind.hashCode) + (role.hashCode) + (people.hashCode) + (balance.hashCode);

  @override
  String toString() => 'SplitGroup[id=$id, name=$name, kind=$kind, role=$role, people=$people, balance=$balance]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'name'] = this.name;

    json[r'kind'] = this.kind;

    json[r'role'] = this.role;

    json[r'people'] = this.people;

    json[r'balance'] = this.balance;
    return json;
  }

  /// Returns a new [SplitGroup] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static SplitGroup? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "SplitGroup[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "SplitGroup[id]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "SplitGroup[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "SplitGroup[name]" has a null value in JSON.');
        assert(json.containsKey(r'kind'), 'Required key "SplitGroup[kind]" is missing from JSON.');
        assert(json[r'kind'] != null, 'Required key "SplitGroup[kind]" has a null value in JSON.');
        assert(json.containsKey(r'role'), 'Required key "SplitGroup[role]" is missing from JSON.');
        assert(json[r'role'] != null, 'Required key "SplitGroup[role]" has a null value in JSON.');
        assert(json.containsKey(r'people'), 'Required key "SplitGroup[people]" is missing from JSON.');
        assert(json[r'people'] != null, 'Required key "SplitGroup[people]" has a null value in JSON.');
        assert(json.containsKey(r'balance'), 'Required key "SplitGroup[balance]" is missing from JSON.');
        assert(json[r'balance'] != null, 'Required key "SplitGroup[balance]" has a null value in JSON.');
        return true;
      }());

      return SplitGroup(
        id: mapValueOfType<String>(json, r'id')!,
        name: mapValueOfType<String>(json, r'name')!,
        kind: GroupKind.fromJson(json[r'kind'])!,
        role: SpaceRole.fromJson(json[r'role'])!,
        people: mapValueOfType<int>(json, r'people')!,
        balance: mapValueOfType<int>(json, r'balance')!,
      );
    }
    return null;
  }

  static List<SplitGroup> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <SplitGroup>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = SplitGroup.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, SplitGroup> mapFromJson(dynamic json) {
    final map = <String, SplitGroup>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = SplitGroup.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of SplitGroup-objects as value to a dart map
  static Map<String, List<SplitGroup>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<SplitGroup>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = SplitGroup.listFromJson(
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
    'people',
    'balance',
  };
}
