//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class NewGoalInput {
  /// Returns a new [NewGoalInput] instance.
  NewGoalInput({
    required this.name,
    required this.target,
    required this.targetDate,
    this.accountIds = const [],
    required this.spaceId,
  });

  String name;

  /// Minimum value: 0
  /// Maximum value: 1000000000000
  int target;

  String? targetDate;

  List<String> accountIds;

  String spaceId;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is NewGoalInput &&
          other.name == name &&
          other.target == target &&
          other.targetDate == targetDate &&
          _deepEquality.equals(other.accountIds, accountIds) &&
          other.spaceId == spaceId;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (name.hashCode) +
      (target.hashCode) +
      (targetDate == null ? 0 : targetDate!.hashCode) +
      (accountIds.hashCode) +
      (spaceId.hashCode);

  @override
  String toString() =>
      'NewGoalInput[name=$name, target=$target, targetDate=$targetDate, accountIds=$accountIds, spaceId=$spaceId]';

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

    json[r'spaceId'] = this.spaceId;
    return json;
  }

  /// Returns a new [NewGoalInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static NewGoalInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'name'), 'Required key "NewGoalInput[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "NewGoalInput[name]" has a null value in JSON.');
        assert(json.containsKey(r'target'), 'Required key "NewGoalInput[target]" is missing from JSON.');
        assert(json[r'target'] != null, 'Required key "NewGoalInput[target]" has a null value in JSON.');
        assert(json.containsKey(r'targetDate'), 'Required key "NewGoalInput[targetDate]" is missing from JSON.');
        assert(json.containsKey(r'accountIds'), 'Required key "NewGoalInput[accountIds]" is missing from JSON.');
        assert(json[r'accountIds'] != null, 'Required key "NewGoalInput[accountIds]" has a null value in JSON.');
        assert(json.containsKey(r'spaceId'), 'Required key "NewGoalInput[spaceId]" is missing from JSON.');
        assert(json[r'spaceId'] != null, 'Required key "NewGoalInput[spaceId]" has a null value in JSON.');
        return true;
      }());

      return NewGoalInput(
        name: mapValueOfType<String>(json, r'name')!,
        target: mapValueOfType<int>(json, r'target')!,
        targetDate: mapValueOfType<String>(json, r'targetDate'),
        accountIds: json[r'accountIds'] is Iterable
            ? (json[r'accountIds'] as Iterable).cast<String>().toList(growable: false)
            : const [],
        spaceId: mapValueOfType<String>(json, r'spaceId')!,
      );
    }
    return null;
  }

  static List<NewGoalInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <NewGoalInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = NewGoalInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, NewGoalInput> mapFromJson(dynamic json) {
    final map = <String, NewGoalInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = NewGoalInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of NewGoalInput-objects as value to a dart map
  static Map<String, List<NewGoalInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<NewGoalInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = NewGoalInput.listFromJson(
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
    'spaceId',
  };
}
