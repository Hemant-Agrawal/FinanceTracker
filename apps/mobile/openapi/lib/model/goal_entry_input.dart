//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class GoalEntryInput {
  /// Returns a new [GoalEntryInput] instance.
  GoalEntryInput({
    required this.date,
    required this.person,
    required this.amount,
  });

  String date;

  String person;

  /// Minimum value: -1000000000000
  /// Maximum value: 1000000000000
  int amount;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is GoalEntryInput && other.date == date && other.person == person && other.amount == amount;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (date.hashCode) + (person.hashCode) + (amount.hashCode);

  @override
  String toString() => 'GoalEntryInput[date=$date, person=$person, amount=$amount]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'date'] = this.date;

    json[r'person'] = this.person;

    json[r'amount'] = this.amount;
    return json;
  }

  /// Returns a new [GoalEntryInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static GoalEntryInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'date'), 'Required key "GoalEntryInput[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "GoalEntryInput[date]" has a null value in JSON.');
        assert(json.containsKey(r'person'), 'Required key "GoalEntryInput[person]" is missing from JSON.');
        assert(json[r'person'] != null, 'Required key "GoalEntryInput[person]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "GoalEntryInput[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "GoalEntryInput[amount]" has a null value in JSON.');
        return true;
      }());

      return GoalEntryInput(
        date: mapValueOfType<String>(json, r'date')!,
        person: mapValueOfType<String>(json, r'person')!,
        amount: mapValueOfType<int>(json, r'amount')!,
      );
    }
    return null;
  }

  static List<GoalEntryInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <GoalEntryInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = GoalEntryInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, GoalEntryInput> mapFromJson(dynamic json) {
    final map = <String, GoalEntryInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = GoalEntryInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of GoalEntryInput-objects as value to a dart map
  static Map<String, List<GoalEntryInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<GoalEntryInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = GoalEntryInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'date',
    'person',
    'amount',
  };
}
