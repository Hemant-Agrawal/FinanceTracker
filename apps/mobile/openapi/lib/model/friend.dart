//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class Friend {
  /// Returns a new [Friend] instance.
  Friend({
    required this.key,
    required this.name,
    required this.userId,
    required this.balance,
    this.groups = const [],
  });

  /// Names the friend in other requests.
  String key;

  String name;

  /// Empty for someone without a login.
  String? userId;

  /// What they owe. Below zero, what is owed to them.
  int balance;

  List<FriendGroup> groups;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Friend &&
          other.key == key &&
          other.name == name &&
          other.userId == userId &&
          other.balance == balance &&
          _deepEquality.equals(other.groups, groups);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (key.hashCode) +
      (name.hashCode) +
      (userId == null ? 0 : userId!.hashCode) +
      (balance.hashCode) +
      (groups.hashCode);

  @override
  String toString() => 'Friend[key=$key, name=$name, userId=$userId, balance=$balance, groups=$groups]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'key'] = this.key;

    json[r'name'] = this.name;
    if (this.userId != null) {
      json[r'userId'] = this.userId;
    } else {
      json[r'userId'] = null;
    }

    json[r'balance'] = this.balance;

    json[r'groups'] = this.groups;
    return json;
  }

  /// Returns a new [Friend] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static Friend? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'key'), 'Required key "Friend[key]" is missing from JSON.');
        assert(json[r'key'] != null, 'Required key "Friend[key]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "Friend[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "Friend[name]" has a null value in JSON.');
        assert(json.containsKey(r'userId'), 'Required key "Friend[userId]" is missing from JSON.');
        assert(json.containsKey(r'balance'), 'Required key "Friend[balance]" is missing from JSON.');
        assert(json[r'balance'] != null, 'Required key "Friend[balance]" has a null value in JSON.');
        assert(json.containsKey(r'groups'), 'Required key "Friend[groups]" is missing from JSON.');
        assert(json[r'groups'] != null, 'Required key "Friend[groups]" has a null value in JSON.');
        return true;
      }());

      return Friend(
        key: mapValueOfType<String>(json, r'key')!,
        name: mapValueOfType<String>(json, r'name')!,
        userId: mapValueOfType<String>(json, r'userId'),
        balance: mapValueOfType<int>(json, r'balance')!,
        groups: FriendGroup.listFromJson(json[r'groups']),
      );
    }
    return null;
  }

  static List<Friend> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <Friend>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = Friend.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, Friend> mapFromJson(dynamic json) {
    final map = <String, Friend>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = Friend.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of Friend-objects as value to a dart map
  static Map<String, List<Friend>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<Friend>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = Friend.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'key',
    'name',
    'userId',
    'balance',
    'groups',
  };
}
