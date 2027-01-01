//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of openapi.api;

class EntryPartInput {
  /// Returns a new [EntryPartInput] instance.
  EntryPartInput({
    required this.category,
    required this.amount,
  });

  String category;

  /// Minimum value: 0
  /// Maximum value: 1000000000000
  int amount;

  @override
  bool operator ==(Object other) =>
      identical(this, other) || other is EntryPartInput && other.category == category && other.amount == amount;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (category.hashCode) + (amount.hashCode);

  @override
  String toString() => 'EntryPartInput[category=$category, amount=$amount]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};

    json[r'category'] = this.category;

    json[r'amount'] = this.amount;
    return json;
  }

  /// Returns a new [EntryPartInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static EntryPartInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'category'), 'Required key "EntryPartInput[category]" is missing from JSON.');
        assert(json[r'category'] != null, 'Required key "EntryPartInput[category]" has a null value in JSON.');
        assert(json.containsKey(r'amount'), 'Required key "EntryPartInput[amount]" is missing from JSON.');
        assert(json[r'amount'] != null, 'Required key "EntryPartInput[amount]" has a null value in JSON.');
        return true;
      }());

      return EntryPartInput(
        category: mapValueOfType<String>(json, r'category')!,
        amount: mapValueOfType<int>(json, r'amount')!,
      );
    }
    return null;
  }

  static List<EntryPartInput> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <EntryPartInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = EntryPartInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, EntryPartInput> mapFromJson(dynamic json) {
    final map = <String, EntryPartInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = EntryPartInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of EntryPartInput-objects as value to a dart map
  static Map<String, List<EntryPartInput>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<EntryPartInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = EntryPartInput.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'category',
    'amount',
  };
}
