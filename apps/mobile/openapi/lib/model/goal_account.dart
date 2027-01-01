//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class GoalAccount {
  /// Returns a new [GoalAccount] instance.
  GoalAccount({
    required this.id,
    required this.name,
    required this.balance,
  });

  String id;

  String name;

  /// Whole paise, so 12550 is ₹125.50.
  int balance;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is GoalAccount && other.id == id && other.name == name && other.balance == balance;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (id.hashCode) + (name.hashCode) + (balance.hashCode);

  @override
  String toString() => 'GoalAccount[id=$id, name=$name, balance=$balance]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'id'] = this.id;

    json[r'name'] = this.name;

    json[r'balance'] = this.balance;
    return json;
  }

  /// Returns a new [GoalAccount] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static GoalAccount? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "GoalAccount[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "GoalAccount[id]" has a null value in JSON.');
        assert(json.containsKey(r'name'), 'Required key "GoalAccount[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "GoalAccount[name]" has a null value in JSON.');
        assert(json.containsKey(r'balance'), 'Required key "GoalAccount[balance]" is missing from JSON.');
        assert(json[r'balance'] != null, 'Required key "GoalAccount[balance]" has a null value in JSON.');
        return true;
      }());

      return GoalAccount(
        id: mapValueOfType<String>(json, r'id')!,
        name: mapValueOfType<String>(json, r'name')!,
        balance: mapValueOfType<int>(json, r'balance')!,
      );
    }
    return null;
  }

  static List<GoalAccount> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <GoalAccount>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = GoalAccount.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, GoalAccount> mapFromJson(dynamic json) {
    final map = <String, GoalAccount>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = GoalAccount.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of GoalAccount-objects as value to a dart map
  static Map<String, List<GoalAccount>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<GoalAccount>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = GoalAccount.listFromJson(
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
    'balance',
  };
}
