//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class GoalInput {
  /// Returns a new [GoalInput] instance.
  GoalInput({
    required this.name,
    required this.target,
    required this.targetDate,
    this.accountIds = const [],
  });

  String name;

  /// Minimum value: 0
  /// Maximum value: 1000000000000
  int target;

  String? targetDate;

  List<String> accountIds;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is GoalInput &&
          other.name == name &&
          other.target == target &&
          other.targetDate == targetDate &&
          _deepEquality.equals(other.accountIds, accountIds);

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (name.hashCode) + (target.hashCode) + (targetDate == null ? 0 : targetDate!.hashCode) + (accountIds.hashCode);

  @override
  String toString() => 'GoalInput[name=$name, target=$target, targetDate=$targetDate, accountIds=$accountIds]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'name'] = this.name;

    json[r'target'] = this.target;
    if (this.targetDate != null) {
      json[r'targetDate'] = this.targetDate;
    } else {
      json[r'targetDate'] = null;
    }

    json[r'accountIds'] = this.accountIds;
    return json;
  }

  /// Returns a new [GoalInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static GoalInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'name'), 'Required key "GoalInput[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "GoalInput[name]" has a null value in JSON.');
        assert(json.containsKey(r'target'), 'Required key "GoalInput[target]" is missing from JSON.');
        assert(json[r'target'] != null, 'Required key "GoalInput[target]" has a null value in JSON.');
        assert(json.containsKey(r'targetDate'), 'Required key "GoalInput[targetDate]" is missing from JSON.');
        assert(json.containsKey(r'accountIds'), 'Required key "GoalInput[accountIds]" is missing from JSON.');
        assert(json[r'accountIds'] != null, 'Required key "GoalInput[accountIds]" has a null value in JSON.');
        return true;
      }());

      return GoalInput(
        name: mapValueOfType<String>(json, r'name')!,
        target: mapValueOfType<int>(json, r'target')!,
        targetDate: mapValueOfType<String>(json, r'targetDate'),
        accountIds: json[r'accountIds'] is Iterable
            ? (json[r'accountIds'] as Iterable).cast<String>().toList(growable: false)
            : const [],
      );
    }
    return null;
  }

  static List<GoalInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <GoalInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = GoalInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, GoalInput> mapFromJson(dynamic json) {
    final map = <String, GoalInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = GoalInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of GoalInput-objects as value to a dart map
  static Map<String, List<GoalInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<GoalInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = GoalInput.listFromJson(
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
    'target',
    'targetDate',
    'accountIds',
  };
}
